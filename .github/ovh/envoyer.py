"""Envoie le site chez OVH, par SFTP (transfert chiffré). Lancé par .github/workflows/ovh.yml à chaque fusion sur main.

- Le premier envoi copie tout. Les suivants n'envoient que ce qui a changé : le serveur garde, à côté du dossier
  du site (donc invisible sur le web), le numéro du dernier commit reçu en entier.
- Chaque fichier arrive sous un nom provisoire, puis prend sa place d'un coup : personne ne lit un fichier à moitié.
- Les cartes partent d'abord, le code ensuite, les pages et sw.js en dernier.
- Un envoi coupé se relance sans risque : il reprend au dernier commit reçu en entier.

Réglages (secrets du dépôt) : OVH_HOTE, OVH_IDENTIFIANT, OVH_MOT_DE_PASSE.
OVH_EMPREINTE : l'empreinte du serveur. Si elle est donnée et ne correspond pas, rien n'est envoyé.
"""
import base64, hashlib, os, posixpath, queue, re, subprocess, sys, threading, time

import paramiko

HOTE, IDENTIFIANT, MOT_DE_PASSE = (os.environ.get(n, '').strip() for n in ('OVH_HOTE', 'OVH_IDENTIFIANT', 'OVH_MOT_DE_PASSE'))
# OVH montre aussi l'adresse web de l'hébergement (identifiant.clusterNNN.hosting.ovh.net) : les fichiers, eux, arrivent sur ftp.clusterNNN…
HOTE = re.sub(r'^(?!ftp\.|ssh\.)[^.]+(?=\.cluster\d+\.hosting\.ovh\.net$)', 'ftp', HOTE)
PORT = int(os.environ.get('OVH_PORT') or 22)
EMPREINTE = os.environ.get('OVH_EMPREINTE', '').strip()
DOSSIER = os.environ.get('OVH_DOSSIER') or 'www'
TEMOIN = '.tee-line-envoye'  # numéro du dernier commit reçu, hors du dossier du site
CONNEXIONS = 4

# Ce qui n'est pas le site : l'outillage, les projets iPhone et Android, les documents, tout fichier caché.
PAS_LE_SITE = re.compile(r'(^|/)\.|^(ios|android|outils|supabase|cartes|node_modules|tests|docs)/|\.(md|py|ts)$'
                         r'|^(CNAME|LICENSE|package(-lock)?\.json|capacitor\.config\.json)$')


def du_site(chemin):
    return not PAS_LE_SITE.search(chemin)


def git(*args):
    return subprocess.run(['git', *args], check=True, capture_output=True, text=True).stdout


def rang(chemin):
    """L'ordre d'arrivée : cartes, puis code, puis pages et liste des golfs (elle annonce les nouveaux parcours), puis sw.js (c'est lui qui annonce la nouvelle version)."""
    nom = posixpath.basename(chemin)
    return 3 if nom == 'sw.js' else 2 if nom.endswith('.html') or nom == 'catalogue.json' else 1 if re.search(r'\.(js|css|webmanifest)$', nom) else 0


def connecter():
    t = paramiko.Transport((HOTE, PORT))
    t.start_client(timeout=30)
    vue = 'SHA256:' + base64.b64encode(hashlib.sha256(t.get_remote_server_key().asbytes()).digest()).decode().rstrip('=')
    if EMPREINTE and vue != EMPREINTE:
        t.close()
        raise SystemExit(f'Empreinte du serveur inattendue ({vue}) : envoi annulé, le mot de passe n\'est pas parti.')
    t.auth_password(IDENTIFIANT, MOT_DE_PASSE)
    return t, paramiko.SFTPClient.from_transport(t), vue


def lire(sftp, chemin):
    try:
        with sftp.open(chemin) as f:
            return f.read().decode().strip()
    except FileNotFoundError:
        return ''


def remplacer(sftp, de, vers):
    try:
        sftp.posix_rename(de, vers)
    except IOError:  # serveur sans cette fonction : on efface l'ancien juste avant
        try:
            sftp.remove(vers)
        except FileNotFoundError:
            pass
        sftp.rename(de, vers)


def a_faire(avant):
    """(à envoyer, à retirer) entre le commit déjà reçu et celui-ci ; tout, si le serveur n'a encore rien."""
    if avant and subprocess.run(['git', 'merge-base', '--is-ancestor', avant, 'HEAD'], capture_output=True).returncode == 0:
        lignes = git('diff', '--no-renames', '--name-status', '-z', avant, 'HEAD').split('\0')[:-1]
        paires = list(zip(lignes[::2], lignes[1::2]))
        envoyer = [c for etat, c in paires if etat != 'D' and du_site(c)]
        retirer = [c for etat, c in paires if etat == 'D' and du_site(c)]
        if any(c == '.github/ovh/htaccess' for _, c in paires):
            envoyer.append('.htaccess')
        return envoyer, retirer
    return [c for c in git('ls-files', '-z').split('\0') if c and du_site(c)] + ['.htaccess'], []


def main():
    if not (HOTE and IDENTIFIANT and MOT_DE_PASSE):
        print('::notice::Secrets OVH absents : rien à envoyer.')
        return
    t, sftp, vue = connecter()
    print('Serveur joint. Empreinte :', vue)
    avant, cible = lire(sftp, TEMOIN), git('rev-parse', 'HEAD').strip()
    envoyer, retirer = a_faire(avant)
    print(f'{len(envoyer)} fichiers à envoyer, {len(retirer)} à retirer ({"depuis " + avant[:7] if avant else "premier envoi"}).')

    faits = set()
    for c in envoyer:  # les dossiers, une seule fois chacun, du plus haut au plus profond
        parts = posixpath.join(DOSSIER, c).split('/')[:-1]
        for i in range(1, len(parts) + 1):
            d = '/'.join(parts[:i])
            if d not in faits:
                faits.add(d)
                try:
                    sftp.stat(d)
                except FileNotFoundError:
                    sftp.mkdir(d)

    debut, octets, erreurs = time.time(), [0], []
    for r in range(4):  # un rang ne part que si le précédent est arrivé en entier
        file = queue.Queue()
        for c in (x for x in envoyer if rang(x) == r):
            file.put(c)

        def ouvrier():
            tr = s = None
            while not erreurs:
                try:
                    c = file.get_nowait()
                except queue.Empty:
                    break
                local = '.github/ovh/htaccess' if c == '.htaccess' else c
                loin = posixpath.join(DOSSIER, c)
                for essai in range(4):
                    try:
                        if s is None:
                            tr, s, _ = connecter()
                        s.put(local, loin + '.nouveau')  # vérifie aussi la taille reçue
                        remplacer(s, loin + '.nouveau', loin)
                        octets[0] += os.path.getsize(local)
                        break
                    except Exception as e:
                        if tr:
                            tr.close()
                        tr = s = None
                        if essai == 3:
                            erreurs.append(f'{c} : {e!r}')
                        else:
                            time.sleep(2 * (essai + 1))
            if tr:
                tr.close()

        ouvriers = [threading.Thread(target=ouvrier) for _ in range(min(CONNEXIONS, file.qsize()))]
        [o.start() for o in ouvriers]
        [o.join() for o in ouvriers]
        if erreurs:
            sys.exit('Envoi arrêté, il reprendra au prochain lancement :\n' + '\n'.join(erreurs))
    t.close()

    t, sftp, _ = connecter()  # la première connexion a pu se fermer pendant un long envoi
    for c in retirer:
        try:
            sftp.remove(posixpath.join(DOSSIER, c))
        except FileNotFoundError:
            pass
    with sftp.open(TEMOIN, 'w') as f:
        f.write(cible)
    t.close()
    print(f'Site à jour chez OVH : {octets[0] / 1e6:.1f} Mo en {time.time() - debut:.0f} s.')


main()
