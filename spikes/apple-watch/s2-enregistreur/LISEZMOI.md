# Spike S2 · L'Enregistreur (prototype jetable)

**À quoi ça sert.** Une petite appli sur la montre, sans design, qui mesure ce dont on a besoin pour décider :
la montre tient-elle une partie ? le GPS est-il bon ? les capteurs voient-ils les swings ? les fichiers arrivent-ils sur l'iPhone ?

Ce code n'a **pas été compilé** par Claude (pas de Mac de son côté). Des erreurs rouges sont possibles : envoie une capture.

## Ce qu'elle enregistre

- `journal.csv` : une ligne par position GPS, le niveau de batterie toutes les 5 minutes (avec le rythme réel des capteurs), une ligne par « swing possible ».
- `capteurs.bin` : 2 secondes de capteurs rapides autour de chaque choc de plus de 6 g (format décrit dans `Montre/Enregistreur.swift`).
- Aucune donnée de santé n'est lue (ni cœur, ni calories). La séance « Golf » apparaîtra dans l'app Forme, c'est normal : c'est elle qui garde l'appli éveillée.

## Installation

1. **Créer la cible montre dans Xcode** (une seule fois) :
   - `File › New › Target…`, onglet **watchOS**, choisir **App**, Next.
   - Product Name : `TeeLineMontre`. Choisir **Watch App for Existing iOS App** et, dessous, l'app **App**. Finish.
   - Si Xcode propose « Activate scheme », répondre **Cancel**.
   - Quitter Xcode (⌘Q).
2. **Brancher le code** : dans le Terminal,
   ```
   cd ~/teeline && git fetch && git checkout watch/s2-enregistreur && node spikes/apple-watch/s2-enregistreur/installer.mjs && node outils/www.mjs && node spikes/apple-watch/s1-live-activity/www-beta.mjs && npx cap sync ios && npx cap open ios
   ```
3. **Signer** : dans Xcode, projet App › cible **TeeLineMontre Watch App** › *Signing & Capabilities* › choisir ton nom dans **Team**.
4. **Mode développeur de la montre** : sur la montre, *Réglages › Confidentialité et sécurité › Mode développeur* (apparaît après un premier essai de lancement depuis Xcode, comme pour l'iPhone).
5. **Lancer** : iPhone branché, montre au poignet et déverrouillée. En haut de Xcode, choisir le schéma **App** et ton iPhone, puis ▶. Ensuite choisir le schéma **TeeLineMontre Watch App** et ta montre, puis ▶. La première installation sur la montre peut prendre plusieurs minutes.

## Essai à la maison (5 minutes)

1. Ouvrir Tee Line sur l'iPhone, puis l'Enregistreur sur la montre. **Démarrer**, accepter Santé, Position et Mouvement.
2. Marcher 2 minutes dehors ou près d'une fenêtre : « GPS » doit compter des points.
3. Faire 3 swings dans le vide : « SWINGS ? » doit monter.
4. **Arrêter** › *Arrêter et envoyer*. Sur l'iPhone (app ouverte), une fenêtre « Reçu de la montre » doit apparaître.
5. Les fichiers sont dans l'app **Fichiers › Sur mon iPhone › Tee Line › Montre**. Les envoyer à Claude.

## Essai sur le parcours (9 trous)

Montre chargée à 100 % au départ. Démarrer au trou 1, jouer normalement, arrêter au club-house, vérifier la réception, envoyer les fichiers.
