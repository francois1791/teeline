"""Données d'un nouveau parcours pour Tee Line : OpenStreetMap + relief IGN + carte de score.
Usage : python3 prep_course.py <id>   -> new/data-<id>.json
Les fichiers .osm viennent de api.openstreetmap.org/api/0.6/map?bbox=... (dossier osm/)."""
import sys, os, math, json, base64, subprocess, xml.etree.ElementTree as ET
import numpy as np
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import transform as shapely_transform, polygonize, unary_union
Y = lambda *v: tuple(int(round(x * 0.9144)) for x in v)   # yards -> mètres
COLS = ('white', 'yellow', 'blue', 'red')   # par défaut ; une fiche peut en donner d'autres
CFG = {
 # par, hcp, blanc, jaune, bleu, rouge. La carte de chaque club est dans cartes/<id>.json (voir cartes/LISEZMOI.md) :
 # ce tableau doit dire la même chose, et outils/parcours/cartes.py compare la carte aux données de l'app.
 'arcangues': dict(osm='arcangues', rel='19234969', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du site du Golf d'Arcangues",
   card={1:(4,2,369,352,331,317),2:(5,12,415,380,371,337),3:(4,10,291,267,260,240),4:(3,18,151,131,100,76),5:(4,4,342,315,306,278),6:(3,14,163,156,140,123),7:(5,8,421,396,386,369),8:(4,16,327,296,289,262),9:(4,6,353,324,313,283),10:(4,3,395,369,340,340),11:(3,17,144,115,94,91),12:(5,1,478,449,439,415),13:(4,11,328,269,250,245),14:(3,13,174,146,118,114),15:(4,7,316,295,289,250),16:(4,5,304,284,276,251),17:(4,15,322,295,279,256),18:(5,9,454,437,406,397)}),
 'hossegor': dict(osm='hossegor', rel='6454953', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du club (Golf Club d'Hossegor, golfhossegor.com, relevée le 20/12/2026)",
   card={1:(5,15,434,421,389,356),2:(3,17,141,141,126,102),3:(4,9,323,304,277,259),4:(5,11,469,459,399,358),5:(3,7,188,166,144,120),6:(4,1,395,363,336,314),
         7:(4,5,366,354,314,299),8:(3,13,170,146,119,112),9:(4,3,373,345,333,294),10:(4,4,374,343,333,313),11:(4,8,358,321,301,291),12:(5,18,429,411,375,350),
         13:(4,6,356,326,313,294),14:(3,14,141,123,118,104),15:(5,12,435,421,369,362),16:(4,2,368,348,316,298),17:(3,16,160,147,131,123),18:(4,10,317,303,281,263)}),
 'seignosse': dict(osm='seignosse', rel='19211216', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf de Seignosse (1golf.eu, totaux FFGolf)",
   card={1:(4,5,374,349,309,263),2:(4,13,275,275,257,200),3:(4,1,350,325,325,284),4:(5,7,412,412,391,349),5:(3,17,132,112,112,83),6:(4,11,322,308,283,230),7:(5,3,463,463,406,378),8:(3,15,122,106,93,71),9:(4,9,316,290,290,234),10:(4,10,283,283,237,219),11:(5,6,502,482,441,397),12:(3,18,117,101,91,80),13:(4,2,418,401,377,342),14:(4,12,316,316,278,231),15:(4,16,312,312,286,245),16:(3,14,165,165,154,124),17:(4,8,350,321,295,244),18:(5,4,550,517,466,357)}),
 'moliets': dict(osm='moliets', way='122106732', name='Forêt et Océan', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du site du Golf de Moliets",
   card={1:(4,11,323,298,287,256),2:(4,1,370,347,347,312),3:(5,5,475,450,438,411),4:(4,13,346,346,331,315),5:(5,9,458,420,410,350),6:(3,7,167,145,127,127),7:(4,3,369,363,327,265),8:(3,17,131,123,110,98),9:(4,15,339,312,312,245),10:(4,16,322,322,285,236),11:(4,2,356,334,319,276),12:(3,14,126,104,104,73),13:(4,4,315,315,278,224),14:(4,12,332,332,309,284),15:(5,10,447,396,396,374),16:(3,18,132,110,110,95),17:(5,6,472,440,427,406),18:(4,8,347,347,321,321)}),
 'airial': dict(osm='moliets', way='122106732', name='Airial', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du site du Golf de Moliets",
   card={1:(3,3,165,165,145,145),2:(3,7,110,110,95,95),3:(3,1,173,173,133,133),4:(4,8,220,220,190,190),5:(3,6,110,110,95,95),6:(5,5,380,380,320,320),7:(3,9,110,110,85,85),8:(3,4,140,140,105,105),9:(4,2,290,290,250,250)}),
 'chantaco': dict(osm='chantaco_trace', rel='9001', src="Tracé d'après la photo aérienne IGN (greens, bunkers, lignes de jeu ; numérotation déduite de la carte de score) + IGN LiDAR HD + carte de score du Golf de Chantaco (GolfPass, yards convertis)",
   card={1:(4,9)+Y(387,372,361,352),2:(4,5)+Y(410,367,338,318),3:(3,15)+Y(175,153,137,113),4:(4,13)+Y(377,339,317,295),5:(4,1)+Y(421,404,364,358),6:(5,7)+Y(530,498,456,444),7:(3,3)+Y(224,202,182,166),8:(4,17)+Y(383,362,337,311),9:(4,11)+Y(392,369,341,319),
         10:(3,18)+Y(148,137,131,122),11:(4,8)+Y(360,335,309,294),12:(3,10)+Y(170,152,136,120),13:(5,2)+Y(534,514,464,451),14:(3,16)+Y(197,148,142,126),15:(4,12)+Y(384,350,300,290),16:(5,4)+Y(510,472,449,408),17:(4,6)+Y(414,381,354,311),18:(4,14)+Y(364,347,328,289)}),
 'makila': dict(osm='makila', rel='3335071', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du club (Makila Golf Club, makilagolfclub.com, relevée le 20/12/2026)",
   card={1:(4,10,353,323,276,269),2:(5,6,489,473,440,391),3:(4,4,355,330,281,272),4:(3,18,103,91,76,76),5:(5,8,502,393,374,366),6:(4,12,315,302,275,252),7:(4,14,344,296,273,266),8:(4,2,339,311,273,264),9:(3,16,142,133,111,101),
         10:(5,13,482,449,393,384),11:(4,9,372,336,291,284),12:(4,11,355,339,325,303),13:(4,1,395,365,319,311),14:(4,3,381,369,315,311),15:(3,15,174,164,143,132),16:(5,7,475,452,443,424),17:(3,17,171,153,134,122),18:(4,5,387,354,308,300)}),
 'souraide': dict(osm='souraide_trace', way='172760874,1195205206', src="OSM (© contributeurs OpenStreetMap, ODbL), trous 2 à 5 tracés d'après la photo aérienne IGN + IGN LiDAR HD + carte de score du Golf Epherra (GolfPass, yards convertis ; pas de repères bleus)",
   card={1:(4,11)+Y(293,285,246,246),2:(5,5)+Y(533,440,381,381),3:(4,1)+Y(311,303,266,266),4:(3,3)+Y(156,151,112,112),5:(4,13)+Y(412,404,318,318),6:(4,17)+Y(344,323,304,304),7:(3,9)+Y(166,159,139,139),8:(4,15)+Y(421,371,302,302),9:(3,7)+Y(120,106,92,92),
         10:(3,16)+Y(160,147,121,121),11:(4,10)+Y(342,330,306,306),12:(3,2)+Y(144,131,121,121),13:(5,6)+Y(504,484,459,459),14:(3,14)+Y(155,148,133,133),15:(4,4)+Y(308,299,283,283),16:(3,12)+Y(205,194,183,183),17:(5,8)+Y(433,422,371,371),18:(3,18)+Y(103,91,85,85)}),
 'pinsolle': dict(osm='pinsolle_trace', rel='303412', src="OSM (© contributeurs OpenStreetMap, ODbL), greens et lignes de jeu tracés d'après la photo aérienne IGN (numérotation déduite de la carte de score) + IGN LiDAR HD + carte de score du Golf de Pinsolle (site du club, en mètres)",
   card={1:(3,3,135,116,95,76),2:(5,11,437,411,369,339),3:(4,15,307,283,253,208),4:(5,7,454,422,390,361),5:(4,5,318,293,267,240),6:(4,1,246,216,199,194),7:(3,17,114,105,90,81),8:(4,9,274,257,240,182),9:(4,13,341,329,282,255)}),
 'ileauxcerfs': dict(osm='ileauxcerfs', way='1579864664', relief='maurice', src="OSM (© contributeurs OpenStreetMap, ODbL) + relief : MNT 2021 de la Land Drainage Authority de Maurice (maille 1 m) + carte de score de l'Île aux Cerfs Golf Club (mètres ; pas de repères bleus, les noirs ne sont pas repris)",
   card={1:(4,3,359,327,222,222),2:(4,8,304,276,223,223),3:(3,12,140,117,94,94),4:(5,10,488,425,397,397),5:(4,9,334,291,223,223),6:(5,6,573,532,490,490),7:(4,14,365,329,297,297),8:(3,18,126,120,66,66),9:(5,4,467,449,370,370),
         10:(4,7,333,295,271,271),11:(5,2,544,515,470,470),12:(4,5,372,361,303,303),13:(3,11,151,126,94,94),14:(4,17,283,226,187,187),15:(3,13,145,112,96,96),16:(4,15,302,280,229,229),17:(4,16,327,279,213,213),18:(4,1,366,348,304,304)}),
 'heritage': dict(osm='heritage_trace', way='171055176', relief='maurice', src="OSM (© contributeurs OpenStreetMap, ODbL), lignes de jeu et numérotation déduites de la carte de score + relief : MNT 2021 de la Land Drainage Authority de Maurice (maille 1 m) + carte de score du Heritage Golf Club, parcours Le Château (GolfPass, yards convertis ; repères blanc, bleu, rouge)",
   card={1:(4,4,401,386,386,336),2:(5,10,452,422,422,372),3:(3,12,166,156,156,126),4:(4,2,373,353,353,308),5:(4,18,291,269,269,198),6:(4,6,369,348,348,302),7:(5,8,482,470,470,402),8:(3,14,191,176,176,139),9:(4,16,286,270,270,233),10:(4,9,363,329,329,278),11:(4,3,354,331,331,256),12:(4,17,327,304,304,217),13:(3,15,153,143,143,102),14:(5,11,481,459,459,391),15:(3,13,145,130,130,89),16:(4,5,391,343,343,280),17:(4,1,393,367,367,315),18:(5,7,494,469,469,418)}),
 'montchoisy': dict(osm='montchoisy_trace', way='519881792', relief='maurice', src="Greens, bunkers et lignes de jeu tracés d'après la photo satellite (Esri World Imagery), numérotation déduite de la carte de score + relief : MNT 2021 de la Land Drainage Authority de Maurice (maille 1 m) + carte de score du club (Mont Choisy Le Golf, montchoisy.com/fr/golf-fr, relevée le 20/12/2026)",
   card={1:(4,11,394,375,353,339),2:(4,5,398,365,330,303),3:(4,13,328,285,260,219),4:(3,17,200,173,161,141),5:(5,1,475,440,413,369),6:(4,9,410,370,334,289),7:(5,3,506,479,431,409),8:(3,15,162,136,119,102),9:(4,7,390,365,323,301),
         10:(4,4,412,376,346,315),11:(3,18,180,154,139,121),12:(5,8,532,475,467,444),13:(4,12,291,264,240,229),14:(5,2,547,493,471,461),15:(3,16,126,117,102,89),16:(4,6,394,354,337,320),17:(3,14,178,160,143,118),18:(5,10,524,479,445,408)}),
 'anahita': dict(osm='anahita_trace', way='358358439', relief='maurice', src="OSM (© contributeurs OpenStreetMap, ODbL) pour les trous 1 à 3 ; autres greens et lignes de jeu tracés d'après la photo satellite (Esri World Imagery), numérotation déduite de la carte de score et des descriptions du club + relief : MNT 2021 de la Land Drainage Authority de Maurice (maille 1 m) + carte de score d'Anahita Golf Club (GolfPass, yards convertis ; blanc, or, bleu, rouge)",
   card={1:(4,11)+Y(402,377,362,309),2:(5,15)+Y(563,533,459,385),3:(4,1)+Y(420,408,377,352),4:(5,9)+Y(528,516,504,412),5:(3,13)+Y(189,175,140,129),6:(4,3)+Y(417,404,372,335),7:(4,7)+Y(422,409,379,318),8:(3,5)+Y(231,178,157,125),9:(4,17)+Y(325,312,289,211),10:(4,12)+Y(346,329,305,278),11:(4,6)+Y(427,413,378,361),12:(3,16)+Y(185,174,142,117),13:(5,18)+Y(522,509,465,441),14:(4,8)+Y(417,404,374,349),15:(4,2)+Y(460,447,424,399),16:(4,4)+Y(418,405,383,352),17:(3,14)+Y(145,128,104,94),18:(5,10)+Y(554,536,495,469)}),
}
RAC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
def fiche(cid):
    """Réglages d'un parcours écrits dans outils/parcours/fiches/<id>.json, carte de score lue dans cartes/<id>.json.
    La fiche : osm (fichier .osm, way ou rel du contour), nom_trous (début du nom des trous quand le golf a plusieurs parcours),
    sauf_nom_trous (début du nom des trous de l'autre parcours), trous ({"1": "id du way"} quand les numéros d'OpenStreetMap ne suffisent pas),
    hors_contour (le contour d'OpenStreetMap oublie des trous), reperes (couleurs de l'app), couleurs (couleur de l'app -> colonne de la carte),
    decalage ([est, sud] en mètres : tout le golf est décalé dans OpenStreetMap, mesuré par outils/controle/decalage.py),
    borner_departs : un repère estimé ne recule jamais derrière le début de la ligne de jeu (ligne d'OSM plus courte que la carte).
    departs ("aires" par défaut : repères posés dans les aires de départ dessinées ; "centres" : l'ancienne règle)."""
    F = json.load(open(f'{RAC}/outils/parcours/fiches/{cid}.json', encoding='utf-8'))
    K = json.load(open(f'{RAC}/cartes/{cid}.json', encoding='utf-8'))
    cols = F.get('reperes') or [c for c in ('white', 'yellow', 'blue', 'red', 'orange') if c in K['reperes']]
    de = F.get('couleurs', {})
    card = {t['n']: (t['par'], t['hcp']) + tuple(t[de.get(c, c)] for c in cols) for t in K['trous']}
    j, m, a = K['source']['releve_le'][8:], K['source']['releve_le'][5:7], K['source']['releve_le'][:4]
    site = (K.get('site') or '').replace('https://', '').replace('http://', '').replace('www.', '').rstrip('/')
    carte = "par, handicaps et distances relevés dans OpenStreetMap" if K['source'].get('genre') == 'OpenStreetMap' else f"carte de score publique, à confirmer (relevée le {j}/{m}/{a})" if K['source'].get('genre') == 'page publique' else f"carte de score du club ({K['nom']}, {site}, relevée le {j}/{m}/{a})"
    sys.path.insert(0, RAC + '/outils/lidar'); import sources
    src = F.get('src') or f"OSM (© contributeurs OpenStreetMap, ODbL) + {sources.SOURCES.get(F.get('relief'), sources.IGN)['court']} + {carte}"
    C = dict(osm=F['osm']['fichier'], src=src, card=card, cols=cols, departs=F.get('departs', 'aires'))
    for k in ('way', 'rel'):
        if F['osm'].get(k): C[k] = str(F['osm'][k])
    for a, b in (('nom_trous', 'name'), ('sauf_nom_trous', 'name_not'), ('trous', 'trous'), ('trous_dessines', 'trous_dessines'), ('contour_trous', 'contour_trous'), ('decalage', 'decalage'), ('parcours_osm', 'course_name'), ('relief', 'relief'), ('hors_contour', 'hors_contour'), ('garder_sens', 'garder_sens'), ('greens_departs', 'greens_departs'), ('ways_en_plus', 'ways_en_plus'), ('borner_departs', 'borner_departs')):
        if F.get(a): C[b] = F[a]
    return C
def aires_des_trous(holes, tpoly):
    """Range chaque aire de départ dessinée avec son trou : celui dont l'axe (le début de la ligne de jeu, prolongé vers l'arrière) passe le plus près.
    Pour chacune : la distance au green de son bord avant (lo) et de son bord arrière (hi), mesurée comme sur la carte, le long de la ligne."""
    L = {h['n']: LineString(h['p']) for h in holes}; out = {h['n']: [] for h in holes}; axe = {}
    for n, l in L.items():
        S = Point(l.coords[0]); a = l.interpolate(min(30, l.length / 2)); k = 120 / max(1e-6, S.distance(a))
        axe[n] = LineString([(S.x + (S.x - a.x) * k, S.y + (S.y - a.y) * k)] + [l.interpolate(d).coords[0] for d in np.arange(0, l.length * .5, 10)] + [l.interpolate(l.length * .5).coords[0]])
    def dist(n, x, y):
        l = L[n]; q = Point(x, y); s = l.project(q)
        return l.length + q.distance(Point(l.coords[0])) if s < .5 else l.length - s + math.hypot(l.distance(q), 60) - 60
    for t in tpoly:
        if not t.is_valid: t = t.buffer(0)
        if t.is_empty or t.area < 4: continue
        pour = None
        for n, l in L.items():
            d0 = t.distance(Point(l.coords[0])); da = axe[n].distance(t)
            if d0 < 160 and da < 25 and (pour is None or da + .2 * d0 < pour[0]): pour = (da + .2 * d0, n)
        if not pour: continue
        n = pour[1]; e = t.exterior; pts = [e.interpolate(k * 2.0) for k in range(int(e.length / 2) + 1)]; ds = [dist(n, q.x, q.y) for q in pts]
        i, j = ds.index(min(ds)), ds.index(max(ds))
        out[n].append(dict(t=t, lo=ds[i], hi=ds[j], av=(pts[i].x, pts[i].y), ar=(pts[j].x, pts[j].y)))
    return out
def run(cid, C=None, osm_path=None, OUT='./new'):
    C = C or (CFG[cid] if cid in CFG else fiche(cid)); COLS = tuple(C.get('cols', ('white', 'yellow', 'blue', 'red')))
    if osm_path is None: osm_path = C['osm'] if os.path.isabs(C['osm']) else f'./osm/{C["osm"]}' + ('' if C['osm'].endswith('.osm') else '.osm')
    r = ET.parse(osm_path).getroot()
    tg = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
    nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat')), tg(n)) for n in r.findall('node')}
    if C.get('decalage'):   # tout le golf est dessiné à côté dans OpenStreetMap (photo mal calée) : on le ramène sur le relief, en mètres vers l'est et vers le sud
        de, ds = C['decalage']; nodes = {i: (lo + de / (111320 * math.cos(math.radians(la))), la - ds / 110574, t) for i, (lo, la, t) in nodes.items()}
    ways = {w.get('id'): ([x.get('ref') for x in w.findall('nd')], tg(w)) for w in r.findall('way')}
    co = lambda nds: [nodes[i][:2] for i in nds if i in nodes]
    if C.get('rel'):
        rel = [x for x in r.findall('relation') if x.get('id') == C['rel']][0]
        outs = [LineString(co(ways[m.get('ref')][0])) for m in rel.findall('member') if m.get('type') == 'way' and m.get('role') != 'inner' and m.get('ref') in ways]
        polys = list(polygonize(unary_union(outs))); cpoly = unary_union(polys)
        skip = {m.get('ref') for m in rel.findall('member')}
    else:
        cpoly = unary_union([Polygon(co(ways[w][0])) for w in C['way'].split(',')]); skip = set(C['way'].split(','))
    # trous
    hw = []
    if C.get('trous_dessines'):   # aucune ligne de jeu dans OpenStreetMap : tracées à la main sur la photo aérienne (fiche, [lon, lat] du départ au green)
        hw = [(int(n), [tuple(q) for q in p], {}) for n, p in C['trous_dessines'].items()]; C['garder_sens'] = [h[0] for h in hw]
    elif C.get('trous'):   # table écrite à la main : numéro du trou -> way (ou ways mis bout à bout) d'OpenStreetMap
        for n, ws in C['trous'].items():
            ws = [str(w) for w in (ws if isinstance(ws, list) else [ws])]; pts = []
            for w in ws:
                q = co(ways[w.lstrip('-')][0]); q = q[::-1] if w.startswith('-') else q; pts += q if not pts or q[0] != pts[-1] else q[1:]
            hw.append((int(n), pts, ways[ws[0].lstrip('-')][1]))
    else:
        for wid, (nds, t) in ways.items():
            if t.get('golf') != 'hole' or not str(t.get('ref', '')).isdigit(): continue
            if C.get('name') and not (t.get('name') or '').startswith(C['name']): continue
            if C.get('name_not') and (t.get('name') or '').startswith(C['name_not']): continue
            if C.get('course_name') and (t.get('golf:course:name') or t.get('golf:course') or t.get('course') or '') != C['course_name'] and wid not in C.get('ways_en_plus', []): continue
            L = LineString(co(nds))
            if C.get('hors_contour'):   # le contour d'OpenStreetMap oublie des trous : on prend ceux qui sont à moins de 400 m
                if not cpoly.buffer(0.004).intersects(L): continue
            else:
                if not cpoly.buffer(0.0004).intersects(L): continue
                if L.intersection(cpoly.buffer(0.0004)).length < 0.5 * L.length: continue   # le trou d'un parcours voisin, qui ne fait que toucher le contour
            hw.append((int(t['ref']), co(nds), t))
    hw.sort(key=lambda h: h[0]); assert [h[0] for h in hw] == list(range(1, len(C['card']) + 1)), ('trous trouvés', [h[0] for h in hw])
    if C.get('hors_contour'): cpoly = unary_union([cpoly] + [LineString(p).buffer(0.00045) for _, p, _ in hw])   # … et le contour s'élargit autour d'eux
    if C.get('contour_trous'):   # une partie du golf est fermée ou n'appartient pas au parcours : on garde ce qui est à moins de tant de mètres d'une ligne de jeu
        kx = math.cos(math.radians(cpoly.centroid.y)); q = unary_union([LineString([(x * kx, y) for x, y in p]) for _, p, _ in hw]); d = C['contour_trous'] / 110574
        q = q.buffer(d).buffer(d * .7).buffer(-d * .7); q = shapely_transform(lambda x, y: (x / kx, y), q); cpoly = cpoly.intersection(q)
    if C.get('name') or C.get('name_not') or C.get('course_name') or C.get('trous'):   # un des parcours d'un même golf : on cadre sur ses trous
        xs = [x for _, p, _ in hw for x, y in p]; ys = [y for _, p, _ in hw for x, y in p]; m = 0.0011
        cpoly = cpoly.intersection(box(min(xs) - m * 1.4, min(ys) - m, max(xs) + m * 1.4, max(ys) + m))
    parts = sorted(cpoly.geoms, key=lambda p: -p.area) if isinstance(cpoly, MultiPolygon) else [cpoly]
    parts = [g for g in parts if g.area > parts[0].area * .01]
    W0, S0, E0, N0 = cpoly.bounds; mg = 0.0006; W0 -= mg * 1.4; E0 += mg * 1.4; S0 -= mg; N0 += mg
    lat0, lon0 = (S0 + N0) / 2, (W0 + E0) / 2; mx = 111320 * math.cos(math.radians(lat0)); my = 110574
    P = lambda lon, lat: (round((lon - lon0) * mx, 1), round(-(lat - lat0) * my, 1)); ring = lambda pts: [list(P(*p)) for p in pts]
    inside = cpoly.buffer(0.00015)
    def kind(t):
        g = t.get('golf')
        if g in ('green', 'tee', 'bunker', 'fairway', 'rough', 'driving_range'): return g
        if g in ('water_hazard', 'lateral_water_hazard'): return 'water'
        n = t.get('natural'); lu = t.get('landuse')
        if n == 'wood' or lu == 'forest': return None   # les arbres viennent du LiDAR
        if n == 'water' or lu in ('basin', 'reservoir'): return 'water'
        return None
    areas = [dict(k='course', p=ring(list(g.exterior.coords)[:-1]), id=C.get('rel') or C.get('way')) for g in parts]; lines = []; holes = []; pins = []; raw = []
    for n, pts, t in hw:
        par, hcp, *d = C['card'][n]
        if t.get('par') and t['par'] != str(par): print('  ! par OSM différent trou', n, t.get('par'), par)
        holes.append(dict(n=n, par=par, hcp=hcp, dist=dict(zip(COLS, d)), p=ring(pts)))
    skip = {w for w in skip if w not in ways or not kind(ways[w][1])}   # un étang peut être un trou (« inner ») du contour du golf : on le garde
    for wid, (nds, t) in ways.items():
        pts = co(nds)
        if len(pts) < 2 or wid in skip or t.get('golf') == 'hole' or t.get('leisure') == 'golf_course': continue
        if nds[0] != nds[-1] and len(pts) >= 6 and t.get('golf') in ('green', 'bunker', 'tee', 'fairway'):   # surface dont OpenStreetMap a oublié de refermer le contour
            q = ring(pts); tour = sum(math.dist(u, v) for u, v in zip(q, q[1:]))
            if math.dist(q[0], q[-1]) < .25 * tour: nds = nds + nds[:1]; pts = pts + pts[:1]; print('  contour refermé', t['golf'], wid)
        if nds[0] == nds[-1] and len(pts) >= 4:
            k = kind(t)
            if k and inside.intersects(Polygon(pts)): areas.append(dict(k=k, p=ring(pts[:-1]), id=wid))
            continue
        h = t.get('highway')
        if (h in ('footway', 'path', 'track', 'cycleway') or t.get('golf') in ('cartpath', 'path')) and inside.intersects(LineString(pts)): lines.append(dict(k='path', w=1.6, p=ring(pts)))
    for rr in r.findall('relation'):   # surfaces en multipolygone (fairways à trous, plans d'eau)
        t = tg(rr); k = kind(t)
        if not k or rr.get('id') == C.get('rel'): continue
        for m in rr.findall('member'):
            if m.get('type') == 'way' and m.get('role') == 'outer' and m.get('ref') in ways:
                pts = co(ways[m.get('ref')][0])
                if len(pts) >= 4 and pts[0] == pts[-1] and inside.intersects(Polygon(pts)) and not kind(ways[m.get('ref')][1]): areas.append(dict(k=k, p=ring(pts[:-1]), id=m.get('ref')))
        morceaux = [co(ways[m.get('ref')][0]) for m in rr.findall('member') if m.get('type') == 'way' and m.get('role') == 'outer' and m.get('ref') in ways and ways[m.get('ref')][0][0] != ways[m.get('ref')][0][-1]]
        for i, g in enumerate(polygonize(unary_union([LineString(p) for p in morceaux if len(p) > 1])) if morceaux else []):   # rive d'un lac dessinée en plusieurs morceaux
            if inside.intersects(g): areas.append(dict(k=k, p=ring(list(g.exterior.coords)[:-1]), id=f"{rr.get('id')}-{i}"))
    for rr in r.findall('relation'):   # île dans un plan d'eau (« inner ») : l'eau s'arrête autour, sinon elle recouvre un green en île
        if kind(tg(rr)) != 'water' or rr.get('id') == C.get('rel'): continue
        for m in rr.findall('member'):
            if m.get('type') != 'way' or m.get('role') != 'inner' or m.get('ref') not in ways: continue
            nds, t = ways[m.get('ref')]
            if len(nds) < 4 or nds[0] != nds[-1] or kind(t) == 'water': continue
            ile = ring(co(nds)[:-1]); c = Polygon(ile).representative_point()
            for a in areas:
                if a['k'] == 'water' and Polygon(a['p']).buffer(0).contains(c): a.setdefault('h', []).append(ile)
    for i, (x, y, t) in nodes.items():
        if not inside.contains(Point(x, y)): continue
        if t.get('golf') == 'pin': pins.append(list(P(x, y)))
        if t.get('golf') == 'tee' and t.get('tee'):
            for c in t['tee'].split(';'): raw.append(dict(c=c.strip(), p=list(P(x, y))))
    gp = [Polygon(a['p']) for a in areas if a['k'] == 'green']
    for h in holes:   # sens de la ligne : elle doit finir sur un green
        d0 = min((g.distance(Point(h['p'][0])) for g in gp), default=0); d1 = min((g.distance(Point(h['p'][-1])) for g in gp), default=0)
        if h['n'] in C.get('garder_sens', []): h['og'] = 0; continue   # sens vérifié à la main (le green du trou manque dans OSM)
        if d0 + 15 < d1: h['p'] = h['p'][::-1]; print('  ligne retournée trou', h['n'])
        h['og'] = round(min(d0, d1))
    for k, h in enumerate(holes):   # pas de green à un bout ni à l'autre : on garde le sens qui enchaîne avec les trous voisins
        if h['og'] <= 15: continue
        pv = holes[k - 1]['p'][-1] if k else None; nx = holes[k + 1]['p'][0] if k + 1 < len(holes) else None
        cost = lambda p: (math.dist(pv, p[0]) if pv else 0) + (math.dist(p[-1], nx) if nx else 0)
        if cost(h['p'][::-1]) + 30 < cost(h['p']): h['p'] = h['p'][::-1]; print('  ligne retournée (enchaînement) trou', h['n'])
    if C.get('greens_departs'):   # OSM a dessiné des aires de départ en « green » : un green sans drapeau près du départ d'un trou devient une aire de départ
        fins = [Point(h['p'][-1]) for h in holes]; n0 = 0
        for a in areas:
            if a['k'] != 'green': continue
            g = Polygon(a['p']).buffer(0)
            if min(g.distance(q) for q in fins) < 10: continue
            if any(g.distance(LineString(h['p'])) < 12 and L0.project(g.centroid) < .45 * L0.length for h in holes for L0 in [LineString(h['p'])]) or (g.area < 250 and min(g.distance(Point(h['p'][0])) for h in holes) < 30):
                a['k'] = 'tee'; n0 += 1
        print('  greens devenus aires de départ :', n0)
    pins = [h['p'][-1] for h in holes if not any(math.hypot(h['p'][-1][0] - q[0], h['p'][-1][1] - q[1]) < 25 for q in pins)] + pins
    def along(p, d):
        q = p[::-1]; acc = 0
        for a, b in zip(q, q[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if acc + L >= d: k = (d - acc) / L; return [round(a[0] + (b[0] - a[0]) * k, 1), round(a[1] + (b[1] - a[1]) * k, 1)]
            acc += L
        a, b = q[-2], q[-1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); k = (d - acc) / L
        return [round(b[0] + (b[0] - a[0]) * k, 1), round(b[1] + (b[1] - a[1]) * k, 1)]
    tees = []; est = []; rep = []; tpoly = [Polygon(a['p']) for a in areas if a['k'] == 'tee']
    aires = aires_des_trous(holes, tpoly) if C.get('departs') == 'aires' else None
    terrain = unary_union([Polygon(a['p']).buffer(0) for a in areas if a['k'] == 'course']).buffer(6)
    interdit = unary_union([Polygon(a['p']).buffer(0) for a in areas if a['k'] in ('green', 'bunker', 'water') and len(a['p']) >= 3])
    for h in holes:
        L = LineString(h['p']); start = Point(h['p'][0]); got = {}
        dd = lambda p: L.length - L.project(Point(p)) + L.distance(Point(p))
        for c in COLS:
            want = h['dist'][c]
            cand = sorted([t['p'] for t in raw if c in t['c'].replace('black', 'white') .split() + [t['c']] and t['c'] in (c, 'black' if c == 'white' else c) and start.distance(Point(t['p'])) < 140 and abs(dd(t['p']) - want) <= 45], key=lambda p: abs(dd(p) - want))
            if cand: p = cand[0]; tees.append(dict(c=c, p=p, h=h['n'])); got[c[0]] = round(dd(p)); continue
            if aires is not None:   # dans l'aire de départ du trou, à la profondeur que donne la carte
                ecart = lambda a: 0 if a['lo'] - 3 <= want <= a['hi'] + 3 else min(abs(want - a['lo']), abs(want - a['hi']))
                ch = sorted(aires[h['n']], key=ecart)
                if ch and ecart(ch[0]) <= 20:
                    a = ch[0]; f = min(.88, max(.12, (want - a['lo']) / max(1e-6, a['hi'] - a['lo']))); q = Point(a['av'][0] + (a['ar'][0] - a['av'][0]) * f, a['av'][1] + (a['ar'][1] - a['av'][1]) * f)
                    if not a['t'].contains(q): q = a['t'].representative_point() if a['t'].distance(q) > 3 else q
                    tees.append(dict(c=c, p=[round(q.x, 1), round(q.y, 1)], h=h['n'])); continue
                d = min(want, L.length) if C.get('borner_departs') else want; ok = lambda q: terrain.contains(q) and not interdit.buffer(4).contains(q)
                while d > L.length + 1 and not ok(Point(along(h['p'], d))): d -= 2   # jamais hors du golf, ni sur un green, un bunker ou l'eau
                p = along(h['p'], d); t = dict(c=c, p=p, h=h['n'])
                if abs(want - L.length) > 20 or aires[h['n']]: t['est'] = 1; est.append((h['n'], c))
                tees.append(t); continue
            cand = [[round(t.centroid.x, 1), round(t.centroid.y, 1)] for t in tpoly if L.distance(t) < 25 and L.project(t.centroid) < L.length * .5] + [list(h['p'][0])]
            cand.sort(key=lambda p: abs(dd(p) - want))
            if abs(dd(cand[0]) - want) <= 20: p = cand[0]; tees.append(dict(c=c, p=p, h=h['n']))
            else: p = along(h['p'], want); tees.append(dict(c=c, p=p, h=h['n'], est=1)); est.append((h['n'], c))
            got[c[0]] = round(dd(p))
        rep.append((h['n'], round(L.length), h['dist'][C['cols'][0]], h['og'])); h.pop('og')
    # relief provisoire (RGE ALTI) : le LiDAR le remplace ensuite dans lidar/<id>/relief.bin
    WM, HM = (E0 - W0) * mx, (N0 - S0) * my; cell = max(2.0, max(WM, HM) / 760); DW, DH = int(round(WM / cell)), int(round(HM / cell))
    bil = f'{OUT}/{cid}.bil'
    if C.get('relief') and not os.path.exists(bil):   # hors de France : le module de la source (outils/lidar/sources.py)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../lidar'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import sources; __import__(sources.SOURCES[C['relief']]['module']).grille(S0, W0, N0, E0, DW, DH).tofile(bil)
    if not os.path.exists(bil) or os.path.getsize(bil) != DW * DH * 4:
        url = f'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:4326&BBOX={S0},{W0},{N0},{E0}&WIDTH={DW}&HEIGHT={DH}&FORMAT=image/x-bil;bits=32'
        b = subprocess.run(['curl', '-s', '--max-time', '120', url], capture_output=True).stdout; assert len(b) == DW * DH * 4, b[:300]; open(bil, 'wb').write(b)
    dem = np.fromfile(bil, '<f4').reshape(DH, DW).copy(); dem[dem < -50] = -2; dem = np.clip(dem, -3, 3200)   # int16 au décimètre : jusqu'à 3276 m
    x0, z0 = P(W0, N0); x1, z1 = P(E0, S0)
    out = dict(src=C['src'], ext=[x0, z0, x1, z1], proj=dict(lon0=lon0, lat0=lat0, mx=mx, my=my), dem=dict(w=DW, h=DH, b64=base64.b64encode(np.round(dem * 10).astype('<i2').tobytes()).decode()),
               areas=areas, lines=lines, blds=[], trees=[], holes=holes, pins=pins, tees=tees, lh=None)
    json.dump(out, open(f'{OUT}/data-{cid}.json', 'w'), separators=(',', ':'))
    from collections import Counter
    info = dict(centre=[round(lat0, 5), round(lon0, 5)], emprise=[round(WM), round(HM)], dem=[DW, DH], surfaces=dict(Counter(a['k'] for a in areas)), chemins=len(lines), pins=len(pins),
                par=sum(h['par'] for h in holes), long={c: sum(h['dist'][c] for h in holes) for c in COLS}, estimes=len(est), octets=os.path.getsize(f'{OUT}/data-{cid}.json'), pars=[h['par'] for h in holes])
    print(cid, json.dumps(info, ensure_ascii=False)); print('  trou: ligne / carte blancs / écart green :', ' '.join(f'{n}:{a}/{b}/{g}' for n, a, b, g in rep)); return info
if __name__ == '__main__':
    for c in sys.argv[1:]: run(c)
