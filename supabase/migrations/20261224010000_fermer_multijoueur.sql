-- Tee Line : le jeu à plusieurs est fermé sur le serveur (demande de francois, 2026-12-22).
-- L'app ne le propose plus depuis le 17 décembre (son code est gardé dans la branche « multijoueur »),
-- mais ses fonctions répondaient encore à tout compte connecté.
-- Seuls les droits sont retirés : aucune table, aucune fonction, aucune partie n'est effacée.
-- Pour le rallumer : supabase/LISEZMOI.md, « Jouer à plusieurs : en pause ».
-- Appliqué automatiquement à la fusion (GitHub Actions). Relançable sans risque.

-- 1. Les sept fonctions du jeu, et les deux qui ne servent qu'à elles (est_membre, etat_valide)
revoke execute on function
  public.creer_salon(text, int, text, text, text),
  public.infos_salon(text),
  public.rejoindre_salon(text, text, text, text),
  public.lancer_salon(uuid),
  public.quitter_salon(uuid),
  public.etat_salon(uuid),
  public.publier_etat(uuid, jsonb),
  public.est_membre(uuid),
  public.etat_valide(jsonb)
from public, anon, authenticated;

-- 2. Les deux tables : plus de lecture directe (l'écriture était déjà fermée)
revoke all on public.salons, public.salon_joueurs from anon, authenticated;
