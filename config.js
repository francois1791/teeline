// Réglages du serveur des comptes (Supabase, région Europe).
// Ces deux valeurs sont publiques par nature : elles identifient le projet,
// la sécurité est assurée par les règles de la base (voir supabase/schema.sql).
// Tant qu'elles sont vides, l'app marche comme avant, sans comptes.
export const SUPABASE_URL = 'https://pprrexxjizskuwvkaoar.supabase.co';   // ex. https://abcdefgh.supabase.co
export const SUPABASE_KEY = 'sb_publishable_PwRXDlS8iHXNRgFDvvdoww_i1sW-cdB';   // clé « publishable » (sb_publishable_…)
export const APPLE = false;       // « Continuer avec Apple » sur le site : demande un identifiant de service et une clé d'Apple dans Supabase. L'app iPhone a le sien, par la feuille d'Apple (TeeTel.apple)
