// PROTOTYPE (étape É1 + spike S2) — Tee Line.
// Cible Xcode : « App » seulement.
// Remplace le contrôleur de Capacitor (dans SceneDelegate.swift) pour :
//   1. enregistrer le plugin local TeeNatif ;
//   2. glisser dans la page un petit script « espion » qui lit la partie en cours (localStorage,
//      clé « golfPhare.partie.v1 », etc.), tient le bloc de l'écran verrouillé à jour (distance, coups, vent),
//      et range dans la partie les coups marqués avec le bouton Action ;
//   3. recevoir les fichiers de l'Enregistreur de la montre (S2) ;
//   4. déclarer le raccourci « Marquer la balle » pour le bouton Action.
// AUCUN fichier de la web app n'est modifié.
import AppIntents
import Capacitor
import UIKit
import WatchConnectivity
import WebKit

class MonControleur: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TeeNatifPlugin())
        PontMontre.shared.demarrer(hote: self)
        let script = WKUserScript(source: MonControleur.espion, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        webView?.configuration.userContentController.addUserScript(script)
        NotificationCenter.default.addObserver(self, selector: #selector(retour), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    /// Au retour dans l'app : la page range les coups marqués depuis l'écran verrouillé.
    @objc private func retour() {
        webView?.evaluateJavaScript("window.teeNatifReprise && window.teeNatifReprise()", completionHandler: nil)
    }

    /// Script injecté. Il ne change rien au jeu de lui-même.
    static let espion = #"""
    (() => {
      // par de chaque trou : lu dans parcours.js de l'app (tous les parcours), avec 4 parcours en secours
      let C = {
        phare:       {nom: 'Le Phare',       par: [5,3,5,4,3,4,4,3,4,4,4,3,4,3,4,5,3,4]},
        ilbarritz:   {nom: 'Ilbarritz',      par: [4,4,3,3,3,3,4,5,3]},
        chiberta:    {nom: 'Chiberta',       par: [5,4,4,3,5,3,4,3,4,3,4,5,4,3,4,4,4,4]},
        imperatrice: {nom: "L'Impératrice",  par: [4,3,3,3,3,3,4,3,3]},
      };
      const journal = [];
      const log = (m) => { journal.push(new Date().toISOString().slice(11, 19) + ' ' + m); if (journal.length > 80) journal.shift(); console.log('[TeeNatif] ' + m); };
      window.teeNatifJournal = journal; // à lire dans la console de Safari (Développement › iPhone)

      let charge = null;
      const charger = () => charge || (charge = import(new URL('parcours.js', location.href).href)
        .then(m => { if (m.PARCOURS) C = m.PARCOURS; log('parcours lus : ' + Object.keys(C).length); })
        .catch(e => log('parcours.js illisible : ' + e.message)));

      // Les données du parcours (position des drapeaux) : même fichier que l'app, à la racine.
      const DON = {};
      // Passe par fichiers.js de l'app quand il existe : un parcours non emporté est pris dans le téléphone ou sur le site.
      const donnees = (id) => DON[id] || (DON[id] = (async () => {
        const url = new URL((/\/beta\//.test(location.pathname) ? '../' : './') + (id === 'phare' ? 'data.json' : 'data-' + id + '.json'), location.href).href;
        let lireF = (u) => fetch(u);
        try { const f = await import(new URL('fichiers.js', location.href).href); if (f.lire) lireF = f.lire; } catch (e) {}
        const r = await lireF(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
      })().catch(e => { delete DON[id]; log('données ' + id + ' illisibles : ' + e.message); return null; }));

      const appel = (methode, opts) => {
        const cap = window.Capacitor;
        if (!cap) { log('pas de window.Capacitor'); return Promise.resolve(null); }
        const p = (cap.Plugins && cap.Plugins.TeeNatif) || (cap.registerPlugin && cap.registerPlugin('TeeNatif'));
        if (!p) { log('TeeNatif introuvable'); return Promise.resolve(null); }
        return p[methode](opts || {}).then(r => (log(methode + ' ' + JSON.stringify(r).slice(0, 160)), r), e => (log(methode + ' erreur ' + e.message), null));
      };

      const set = Storage.prototype.setItem, rem = Storage.prototype.removeItem;
      const RE = /^golf([A-Za-z]+)\.partie\.v1$/;
      const ordreDe = (G, NH) => Array.from({length: G.nb || NH}, (_, i) => ((G.start || 1) - 1 + i) % NH + 1);
      const coupsDe = (G, n) => (G.shots && G.shots[n] || []).filter(e => (e[2] || '') !== 'd').length;
      let gel = false;      // vrai entre le rangement des gestes et le rechargement de la page
      let dernier = '';

      const lire = async (cle, valeur) => {
        const m = RE.exec(cle); if (!m) return;
        const id = m[1].toLowerCase();
        if (!C[id]) await charger();
        if (!C[id]) { log('parcours inconnu : ' + id); return; }
        const course = C[id], NH = course.par.length;
        let G = null; try { G = JSON.parse(valeur); } catch (e) {}
        if (!G) { dernier = ''; appel('liveFin', {immediat: true}); return; }
        if (G.mj) return; // partie à plusieurs : hors sujet
        const ordre = ordreDe(G, NH);
        let score = 0, trousJoues = 0;
        for (const n of ordre) if (G.done && G.done[n]) { trousJoues++; score += coupsDe(G, n) - course.par[n - 1]; }
        if (G.fin) {
          if (dernier !== 'fin:' + G.id) { dernier = 'fin:' + G.id; appel('liveFin', {score, trousJoues}); }
          return;
        }
        const trou = ordre[Math.min(G.i || 0, ordre.length - 1)];
        const fini = !!(G.done && G.done[trou]);
        const etat = {partie: G.id || 'sans-id', parcours: course.nom, nbTrous: ordre.length,
                      trou, par: course.par[trou - 1], coups: coupsDe(G, trou), score, trousJoues, fini};
        const D = await donnees(id);
        if (D && D.proj && D.holes) {
          const pr = D.proj;
          // vent : celui que l'app a déjà relevé (gardé 3 h) ; le sens par rapport au joueur est calculé côté iPhone
          try {
            const w = JSON.parse(sessionStorage.getItem('tee.vent.' + id)), h = D.holes.find(x => x.n === trou);
            if (h) { const T = h.p[0], P = h.p[h.p.length - 1]; etat.cap = Math.round((Math.atan2(P[0] - T[0], -(P[1] - T[1])) / Math.PI * 180 + 360) % 360); }
            if (w && Date.now() - w.t < 3 * 3600e3) { etat.ventVitesse = Math.round(w.s); etat.ventDirection = Math.round(w.d); }
          } catch (e) {}
          etat.trous = ordre.map(n => { const h = D.holes.find(x => x.n === n), p = h && h.p[h.p.length - 1];
            return p ? {n, par: course.par[n - 1], lat: pr.lat0 - p[1] / pr.my, lon: pr.lon0 + p[0] / pr.mx} : null; }).filter(Boolean);
        }
        const cle2 = JSON.stringify(etat); if (cle2 === dernier) return; dernier = cle2;
        appel('liveMaj', etat);
      };

      // Range dans la partie les gestes faits hors de l'app (bloc de l'écran verrouillé, bouton Action), puis recharge la page.
      let enCours = false;
      const reprendre = async () => {
        if (enCours || gel) return; enCours = true;
        try {
          const r = await appel('prendre');
          const actions = (r && r.actions) || [];
          if (!actions.length) return;
          let cle = null, G = null;
          for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (RE.test(k)) { try { const g = JSON.parse(localStorage.getItem(k)); if (g && !g.fin && !g.mj && (!G || (g.vu || 0) > (G.vu || 0))) { G = g; cle = k; } } catch (e) {} } }
          if (!G) { log('gestes reçus mais aucune partie en cours'); return; }
          const id = RE.exec(cle)[1].toLowerCase();
          await charger();
          const D = await donnees(id);
          if (!D || !C[id]) { log('gestes perdus : données du parcours illisibles'); return; }
          const pr = D.proj, ordre = ordreDe(G, C[id].par.length);
          G.shots = G.shots || {}; G.done = G.done || {};
          let n = 0;
          for (const a of actions) {
            const trou = ordre[Math.min(G.i || 0, ordre.length - 1)];
            const h = D.holes.find(x => x.n === trou); if (!h) continue;
            const sh = (G.shots[trou] = G.shots[trou] || []);
            if (a.genre === 'coup' && !G.done[trou]) {
              let pos = (a.lat != null && a.lon != null) ? [(a.lon - pr.lon0) * pr.mx, -(a.lat - pr.lat0) * pr.my] : null;
              if (!pos) { const d = sh.length ? sh[sh.length - 1] : h.p[0]; pos = [d[0], d[1]]; }
              sh.push([Math.round(pos[0] * 10) / 10, Math.round(pos[1] * 10) / 10, '', null, Math.round(a.t)]); n++;
            } else if (a.genre === 'fin' && !G.done[trou]) {
              const p = h.p[h.p.length - 1]; sh.push([p[0], p[1], '', null, Math.round(a.t)]); G.done[trou] = true; if (G.drop === trou) G.drop = 0; n++;
            } else if (a.genre === 'suivant' && G.done[trou] && (G.i || 0) < ordre.length - 1) { G.i = (G.i || 0) + 1; n++; }
          }
          if (!n) return;
          set.call(localStorage, cle, JSON.stringify(G));
          gel = true;                       // l'app ne doit pas réécrire l'ancienne partie par-dessus
          log(n + ' geste(s) rangé(s), rechargement');
          location.reload();
        } catch (e) { log('reprise : ' + e.message); } finally { enCours = false; }
      };
      window.teeNatifReprise = reprendre;

      Storage.prototype.setItem = function (k, v) {
        if (gel && this === window.localStorage && RE.test(k)) return;
        set.call(this, k, v); try { if (this === window.localStorage) lire(k, v); else if (this === window.sessionStorage && /^tee\.vent\./.test(k)) relire(); } catch (e) { log('erreur ' + e.message); } };
      Storage.prototype.removeItem = function (k) {
        if (gel && this === window.localStorage && RE.test(k)) return;
        rem.call(this, k); try { if (this === window.localStorage && RE.test(k)) relire(); } catch (e) { log('erreur ' + e.message); } };

      // Une seule partie à l'écran verrouillé : la plus récente qui n'est pas finie.
      const relire = () => { try {
        let cle = null, vu = -1;
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!RE.test(k)) continue;
          try { const g = JSON.parse(localStorage.getItem(k)); if (g && !g.fin && !g.mj && (g.vu || 0) > vu) { vu = g.vu || 0; cle = k; } } catch (e) {} }
        if (cle) lire(cle, localStorage.getItem(cle)); else { dernier = ''; appel('liveFin', {immediat: true}); }
      } catch (e) { log('erreur ' + e.message); } };
      // À l'ouverture et à chaque retour dans l'app : d'abord ranger les gestes en attente, puis redire l'état au bloc.
      const retour = () => reprendre().then(() => { if (!gel) { dernier = ''; relire(); } });
      charger().then(retour);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) retour(); });
      document.addEventListener('resume', retour);
      log('espion prêt');
    })();
    """#
}

/// Le raccourci proposé au bouton Action (Réglages › Bouton Action › Raccourci › Tee Line).
@available(iOS 17.0, *)
struct TeeRaccourcis: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: MarquerBalleIntent(),
                    phrases: ["Marquer la balle avec \(.applicationName)"],
                    shortTitle: "Marquer la balle",
                    systemImageName: "mappin.and.ellipse")
    }
}

/// S2 : reçoit les fichiers envoyés par l'Enregistreur de la montre et les range dans
/// « Fichiers › Sur mon iPhone › Tee Line › Montre › seance-… ».
final class PontMontre: NSObject, WCSessionDelegate {
    static let shared = PontMontre()
    private weak var hote: UIViewController?

    func demarrer(hote: UIViewController) {
        self.hote = hote
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceive file: WCSessionFile) {
        // Le fichier reçu est effacé dès la fin de cette fonction : on le déplace tout de suite.
        let seance = (file.metadata?["seance"] as? String) ?? "seance-inconnue"
        let nom = (file.metadata?["fichier"] as? String) ?? file.fileURL.lastPathComponent
        let fm = FileManager.default
        let dossier = fm.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Montre").appendingPathComponent(seance)
        try? fm.createDirectory(at: dossier, withIntermediateDirectories: true)
        let cible = dossier.appendingPathComponent(nom)
        try? fm.removeItem(at: cible)
        var texte: String
        do {
            try fm.moveItem(at: file.fileURL, to: cible)
            let taille = ((try? fm.attributesOfItem(atPath: cible.path))?[.size] as? Int) ?? 0
            texte = "\(seance)\n\(nom) · \(taille / 1024) Ko"
        } catch {
            texte = "Fichier reçu mais pas rangé : \(error.localizedDescription)"
        }
        DispatchQueue.main.async {
            guard let hote = self.hote, hote.presentedViewController == nil else { return }
            let a = UIAlertController(title: "Reçu de la montre", message: texte, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default))
            hote.present(a, animated: true)
        }
    }
}
