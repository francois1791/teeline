"""Formats légers des cartes : relief.bin (altitudes au centimètre) et ao.png (32 niveaux).

    python3 outils/lidar/leger.py <id> [<id> ...]     allège lidar/<id>/ en place, puis relit et compare

relief.bin remplace dem_mesh.f32 (quatre octets par point). Lu par beta/carte.js, sans décompression à la charge du téléphone :
  - 2 entiers 16 bits petit-boutiens : largeur, hauteur de la grille ;
  - puis chaque point, ligne par ligne : écart en centimètres avec ce qu'annoncent ses voisins (gauche + dessus - dessus-gauche),
    signé en zigzag (0, -1, 1, -2, 2...) et écrit par paquets de 7 bits, le bit fort disant qu'il en reste.
dem_mesh.f32 devient un fichier de 4 octets : les versions déjà installées de l'app exigent qu'il existe, voient qu'il n'a pas la bonne
taille et gardent le relief au décimètre du fichier data. Un nouveau parcours n'en a pas besoin.
Les fichiers d'origine restent dans l'historique du dépôt (avant le lot 99)."""
import sys, os, json
import numpy as np
from PIL import Image
RAC = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../..')


def ecrire_relief(chemin, dem):
    q = np.round(np.asarray(dem, np.float64) * 100).astype(np.int64); h, w = q.shape
    p = np.pad(q, ((1, 0), (1, 0))); d = (p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]).ravel()
    z = np.where(d < 0, -2 * d - 1, 2 * d); oct_ = [z >> (7 * k) for k in range(5)]
    if (z >> 35).any(): raise ValueError('écart trop grand')
    n = 1 + sum((o > 0).astype(int) for o in oct_[1:])
    pos = np.concatenate([[0], np.cumsum(n)]); out = np.zeros(pos[-1], np.uint8)
    for k in range(5):
        m = n > k; out[pos[:-1][m] + k] = (oct_[k][m] & 127) | np.where(n[m] > k + 1, 128, 0)
    with open(chemin, 'wb') as f: f.write(np.array([w, h], '<u2').tobytes() + out.tobytes())


def lire_relief(chemin):
    b = np.fromfile(chemin, np.uint8); w, h = np.frombuffer(b[:4].tobytes(), '<u2'); b = b[4:].astype(np.int64)
    fin = b < 128; i = np.concatenate([[0], np.flatnonzero(fin)[:-1] + 1]); rang = np.arange(len(b)) - np.repeat(i, np.diff(np.append(i, len(b))))
    z = np.add.reduceat((b & 127) << (7 * rang), i); d = np.where(z & 1, -(z + 1) // 2, z // 2).reshape(h, w)
    return (np.cumsum(np.cumsum(d, 0), 1) / 100).astype('<f4')


def ecrire_ombre(chemin, a8):
    """Ombre des creux : noire, transparence sur 32 niveaux. Dessinée au plus à un cinquième de sa force : l'écart reste sous une nuance d'écran."""
    k = ((np.asarray(a8).astype(int) * 31 + 127) // 255).astype(np.uint8); im = Image.fromarray(k, 'P'); im.putpalette([0] * 96)
    im.save(chemin, 'PNG', optimize=True, bits=5, transparency=bytes(round(i * 255 / 31) for i in range(32)))


def alleger(cid):
    d = f'{RAC}/lidar/{cid}'; f = f'{d}/dem_mesh.f32'
    dem = json.load(open(f"{RAC}/{'data.json' if cid == 'phare' else f'data-{cid}.json'}"))['dem']
    taille = lambda: sum(os.path.getsize(f'{d}/{x}') for x in os.listdir(d)); t0 = taille(); a = np.fromfile(f, '<f4'); e = 0
    if a.size == dem['w'] * dem['h']:
        a = a.reshape(dem['h'], dem['w']); assert np.isfinite(a).all(), cid + ' : relief troué'
        ecrire_relief(f'{d}/relief.bin', a); e = float(np.abs(lire_relief(f'{d}/relief.bin') - a).max()); assert e < .0055, (cid, e)
        np.zeros(1, '<f4').tofile(f)
    im = Image.open(f'{d}/ao.png')
    if im.mode == 'LA':
        a8 = np.array(im)[..., 1]; ecrire_ombre(f'{d}/ao.png', a8); r = np.array(Image.open(f'{d}/ao.png').convert('RGBA'))
        assert r.shape[:2] == a8.shape and not r[..., :3].any() and np.abs(r[..., 3].astype(int) - a8).max() <= 5, cid
    return cid, t0, taille(), round(e, 4)


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex:
        R = list(ex.map(alleger, sys.argv[1:]))
    for r in R: print(*r)
    print('total', round(sum(r[1] for r in R) / 1e6, 1), 'Mo ->', round(sum(r[2] for r in R) / 1e6, 1), 'Mo')
