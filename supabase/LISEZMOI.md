# Comptes Tee Line : mise en route (à faire une seule fois)

Tant que `config.js` est vide, l'app marche comme avant, sans comptes.
Compter 20 minutes. Tout est gratuit.

## 1. Créer le serveur (Supabase, gratuit)

1. Aller sur https://supabase.com, « Start your project », se connecter avec GitHub.
2. « New project » :
   - Name : `tee-line`
   - Database password : cliquer « Generate a password », le garder dans le trousseau iCloud (Claude n'en a pas besoin).
   - Region : **West EU (Paris)**. C'est ce qui garde les données en Europe.
   - Plan : Free.
3. Attendre 2 minutes que le projet soit prêt.

Bon à savoir : sur l'offre gratuite, un projet sans aucune connexion pendant 7 jours est mis en pause (rien n'est perdu, un clic sur « Restore » le relance).

## 2. Créer les tables

1. Menu de gauche : **SQL Editor** puis « New query ».
2. Copier tout le contenu de `supabase/schema.sql`, le coller, cliquer **Run**.
3. Le message « Success. No rows returned » veut dire que c'est bon.

## 3. Régler la connexion

**Authentication > Sign In / Providers > Email** :
- Enable Email provider : oui
- Confirm email : oui
- Email OTP length : 6

**Authentication > URL Configuration** :
- Site URL : `https://teeline.eu/`

**Authentication > Passkeys** (Face ID) :
- Activer
- RP Display Name : `Tee Line`
- RP ID : `teeline.eu`
- RP Origins : `https://teeline.eu`

Le 17 décembre 2026, le site est passé de `francois1791.github.io` à `teeline.eu` : les Face ID enregistrés avant ne marchent plus. Chacun se reconnecte une fois par email, puis réactive Face ID dans Mon compte. Ne plus changer de domaine : chaque changement refait perdre les Face ID.

**Authentication > Emails > Templates** : dans **Confirm signup** ET **Magic Link**, remplacer le contenu par :

- Subject : `Votre code Tee Line`
- Body :

```html
<h2>Tee Line</h2>
<p>Votre code de connexion :</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>Il expire dans une heure. Si vous n'avez rien demandé, ignorez cet email.</p>
```

Le code se tape dans l'app : un lien ne marcherait pas bien depuis l'app installée sur l'écran d'accueil de l'iPhone.

## 4. Donner les clés à Claude

**Project Settings > API Keys** : copier
- le **Project URL** (`https://xxxx.supabase.co`)
- la **Publishable key** (`sb_publishable_…`)

et les envoyer dans le fil. Ces deux valeurs sont publiques (elles finissent dans l'app), ce n'est pas un secret.
Ne jamais envoyer la **secret key** ni le mot de passe de la base.

## 5. Devenir « master »

Après s'être inscrit une première fois dans l'app, dans **SQL Editor** :

```sql
update public.profils set type_compte = 'master'
  where id = (select id from auth.users where email = 'ton.adresse@exemple.fr');
```

Pour passer quelqu'un en abonné, même chose avec `'abonne'`. (Le type « pro » existe encore dans la base mais ne donne aucun droit : ne pas l'utiliser.)

## Limite des emails en phase de test

L'expéditeur d'emails fourni par Supabase n'envoie qu'aux membres de l'équipe du projet, et 2 emails par heure au maximum.
- Pour tester avec un 2e téléphone : **Organization > Team > Invite** avec l'adresse de l'autre personne.
- Avant d'ouvrir à tout le monde : brancher un expéditeur gratuit comme Brevo (français, 300 emails par jour) dans **Authentication > Emails > SMTP Settings**.

## Plus tard : « Se connecter avec Apple »

Demande un compte Apple Developer (99 $ par an). Une fois pris, mettre `APPLE = true` dans `config.js` et suivre le guide « Login with Apple » de Supabase.

## Changements de base automatiques (depuis le chantier 3)

Les changements de base sont dans `supabase/migrations/`. À chaque fusion sur `main`, GitHub les applique
tout seul sur Supabase (fichier `.github/workflows/supabase.yml`). Plus besoin de SQL Editor.

Réglage à faire une seule fois :
1. Supabase > ton avatar > **Account preferences** > **Access Tokens** > **Generate new token**. Copie-le.
2. Supabase > projet tee-line > **Project Settings** > **Database** > **Reset database password**. Copie le nouveau
   mot de passe (l'app ne s'en sert pas, rien ne casse).
3. GitHub > dépôt teeline > **Settings** > **Secrets and variables** > **Actions** > **New repository secret** :
   - nom `SUPABASE_ACCESS_TOKEN`, valeur = le jeton de l'étape 1 ;
   - nom `SUPABASE_DB_PASSWORD`, valeur = le mot de passe de l'étape 2.

Pour vérifier : GitHub > onglet **Actions** > « Base Supabase » doit être vert après la fusion.

## Jouer à plusieurs : en pause

Depuis le 17 décembre 2026, le jeu à plusieurs est rangé dans la branche `multijoueur`. Tant qu'il n'est pas
revenu sur `main`, ces deux cases restent **décochées** dans **Authentication > Sign In / Providers** :
- **Allow anonymous sign-ins** (sinon n'importe qui peut créer des comptes sans email) ;
- **Allow manual linking**.

Depuis le 22 décembre 2026, le serveur est fermé lui aussi (migration `20261224010000_fermer_multijoueur.sql`) :
ses fonctions et ses deux tables (`salons`, `salon_joueurs`) refusent toute demande de l'app, avec ou sans compte.
Rien n'est effacé, seuls les droits sont retirés.

S'il revient un jour : recocher les deux cases, puis rendre les droits avec une nouvelle migration :

```sql
grant execute on function
  public.creer_salon(text, int, text, text, text),
  public.rejoindre_salon(text, text, text, text),
  public.lancer_salon(uuid),
  public.quitter_salon(uuid),
  public.etat_salon(uuid),
  public.publier_etat(uuid, jsonb),
  public.est_membre(uuid)
to authenticated;
grant execute on function public.infos_salon(text) to anon, authenticated; -- lu avant d'avoir un compte
grant select on public.salons, public.salon_joueurs to authenticated;      -- pour le direct entre téléphones
```

Les invités sont des comptes provisoires sans email ; ceux qui ne gardent pas leur partie sont effacés au bout de
7 jours (tâche `pg_cron`, ou à la main dans SQL Editor : `select public.purger_invites_anonymes();`).

## Vent

Le vent affiché dans la carte de score vient de MET Norway, l'institut météorologique norvégien (licence CC BY 4.0).
Ses conditions d'utilisation interdisent d'appeler son service depuis une app : c'est donc la base qui le fait.

- La table `public.vent` a une ligne par parcours (centre du parcours, à 4 décimales) et ses prévisions heure par heure
  pour deux jours : `[[heure en secondes Unix, vitesse en km/h, direction d'où vient le vent en degrés], …]`.
- Toutes les 10 minutes, la tâche `pg_cron` « tee-vent » lance `public.vent_tourner()` : elle range les réponses
  arrivées et redemande les parcours dont les prévisions ont plus de 55 minutes (extension `pg_net`, avec
  l'en-tête `User-Agent: TeeLine/1.0 https://teeline.eu` et `If-Modified-Since`, comme MET Norway le demande).
- L'app lit la ligne du parcours ouvert (`VIP.vent(id)` dans `vip.js`), sans compte. Sans prévision, la tuile affiche « — ».

**Nouveau parcours** : `python3 outils/parcours/vent_sql.py` écrit la liste à coller dans une nouvelle migration.

**Pour vérifier** (SQL Editor) : `select parcours, jsonb_array_length(previsions) as heures, maj from public.vent order by maj;`
Chaque parcours doit avoir une cinquantaine d'heures et une mise à jour de moins de deux heures.
En cas de panne : `select status_code, error_msg, created from net._http_response order by created desc limit 20;`

## Signalements par email

« Signaler un problème » arrive dans l'Espace master et, par email, sur contact@teeline.eu : la base appelle la fonction
`signaler` (`supabase/functions/signaler`), qui envoie l'email par la boîte OVH. « Répondre » écrit au joueur.
Un envoi raté est réessayé tous les quarts d'heure pendant deux jours.

**Réglage unique** : Supabase > **Edge Functions** > **Secrets** > nom `SMTP_MOT_DE_PASSE`, valeur = le mot de passe de la
boîte contact@teeline.eu. S'il change chez OVH, le changer ici aussi (et dans Authentication > Emails > SMTP Settings).

**Pour vérifier** (SQL Editor) : `select cree_le, envoye_le from public.retours order by cree_le desc limit 10;`

## Sauvegardes

L'offre gratuite de Supabase ne sauvegarde pas la base. Le workflow « Sauvegarde de la base »
(`.github/workflows/sauvegarde.yml`) le fait chaque nuit :

- il appelle le serveur, ce qui compte comme de l'activité : la base n'est pas mise en pause ;
- il exporte la structure, les données et les rôles, chiffre le tout et le garde 30 jours
  (onglet **Actions** du dépôt, puis le dernier passage, section *Artifacts*).

**Réglage unique** : dans GitHub, *Settings > Secrets and variables > Actions > New repository secret*,
nom `SAUVEGARDE_PHRASE`, valeur = une longue phrase secrète. Garde-la aussi dans ton gestionnaire
de mots de passe : sans elle, une sauvegarde est illisible.

**Restaurer** (sur un ordinateur, avec l'aide de Claude) :

```
gpg -d tee-line-AAAA-MM-JJ.tar.gz.gpg | tar xzf -
psql "<adresse de la base>" -f sauvegarde/roles.sql -f sauvegarde/structure.sql -f sauvegarde/donnees.sql
```
