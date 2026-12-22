// Tee Line : envoie un « Signaler un problème » sur contact@teeline.eu.
// La base appelle cette fonction avec le numéro du message (migration 20261224020000_retours_par_email.sql).
// Pas de clé à donner : on ne reçoit qu'un numéro, le texte est relu dans la base, et un message ne part qu'une fois.
// Réglage unique : le secret SMTP_MOT_DE_PASSE (Supabase > Edge Functions > Secrets), le mot de passe de la boîte chez OVH.
import nodemailer from "npm:nodemailer@6.9.16";

const BOITE = "contact@teeline.eu";
const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const CLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;

async function rpc(nom: string, corps: unknown) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${nom}`, {
    method: "POST",
    headers: { apikey: CLE, Authorization: `Bearer ${CLE}`, "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });
  if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

export async function traiter(req: Request): Promise<Response> {
  const mdp = Deno.env.get("SMTP_MOT_DE_PASSE");
  if (req.method !== "POST") return new Response(null, { status: 405 });
  if (!mdp) return new Response("SMTP_MOT_DE_PASSE manque", { status: 503 });
  let id: unknown;
  try { id = (await req.json())?.id; } catch { /* corps illisible */ }
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 400 });
  try {
    // prend le message et le note « envoyé » dans le même geste : deux appels à la fois n'envoient qu'un email
    const m = (await rpc("retour_prendre", { p_id: id }))?.[0];
    if (!m) return new Response(null, { status: 204 });
    try {
      const poste = nodemailer.createTransport({
        host: "ssl0.ovh.net", port: 465, secure: true, auth: { user: BOITE, pass: mdp },
        connectionTimeout: 10000, socketTimeout: 15000,
      });
      const debut = m.texte.replace(/\s+/g, " ").trim();
      await poste.sendMail({
        from: { name: "Tee Line", address: BOITE },
        to: BOITE,
        replyTo: m.email || undefined, // « Répondre » écrit au joueur
        subject: `Signalement : ${debut.length > 60 ? debut.slice(0, 60) + "…" : debut}`,
        text: `${m.texte}\n\n--\n${m.pseudo || "Sans pseudo"}${m.contexte ? `\n${m.contexte}` : ""}`,
      });
    } catch (e) {
      await rpc("retour_rendre", { p_id: id }); // l'envoi a raté : la base réessaiera
      throw e;
    }
    return new Response(null, { status: 204 });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return new Response(null, { status: 502 });
  }
}
Deno.serve(traiter);
