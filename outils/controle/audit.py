"""audit.py [ids] : contrôle des données de chaque parcours (longueur jouée depuis chaque repère contre la carte, green sous chaque drapeau,
repères et lignes dans le contour, greens sans trou, fichiers lidar). Sans argument : tous les parcours de beta/index.html. Sorties dans $TEE_CONTROLE (/tmp/controle/)."""
import json,re,sys,math,os
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
R=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..')+'/';SOR=os.environ.get('TEE_CONTROLE','/tmp/controle/');os.makedirs(SOR,exist_ok=True)
s=open(R+'beta/index.html',encoding='utf-8').read()
i=s.index('const COURSES');blk=s[i:i+900000]
CO={}
for m in re.finditer(r"\n\s*([a-z]+):\{ll:\[[-\d.]+,[-\d.]+\],(.*?)\n\s*(?:cr:[^\n]*?,)?notes:",blk,re.S):
    b=m.group(2);g=lambda k:re.search(k,b)
    CO[m.group(1)]=dict(nh=int(g(r"nh:(\d+)").group(1)),par=int(g(r"par:(\d+)").group(1)),len=int(g(r"len:'([^']*)'").group(1).replace('\u202f','').replace(' ','').replace('m','')),file=g(r"file:'([^']*)'").group(1),tees=re.findall(r"'(\w+)'",g(r"tees:\[([^\]]*)\]").group(1)),main=g(r"main:'(\w+)'").group(1),lidar=(g(r"lidar:'([^']*)'") or [None,None])[1])
def poly(p):
    try:
        q=Polygon(p)
        return q if q.is_valid else q.buffer(0)
    except Exception:return None
def depuis(t,p):
    best=(1e18,0)
    for i in range(len(p)-1):
        ax,ay=p[i];bx,by=p[i+1];dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy or 1
        u=max(0,min(1,((t[0]-ax)*dx+(t[1]-ay)*dy)/L));d=math.hypot(t[0]-ax-u*dx,t[1]-ay-u*dy)
        if d<best[0]:best=(d,i)
    return [t]+p[best[1]+1:]
def run(cid,out):
    c=CO[cid];D=json.load(open(R+c['file']))
    A=D['areas'];H=sorted(D['holes'],key=lambda h:h['n'])
    by={}
    for a in A:
        q=poly(a['p']) if len(a['p'])>=3 else None
        if q is not None and not q.is_empty:by.setdefault(a['k'],[]).append(q)
    course=unary_union(by.get('course',[])) if by.get('course') else None
    greens=by.get('green',[]);fw=by.get('fairway',[]);bk=by.get('bunker',[]);wa=by.get('water',[]);te=by.get('tee',[])
    P=[];W=P.append
    info=f"{cid}: {len(H)} trous, {len(greens)} greens, {len(fw)} fairways, {len(bk)} bunkers, {len(wa)} plans d'eau, {len(te)} aires de départ, {len(D['tees'])} repères, contour {course.area/1e4:.1f} ha" if course is not None else f"{cid}: PAS DE CONTOUR"
    if len(H)!=c['nh']:W(f"nombre de trous {len(H)} != {c['nh']}")
    if sum(h['par'] for h in H)!=c['par']:W(f"somme des pars {sum(h['par'] for h in H)} != {c['par']}")
    tot={k:sum(h['dist'].get(k,0) for h in H) for k in c['tees']}
    if tot.get(c['main'])!=c['len']:W(f"total {c['main']} {tot.get(c['main'])} != affiché {c['len']}")
    hc=[h.get('hcp') for h in H]
    if len(set(hc))!=len(hc):W(f"handicaps en double : {sorted(hc)}")
    # repères -> trou
    tm={}
    for t in D['tees']:
        n=t.get('h')
        if not n:
            bd=60;n=None
            for h in H:
                d=math.dist(h['p'][0],t['p'])
                if d<bd:bd=d;n=h['n']
        if n:tm.setdefault((n,t['c']),[]).append(t['p'])
        else:W(f"repère {t['c']} à {t['p']} rattaché à aucun trou")
    rows=[]
    for k,h in enumerate(H):
        n=h['n'];pin=h['p'][-1];L=[];fl=[]
        # green
        gp=Point(pin);gd=min((g.distance(gp) for g in greens),default=1e9)
        gin=[g for g in greens if g.distance(gp)<1]
        if gd>1:fl.append(f"drapeau à {gd:.0f} m du green le plus proche" if gd<1e8 else "aucun green")
        garea=gin[0].area if gin else 0
        if gin and (garea<150 or garea>1500):fl.append(f"green de {garea:.0f} m²")
        if gin:
            ctr=gin[0].centroid
            if ctr.distance(gp)>12:fl.append(f"drapeau à {ctr.distance(gp):.0f} m du centre du green")
        # longueurs
        for col in c['tees']:
            card=h['dist'].get(col)
            ts=tm.get((n,col))
            if card is None:fl.append(f"pas de distance {col}");continue
            if not ts:fl.append(f"repère {col} absent");continue
            if len(ts)>1:fl.append(f"{len(ts)} repères {col}")
            t=ts[0];line=depuis(t,h['p'])
            if len(line)<len(h['p']):fl.append(f"repère {col} après le {len(h['p'])-len(line)}e point de la ligne (ligne en retour dans l'app)")
            g=sum(math.dist(line[i],line[i+1]) for i in range(len(line)-1))
            L.append((col,card,round(g)))
            if abs(g-card)>max(12,0.05*card):fl.append(f"{col} : tracé {g:.0f} m pour {card} m sur la carte")
            if course is not None and course.distance(Point(t))>0.5:fl.append(f"repère {col} à {course.distance(Point(t)):.0f} m hors contour")
        # ordre des repères (du plus long au plus court)
        ds=[h['dist'].get(col) for col in c['tees'] if h['dist'].get(col) is not None]
        # ligne hors contour
        ln=LineString(h['p'])
        if course is not None:
            o=ln.difference(course).length
            if o>2:fl.append(f"ligne de jeu hors contour sur {o:.0f} m")
        g0=sum(math.dist(h['p'][i],h['p'][i+1]) for i in range(len(h['p'])-1))
        # fairway
        if h['par']>3:
            fwu=unary_union(fw) if fw else None
            cov=ln.intersection(fwu).length/ln.length if fwu is not None else 0
            if cov<0.3:fl.append(f"fairway sur {cov*100:.0f} % de la ligne")
        # eau sur la ligne
        # enchaînement
        if k+1<len(H):
            nx=H[k+1];d=math.dist(pin,nx['p'][0])
            if d>300:fl.append(f"{d:.0f} m du green au départ du {nx['n']}")
        # par vs longueur
        mx=max(ds) if ds else 0
        if (h['par']==3 and mx>230) or (h['par']==4 and not 215<=mx<=450) or (h['par']==5 and mx<410):fl.append(f"par {h['par']} de {mx} m")
        # coude: nombre de points
        rows.append((n,h['par'],len(h['p']),round(g0),L,fl))
    # greens partagés
    for a in range(len(H)):
        for b in range(a+1,len(H)):
            d=math.dist(H[a]['p'][-1],H[b]['p'][-1])
            if d<20:W(f"trous {H[a]['n']} et {H[b]['n']} : drapeaux à {d:.0f} m l'un de l'autre")
            d=math.dist(H[a]['p'][0],H[b]['p'][0])
    # greens orphelins
    used=set()
    for h in H:
        gp=Point(h['p'][-1])
        for gi,g in enumerate(greens):
            if g.distance(gp)<1:used.add(gi)
    orph=[g for gi,g in enumerate(greens) if gi not in used and g.area>150]
    if orph:W(f"{len(orph)} green(s) sans trou (putting green ou green oublié) : "+', '.join(f"({g.centroid.x:.0f},{g.centroid.y:.0f}) {g.area:.0f} m²" for g in orph))
    # lidar
    if c['lidar']:
        need=['ao.png','bunkers.json','canopy_vec.json','contours.json','relief.bin','greenbook.json','hachures.json','labels.json']
        miss=[f for f in need if not os.path.exists(R+c['lidar']+f)]
        if miss:W('fichiers de carte absents : '+', '.join(miss))
        else:
            for f in ('contours.json','canopy_vec.json','hachures.json','bunkers.json'):
                sz=os.path.getsize(R+c['lidar']+f)
                if sz<200:W(f"{f} vide ({sz} o)")
    else:W('pas de carte LiDAR')
    out.append((cid,info,tot,P,rows))
out=[]
ids=sys.argv[1:] or list(CO)
for cid in ids:run(cid,out)
for cid,info,tot,P,rows in out:
    print('='*100);print(info);print('totaux',tot)
    for p in P:print('  !',p)
    for n,par,np_,g0,L,fl in rows:
        if fl:print(f"  trou {n:2d} par {par} : "+' ; '.join(fl))
json.dump([(cid,info,tot,P,[(n,par,np_,g0,L,fl) for n,par,np_,g0,L,fl in rows]) for cid,info,tot,P,rows in out],open(SOR+'audit.json','w'),ensure_ascii=False)
