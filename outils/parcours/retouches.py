"""retouches.py <id> [--essai] : applique outils/parcours/retouches/<id>.json au fichier data du parcours.

Les retouches sont ce qu'on a tracé à la main d'après la photo aérienne quand la source (OSM) a un trou :
  "areas" : surfaces ajoutées à la FIN de areas (greenbook.json désigne les surfaces par leur rang).
            {"id":"r5-green","k":"green","p":[[x,z],...]}  ou  {"id":"r5-b1","k":"bunker","e":[cx,cz,rx,rz]} (ellipse)
            un plan d'eau peut avoir des îles : "h":[[[x,z],...]]
  "lines" : {"17":[[x,z],...]}  ligne de jeu d'un trou, du départ au drapeau
  "tees"  : {"17":{"white":[x,z],"blue":[x,z]}}  repères d'un trou (remplacent ceux du trou)
  "retirer" : ["123",...]  surfaces de la source effacées (contour décalé ou faux, redessiné dans "areas")
  "hcp"   : {"1":11,...}  handicaps des trous
  "src"   : texte ajouté à la fin de la source du parcours (crédit de la photo)
Coordonnées locales du fichier data (mètres, x vers l'est, z vers le sud).
À relancer après prep_course.py ; refaire ensuite prep_carte.py si des surfaces ont changé."""
import sys,json,math,os
R=os.path.dirname(os.path.abspath(__file__));RAC=os.path.normpath(R+'/../..')
cid=sys.argv[1];essai='--essai' in sys.argv
f=RAC+'/'+('data.json' if cid=='phare' else f'data-{cid}.json');D=json.load(open(f));S=json.load(open(f'{R}/retouches/{cid}.json'))
r1=lambda p:[round(p[0],1),round(p[1],1)]
def poly(a):
    if 'p' in a: return [r1(p) for p in a['p']]
    cx,cz,rx,rz=a['e'];n=max(10,int(round((rx+rz)*.9)))
    return [r1([cx+rx*math.cos(2*math.pi*i/n),cz+rz*math.sin(2*math.pi*i/n)]) for i in range(n)]
if S.get('retirer'): n0=len(D['areas']);D['areas']=[a for a in D['areas'] if str(a.get('id')) not in S['retirer']];print('surfaces retirées',n0-len(D['areas']))
ids={a.get('id'):i for i,a in enumerate(D['areas'])}
for a in S.get('areas',[]):
    n={'k':a['k'],'p':poly(a),'id':a['id']}
    if a.get('h'): n['h']=[[r1(p) for p in q] for q in a['h']]
    if a['id'] in ids: D['areas'][ids[a['id']]]=n;print('surface remplacée',a['id'])
    else: D['areas'].append(n);print('surface ajoutée',a['id'],a['k'],len(n['p']),'points')
H={h['n']:h for h in D['holes']}
for n,p in S.get('lines',{}).items():
    h=H[int(n)];vieux=h['p'][-1];h['p']=[r1(q) for q in p];L=sum(math.dist(h['p'][i],h['p'][i+1]) for i in range(len(h['p'])-1))
    print('trou',n,'ligne',round(L),'m, carte',h['dist'])
    # les drapeaux ne suivent pas l'ordre des trous : on déplace celui qui était au bout de l'ancienne ligne
    if D.get('pins'):
        i=min(range(len(D['pins'])),key=lambda i:math.dist(D['pins'][i],vieux))
        if math.dist(D['pins'][i],vieux)<15: D['pins'][i]=h['p'][-1]
        else: print('trou',n,'drapeau introuvable près de l\'ancienne ligne, À VÉRIFIER')
for n,t in S.get('tees',{}).items():
    # un repère estimé que la retouche laisse à sa place reste marqué estimé
    est={x['c']:x['p'] for x in D['tees'] if x.get('h')==int(n) and x.get('est')}
    D['tees']=[x for x in D['tees'] if x.get('h')!=int(n)]+[{'c':c,'p':r1(p),'h':int(n),**({'est':1} if c in est and math.dist(est[c],p)<.3 else {})} for c,p in t.items()]
    print('trou',n,'repères',list(t))
for n,v in S.get('hcp',{}).items(): H[int(n)]['hcp']=v
if S.get('hcp'): print('handicaps',sorted(h['hcp'] for h in D['holes'])==list(range(1,len(D['holes'])+1)) and 'complets' or 'À VÉRIFIER (doublons)')
if S.get('src') and S['src'] not in D.get('src',''): D['src']=D.get('src','')+S['src'];print('source complétée')
if not essai: json.dump(D,open(f,'w'),separators=(',',':'),ensure_ascii=False);print('écrit',f)
