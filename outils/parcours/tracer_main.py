"""tracer_main.py outils/parcours/traces_main/<golf>.py [--ecrire] : tracé à la main d'un golf vide dans OSM (repère de vue_osm.py). La spec donne ID, BASE, FICHE, G (greens : cx,cz,grand,petit,angle° ou liste de points), C (points de passage), T (repères par couleur), A (aires : cx,cz,a,b,angle), X (autres surfaces).
Compare chaque repère à la carte ; --ecrire remplit la fiche et les retouches (garde sable-* et fa-*)."""
import sys,json,math,os
R=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..')+'/';s={};exec(open(sys.argv[1]).read(),s);ID=s['ID'];pr=json.load(open(s['BASE']+'.json'))['proj'];K={t['n']:t for t in json.load(open(R+f'cartes/{ID}.json'))['trous']}
def el(e,n=20):
    if isinstance(e[0],(tuple,list)):   # contour à la main : angles arrondis (Chaikin)
        p=[tuple(q) for q in e]
        for _ in range(2 if len(p)<25 else 1): p=[q for a,b in zip(p,p[1:]+p[:1]) for q in ((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]
        return p
    x,z,a,b=e[:4];t=math.radians(e[4] if len(e)>4 else 0);return [(x+a*math.cos(u)*math.cos(t)-b*math.sin(u)*math.sin(t),z+a*math.cos(u)*math.sin(t)+b*math.sin(u)*math.cos(t)) for u in [2*math.pi*i/n for i in range(n)]]
ce=lambda e:e[:2] if not isinstance(e[0],(tuple,list)) else tuple(sum(p[i] for p in e)/len(e) for i in(0,1))
ll=lambda p:[round(pr['lon0']+p[0]/pr['mx'],7),round(pr['lat0']-p[1]/pr['my'],7)]
L={};G={n:s.get('F',{}).get(n) or ce(e) for n,e in s['G'].items()}
for n in sorted(G):
    T=s['T'][n];C=s['C'].get(n,[]);o=[]
    for c,q in T.items():
        p=[q]+[k for k in C if math.dist(k,G[n])<math.dist(q,G[n])-15]+[G[n]];d=sum(math.dist(a,b) for a,b in zip(p,p[1:]));o.append(f"{c[0]} {d:.0f}/{K[n].get(c)}"+('  !!' if abs(d-K[n].get(c,d))>15 else ''))
    print(n,'par',K[n]['par'],' | '.join(o));L[n]=[next(iter(T.values()))]+C+[G[n]]
if '--ecrire' in sys.argv:
    f=R+f'outils/parcours/fiches/{ID}.json';F=dict(s['FICHE']);F['trous_dessines']={str(n):[ll(p) for p in q] for n,q in sorted(L.items())};json.dump(F,open(f,'w'),ensure_ascii=False,indent=1)
    A=[(f'g{n}','green',el(e)) for n,e in s['G'].items()]+[(f'dep{i}','tee',el(e,14)) for i,e in enumerate(s['A'],1)]+[(i,k,el(e)) for i,k,e in s.get('X',[])]
    # repère du fichier data : centre calculé par prep_course, lu s'il existe déjà
    d=R+f'data-{ID}.json'
    if os.path.exists(d):
        p=json.load(open(d))['proj'];g=lambda q:[round((ll(q)[0]-p['lon0'])*p['mx'],1),round((p['lat0']-ll(q)[1])*p['my'],1)];o=R+f'outils/parcours/retouches/{ID}.json'
        J=json.load(open(o)) if os.path.exists(o) else {};v=[a for a in J.get('areas',[]) if a['id'][:5]=='sable' or a['id'][:3]=='fa-']
        J.update(src=" + greens, départs, fairways, bunkers et lignes de jeu tracés d'après la photo aérienne de la DGT",areas=[dict(id=i,k=k,p=[g(q) for q in P]) for i,k,P in A]+v,tees={str(n):{c:g(q) for c,q in t.items()} for n,t in s['T'].items()})
        json.dump(J,open(o,'w'),ensure_ascii=False);print('fiche et retouches écrites')
    else: print('fiche écrite ; lancer nouveau.py puis trace.py encore')
