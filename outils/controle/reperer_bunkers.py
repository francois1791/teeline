"""reperer_bunkers.py <id> : repère les bunkers sur la photo IGN (sable clair près des fairways et des greens) -> $TEE_CONTROLE/bk/<id>.json + image de contrôle.
À trier ensuite à l'œil avec planche_bunkers.py <id> (vignettes numérotées), puis ranger ceux qu'on garde dans outils/parcours/retouches/<id>.json.
Ne voit pas le sable gris ou à l'ombre ; prend aussi des chemins, de la terre nue et des toits : le tri à l'œil est obligatoire."""
import sys,json,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
import photo
BK=photo.SOR+'bk/';os.makedirs(BK,exist_ok=True)
cid=sys.argv[1];RES=0.4;D=photo.load(cid);x0,z0,x1,z1=photo.bbox(D,30)
raw=f'{BK}{cid}-raw.png'
if os.path.exists(raw): im=cv2.imread(raw)
else: im=photo.fetch(D,x0,z0,x1,z1,RES,'ign');cv2.imwrite(raw,im)
P=lambda p:[(p[0]-x0)/RES,(p[1]-z0)/RES]
def pol(a):
    try:
        q=Polygon(a['p']).buffer(0);return q if q.area>1 else None
    except Exception: return None
fw=[q for q in (pol(a) for a in D['areas'] if a['k']=='fairway') if q];gr=[q for q in (pol(a) for a in D['areas'] if a['k']=='green') if q]
bk=[q for q in (pol(a) for a in D['areas'] if a['k']=='bunker') if q];wa=[q for q in (pol(a) for a in D['areas'] if a['k']=='water') if q]
lines=[LineString(h['p']) for h in D['holes']]
BL=[]
for bd in D.get('blds',[]):
    try: BL.append(Polygon(bd['p'] if isinstance(bd,dict) else bd).buffer(4))
    except Exception: pass
BL=unary_union(BL) if BL else None
zone=unary_union([q.buffer(22) for q in fw]+[q.buffer(35) for q in gr]+[l.buffer(28) for l in lines]);G=unary_union(gr) if gr else None;B=unary_union(bk).buffer(3) if bk else None
ims=cv2.GaussianBlur(im,(0,0),1.0);hsv=cv2.cvtColor(ims,cv2.COLOR_BGR2HSV).astype(np.float32);h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
b,g,r=[ims[...,i].astype(np.float32) for i in range(3)]
TH=json.loads(sys.argv[2]) if len(sys.argv)>2 else {}
vmin=TH.get('v',178);smax=TH.get('s',95);smin=TH.get('s0',8);v90=TH.get('v90',197)
M=((v>vmin)&(s<smax)&(s>smin)&(h>12)&(h<34)&(r>g)&(g>b)).astype(np.uint8)
core=cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
LO=((v>158)&(s<85)&(h>8)&(h<40)&(r>=g)&(g>=b)).astype(np.uint8)          # bord plus terne du même bunker : on l'ajoute jusqu'à 2,4 m du coeur
M=((core>0)|((LO>0)&(cv2.dilate(core,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))>0))).astype(np.uint8)
M=cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
out=[];rej=[]
for k in cv2.findContours(M,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
    a=cv2.contourArea(k)*RES*RES
    if a<8: continue
    if a<12 or a>900: rej.append(('taille %d'%a,[[x0+p[0]*RES,z0+p[1]*RES] for p in k[:,0,:]]));continue
    pts=[[x0+p[0]*RES,z0+p[1]*RES] for p in cv2.approxPolyDP(k,1.2,True)[:,0,:]]
    if len(pts)<4: continue
    q=Polygon(pts).buffer(0)
    if q.is_empty or q.geom_type!='Polygon': continue
    c=q.centroid
    if not zone.contains(c): rej.append(('zone',pts));continue
    if G is not None and q.intersection(G).area>.3*q.area: rej.append(('green',pts));continue
    if B is not None and q.intersection(B).area>.2*q.area: rej.append(('osm',pts));continue          # déjà dans les données
    mk=np.zeros(im.shape[:2],np.uint8);cv2.drawContours(mk,[k],-1,1,-1)
    if np.percentile(v[mk.astype(bool)],90)<v90 and np.median(s[mk.astype(bool)])>=50: rej.append(('terne',pts));continue   # terre nue, pas du sable
    if BL is not None and BL.intersects(q): rej.append(('bâti',pts));continue
    (cx,cy),(w,hh),ang=cv2.minAreaRect(k);el=max(w,hh)/max(1,min(w,hh));sol=a/(cv2.contourArea(cv2.convexHull(k))*RES*RES)
    if el>4.5 or sol<.55: rej.append(('forme',pts));continue                    # chemin, bord de route
    out.append({'p':[[round(x,1),round(z,1)] for x,z in pts],'a':round(a),'c':[round(c.x,1),round(c.y,1)]})
json.dump(out,open(f'{BK}{cid}.json','w'));json.dump([[w,[round(sum(p[0] for p in pts)/len(pts),1),round(sum(p[1] for p in pts)/len(pts),1)]] for w,pts in rej],open(f'{BK}{cid}-rej.json','w'))
o=photo.draw(D,im,x0,z0,RES)
for q in out: cv2.polylines(o,[np.array([P(p) for p in q['p']],np.int32)],True,(0,0,255),2)
for w,pts in rej: cv2.polylines(o,[np.array([P(p) for p in pts],np.int32)],True,(255,0,0),1)
cv2.imwrite(f'{BK}{cid}.jpg',o,[cv2.IMWRITE_JPEG_QUALITY,85]);print(cid,'bunkers trouvés',len(out),'déjà',len(bk),'rejetés',len(rej),o.shape, 'surface',sum(q['a'] for q in out))
