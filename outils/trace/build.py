"""build.py <id> : spec.json (greens, lignes, par) + photo -> trace.json puis osm/<id>_trace.osm (OSM d'origine + ajouts)."""
import sys,json,math,cv2,numpy as np,xml.etree.ElementTree as ET
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import substring
from kit import geo
d=sys.argv[1];S=json.load(open(f'{d}/spec.json'));W,E,So,N,WP,HP=geo(d)
im=cv2.imread(f'{d}/all.jpg');ims=cv2.GaussianBlur(im,(0,0),1.5);hsv=cv2.cvtColor(ims,cv2.COLOR_BGR2HSV).astype(np.float32);h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32);mu=cv2.blur(g,(9,9));sd=np.sqrt(np.maximum(cv2.blur(g*g,(9,9))-mu*mu,0))
def green_poly(c):
    x,y=c;R=80
    # croissance de région sur la teinte du centre
    patch=ims[y-4:y+5,x-4:x+5].reshape(-1,3).mean(0);sub=ims[y-R:y+R,x-R:x+R].astype(np.float32)
    for tol in (10,14,18,24):
        M=((np.abs(sub-patch).max(2)<tol)&(sd[y-R:y+R,x-R:x+R]<9)).astype(np.uint8)
        M=cv2.morphologyEx(M,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)));M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
        n,lab=cv2.connectedComponents(M);i=lab[R,R]
        if not i: continue
        comp=(lab==i).astype(np.uint8);a=comp.sum()*.25
        if 180<=a<=1100 and comp[[0,-1],:].sum()==0 and comp[:,[0,-1]].sum()==0:
            k=max(cv2.findContours(comp,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea);hull=cv2.contourArea(cv2.convexHull(k))
            if cv2.contourArea(k)/hull<0.8: continue
            k=cv2.approxPolyDP(k,1.5,True)[:,0,:]+np.array([x-R,y-R]);return [list(map(int,p)) for p in k],round(a)
    return [[int(x+22*math.cos(t)),int(y+22*math.sin(t))] for t in np.linspace(0,6.283,20,endpoint=False)],0
T={'greens':[],'bunkers':[],'holes':{},'tees':[]};info=[]
G={int(k):tuple(v) for k,v in S['greens'].items()}
for n,c in ([] if S.get('have_greens') else [(n,c) for n,c in G.items() if n not in S.get('skip_greens',[])])+[('x',tuple(c)) for c in S.get('extra',[])]:
    p,a=green_poly(c);T['greens'].append(p);info.append((n,a))
print('greens (m², 0 = rond par défaut):',info)
for n in G: T['holes'][n]=[list(q) for q in S['lines'][str(n)]]+[list(G[n])]
lines={n:LineString(p) for n,p in T['holes'].items()};gp=[Polygon(p) for p in T['greens']] or [Point(c).buffer(20) for c in G.values()]
if S.get('bunkers'):
    lo=S['bunkers']
    B=((v>lo[0])&(s<lo[1])&(h>lo[2])&(h<lo[3])).astype(np.uint8);B=cv2.morphologyEx(B,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));B=cv2.morphologyEx(B,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    for k in cv2.findContours(B,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
        a=cv2.contourArea(k)*.25
        if a<22 or a>450: continue
        M=cv2.moments(k);pt=Point(M['m10']/M['m00'],M['m01']/M['m00'])
        if min(q.distance(pt) for q in gp)>S.get('bdist',50): continue
        T['bunkers'].append([list(map(int,p)) for p in cv2.approxPolyDP(k,1.0,True)[:,0,:]])
print('bunkers',len(T['bunkers']))
json.dump(T,open(f'{d}/trace.json','w'))
PAR={int(k):v for k,v in S['par'].items()}
for n,l in lines.items(): print(n,'par',PAR[n],'ligne',round(l.length/2),'carte',S.get('card',{}).get(str(n)))
# --- OSM : fichier d'origine + ajouts
r=ET.parse(S['osm']).getroot();nid=[9_000_000_000_000];wid=[9_000_000_000]
ll=lambda p:(W+p[0]/WP*(E-W),N-p[1]/HP*(N-So))
def way(pts,tags,close):
    ids=[]
    for p in pts:
        nid[0]+=1;lon,lat=ll(p);ET.SubElement(r,'node',id=str(nid[0]),lon=f'{lon:.7f}',lat=f'{lat:.7f}');ids.append(nid[0])
    if close: ids.append(ids[0])
    wid[0]+=1;w=ET.SubElement(r,'way',id=str(wid[0]))
    for k in ids: ET.SubElement(w,'nd',ref=str(k))
    for k,val in tags.items(): ET.SubElement(w,'tag',k=k,v=val)
for p in T['greens']: way(p,{'golf':'green'},True)
for b in T['bunkers']:
    if len(b)>=3: way(b,{'golf':'bunker'},True)
for n,l in lines.items():
    if n in S.get('skip_lines',[]): continue
    way(list(l.coords),{'golf':'hole','ref':str(n),'par':str(PAR[n])},False)
    if PAR[n]>3 and S.get('fairways',True) and (S.get('fairways') is True or n in S.get('fairways',[]) or S.get('fairways',True) is True):
        f=substring(l,min(180,l.length*.3),l.length-60).buffer(30,cap_style=1).simplify(2);way(list(f.exterior.coords)[:-1],{'golf':'fairway'},True)
order={'node':0,'way':1,'relation':2};els=[e for e in r if e.tag in order];els.sort(key=lambda e:order[e.tag]);r[:]=els
ET.ElementTree(r).write(f'./osm/{d}_trace.osm',encoding='utf-8')
