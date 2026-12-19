"""Données d'un nouveau parcours pour Tee Line : OpenStreetMap + relief IGN + carte de score.
Usage : python3 prep_course.py <id>   -> new/data-<id>.json et new/<id>.svg (tracé de l'écran de chargement)
Les fichiers .osm viennent de api.openstreetmap.org/api/0.6/map?bbox=... (dossier osm/)."""
import sys, os, math, json, base64, subprocess, xml.etree.ElementTree as ET
import numpy as np
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import polygonize, unary_union
Y = lambda *v: tuple(int(round(x * 0.9144)) for x in v)   # yards -> mètres
COLS = ('white', 'yellow', 'blue', 'red')
CFG = {
 # par, hcp, blanc, jaune, bleu, rouge
 'arcangues': dict(osm='arcangues', rel='19234969', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf d'Arcangues (GolfPass, yards convertis)",
   card={1:(4,16)+Y(410,386,369,347),2:(5,6)+Y(456,419,397,377),3:(4,14)+Y(313,292,281,269),4:(3,18)+Y(163,141,113,84),5:(4,8)+Y(377,346,326,306),6:(3,10)+Y(178,167,157,135),
         7:(5,4)+Y(462,433,422,404),8:(4,12)+Y(364,329,312,291),9:(4,2)+Y(393,357,335,305),10:(4,7)+Y(432,409,374,374),11:(3,13)+Y(162,133,117,100),12:(5,1)+Y(509,490,468,462),
         13:(4,9)+Y(353,289,278,268),14:(3,15)+Y(194,164,153,128),15:(4,5)+Y(346,319,308,271),16:(4,3)+Y(322,297,281,259),17:(4,17)+Y(357,327,309,287),18:(5,11)+Y(509,481,446,425)}),
 'hossegor': dict(osm='hossegor', rel='6454953', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf d'Hossegor (1golf.eu)",
   card={1:(5,15,434,421,389,356),2:(3,17,141,141,126,102),3:(4,9,323,304,277,259),4:(5,11,469,459,399,358),5:(3,7,188,166,144,120),6:(4,1,395,363,336,314),
         7:(4,5,366,354,314,299),8:(3,13,170,146,119,112),9:(4,3,373,345,333,294),10:(4,4,374,343,333,313),11:(4,8,358,321,301,291),12:(5,18,429,411,375,350),
         13:(4,6,356,326,313,294),14:(3,14,141,123,118,104),15:(5,12,435,421,369,362),16:(4,2,368,348,316,298),17:(3,16,160,147,131,123),18:(4,10,317,303,281,263)}),
 'seignosse': dict(osm='seignosse', rel='19211216', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf de Seignosse (GolfPass, yards convertis)",
   card={1:(4,5)+Y(409,387,338,288),2:(4,13)+Y(301,301,274,219),3:(4,1)+Y(383,349,349,311),4:(5,7)+Y(453,453,431,381),5:(3,17)+Y(144,122,122,94),6:(4,11)+Y(365,350,323,265),
         7:(5,3)+Y(509,509,440,418),8:(3,15)+Y(133,116,108,82),9:(4,9)+Y(346,317,317,256),10:(4,10)+Y(317,317,259,230),11:(5,6)+Y(549,527,474,434),12:(3,18)+Y(128,110,100,87),
         13:(4,2)+Y(457,439,417,379),14:(4,12)+Y(336,336,294,243),15:(4,16)+Y(335,335,303,268),16:(3,14)+Y(186,186,174,142),17:(4,8)+Y(386,361,323,267),18:(5,4)+Y(579,559,500,429)}),
 'moliets': dict(osm='moliets', way='122106732', name='Forêt et Océan', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf de Moliets (GolfPass, yards convertis)",
   card={1:(4,11)+Y(358,331,320,280),2:(4,1)+Y(416,388,388,353),3:(5,5)+Y(526,492,482,453),4:(4,13)+Y(392,375,362,351),5:(5,9)+Y(506,466,455,400),6:(3,7)+Y(200,157,141,116),
         7:(4,3)+Y(405,399,357,293),8:(3,17)+Y(145,129,122,116),9:(4,15)+Y(366,330,330,262),10:(4,16)+Y(366,366,330,278),11:(4,2)+Y(387,363,347,304),12:(3,14)+Y(145,121,121,91),
         13:(4,4)+Y(341,341,299,237),14:(4,12)+Y(374,374,331,311),15:(5,10)+Y(489,427,427,349),16:(3,18)+Y(145,125,125,106),17:(5,6)+Y(518,483,469,448),18:(4,8)+Y(378,365,349,349)}),
 'airial': dict(osm='moliets', way='122106732', name='Airial', src="OSM (© contributeurs OpenStreetMap, ODbL) + IGN LiDAR HD + carte de score du Golf de Moliets (GolfPass)",
   card={1:(4,8,285,240,210,200),2:(3,6,110,95,75,65),3:(5,5,440,420,400,380),4:(3,9,120,100,80,60),5:(3,4,150,135,115,100),6:(4,2,315,290,270,250),7:(3,3,165,145,120,90),8:(3,7,150,130,115,95),9:(3,1,170,150,120,110)}),
}
def run(cid, C=None, osm_path=None, OUT='./new'):
    C = C or CFG[cid]
    r = ET.parse(osm_path or f'./osm/{C["osm"]}.osm').getroot()
    tg = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
    nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat')), tg(n)) for n in r.findall('node')}
    ways = {w.get('id'): ([x.get('ref') for x in w.findall('nd')], tg(w)) for w in r.findall('way')}
    co = lambda nds: [nodes[i][:2] for i in nds if i in nodes]
    if C.get('rel'):
        rel = [x for x in r.findall('relation') if x.get('id') == C['rel']][0]
        outs = [LineString(co(ways[m.get('ref')][0])) for m in rel.findall('member') if m.get('type') == 'way' and m.get('role') != 'inner' and m.get('ref') in ways]
        polys = list(polygonize(unary_union(outs))); cpoly = unary_union(polys)
        skip = {m.get('ref') for m in rel.findall('member')}
    else:
        cpoly = Polygon(co(ways[C['way']][0])); skip = {C['way']}
    # trous
    hw = []
    for wid, (nds, t) in ways.items():
        if t.get('golf') != 'hole' or not str(t.get('ref', '')).isdigit(): continue
        if C.get('name') and not (t.get('name') or '').startswith(C['name']): continue
        L = LineString(co(nds))
        if not cpoly.buffer(0.0004).intersects(L): continue
        hw.append((int(t['ref']), co(nds), t))
    hw.sort(key=lambda h: h[0]); assert [h[0] for h in hw] == list(range(1, len(C['card']) + 1)), [h[0] for h in hw]
    if C.get('name'):   # un des parcours d'un même golf : on cadre sur ses trous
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
        if t.get('par') and int(t['par']) != par: print('  ! par OSM différent trou', n, t.get('par'), par)
        holes.append(dict(n=n, par=par, hcp=hcp, dist=dict(zip(COLS, d)), p=ring(pts)))
    for wid, (nds, t) in ways.items():
        pts = co(nds)
        if len(pts) < 2 or wid in skip or t.get('golf') == 'hole' or t.get('leisure') == 'golf_course': continue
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
    for i, (x, y, t) in nodes.items():
        if not inside.contains(Point(x, y)): continue
        if t.get('golf') == 'pin': pins.append(list(P(x, y)))
        if t.get('golf') == 'tee' and t.get('tee'):
            for c in t['tee'].split(';'): raw.append(dict(c=c.strip(), p=list(P(x, y))))
    gp = [Polygon(a['p']) for a in areas if a['k'] == 'green']
    for h in holes:   # sens de la ligne : elle doit finir sur un green
        d0 = min((g.distance(Point(h['p'][0])) for g in gp), default=0); d1 = min((g.distance(Point(h['p'][-1])) for g in gp), default=0)
        if d0 + 15 < d1: h['p'] = h['p'][::-1]; print('  ligne retournée trou', h['n'])
        h['og'] = round(min(d0, d1))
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
    for h in holes:
        L = LineString(h['p']); start = Point(h['p'][0]); got = {}
        dd = lambda p: L.length - L.project(Point(p)) + L.distance(Point(p))
        for c in COLS:
            want = h['dist'][c]
            cand = sorted([t['p'] for t in raw if c in t['c'].replace('black', 'white') .split() + [t['c']] and t['c'] in (c, 'black' if c == 'white' else c) and start.distance(Point(t['p'])) < 140 and abs(dd(t['p']) - want) <= 45], key=lambda p: abs(dd(p) - want))
            if cand: p = cand[0]; tees.append(dict(c=c, p=p, h=h['n'])); got[c[0]] = round(dd(p)); continue
            cand = [[round(t.centroid.x, 1), round(t.centroid.y, 1)] for t in tpoly if L.distance(t) < 25 and L.project(t.centroid) < L.length * .5] + [list(h['p'][0])]
            cand.sort(key=lambda p: abs(dd(p) - want))
            if abs(dd(cand[0]) - want) <= 20: p = cand[0]; tees.append(dict(c=c, p=p, h=h['n']))
            else: p = along(h['p'], want); tees.append(dict(c=c, p=p, h=h['n'], est=1)); est.append((h['n'], c))
            got[c[0]] = round(dd(p))
        rep.append((h['n'], round(L.length), h['dist']['white'], h['og'])); h.pop('og')
    # relief provisoire (RGE ALTI) : le LiDAR le remplace ensuite dans lidar/<id>/dem_mesh.f32
    WM, HM = (E0 - W0) * mx, (N0 - S0) * my; cell = max(2.0, max(WM, HM) / 760); DW, DH = int(round(WM / cell)), int(round(HM / cell))
    bil = f'{OUT}/{cid}.bil'
    if not os.path.exists(bil) or os.path.getsize(bil) != DW * DH * 4:
        url = f'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:4326&BBOX={S0},{W0},{N0},{E0}&WIDTH={DW}&HEIGHT={DH}&FORMAT=image/x-bil;bits=32'
        b = subprocess.run(['curl', '-s', '--max-time', '120', url], capture_output=True).stdout; assert len(b) == DW * DH * 4, b[:300]; open(bil, 'wb').write(b)
    dem = np.fromfile(bil, '<f4').reshape(DH, DW).copy(); dem[dem < -50] = -2; dem = np.clip(dem, -3, 300)
    x0, z0 = P(W0, N0); x1, z1 = P(E0, S0)
    out = dict(src=C['src'], ext=[x0, z0, x1, z1], proj=dict(lon0=lon0, lat0=lat0, mx=mx, my=my), dem=dict(w=DW, h=DH, b64=base64.b64encode(np.round(dem * 10).astype('<i2').tobytes()).decode()),
               areas=areas, lines=lines, blds=[], trees=[], holes=holes, pins=pins, tees=tees, lh=None)
    json.dump(out, open(f'{OUT}/data-{cid}.json', 'w'), separators=(',', ':'))
    # tracé de l'écran de chargement
    cx = [p[0] for a in areas if a['k'] == 'course' for p in a['p']]; cz = [p[1] for a in areas if a['k'] == 'course' for p in a['p']]; bx0, bx1, bz0, bz1 = min(cx), max(cx), min(cz), max(cz); s = 200 / max(bx1 - bx0, bz1 - bz0)
    pt = lambda p: ' '.join(f'{(x - bx0) * s:.1f},{(z - bz0) * s:.1f}' for x, z in p)
    sv = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {round((bx1 - bx0) * s)} {round((bz1 - bz0) * s)}" stroke-linejoin="round">'
    for a in areas:
        if a['k'] == 'course': sv += f'<polygon points="{pt(a["p"])}" fill="#d3dcae" stroke="#2b2a26" stroke-width="1.4"/>'
    for k, st in (('fairway', 'fill="#bfd48c"'), ('water', 'fill="#9cc3d3" stroke="#2b2a26" stroke-width=".5"'), ('tee', 'fill="#a9c97a"'), ('green', 'fill="#93bf63" stroke="#2b2a26" stroke-width=".5"'), ('bunker', 'fill="#f3ead0" stroke="#2b2a26" stroke-width=".5"')):
        for a in areas:
            if a['k'] == k: sv += f'<polygon points="{pt(a["p"])}" {st}/>'
    for h in holes: sv += f'<polyline points="{pt(h["p"])}" fill="none" stroke="#e4572e" stroke-width="2" stroke-linecap="round"/>'
    open(f'{OUT}/{cid}.svg', 'w').write(sv + '</svg>')
    from collections import Counter
    info = dict(centre=[round(lat0, 5), round(lon0, 5)], emprise=[round(WM), round(HM)], dem=[DW, DH], surfaces=dict(Counter(a['k'] for a in areas)), chemins=len(lines), pins=len(pins),
                par=sum(h['par'] for h in holes), long={c: sum(h['dist'][c] for h in holes) for c in COLS}, estimes=len(est), octets=os.path.getsize(f'{OUT}/data-{cid}.json'), pars=[h['par'] for h in holes])
    print(cid, json.dumps(info, ensure_ascii=False)); print('  trou: ligne / carte blancs / écart green :', ' '.join(f'{n}:{a}/{b}/{g}' for n, a, b, g in rep)); return info
if __name__ == '__main__':
    for c in sys.argv[1:]: run(c)
