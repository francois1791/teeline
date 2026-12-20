"""planche.py <id> : vignettes de chaque bunker repéré (photo brute à gauche du contour) pour juger à l'œil"""
import sys,json,math,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2,photo
BK=photo.SOR+'bk/';os.makedirs(BK,exist_ok=True)
cid=sys.argv[1];RES=0.4;D=photo.load(cid);x0,z0,x1,z1=photo.bbox(D,30);im=cv2.imread(f'{BK}{cid}-raw.png');L=json.load(open(f'{BK}{cid}.json'))
S=70;N=len(L);cols=9;rows=math.ceil(N/cols);T=210;sheet=np.zeros((rows*T,cols*T,3),np.uint8)
for i,q in enumerate(L):
    cx=int((q['c'][0]-x0)/RES);cy=int((q['c'][1]-z0)/RES);pad=cv2.copyMakeBorder(im,S,S,S,S,cv2.BORDER_CONSTANT);t=pad[cy:cy+2*S,cx:cx+2*S].copy()
    t=cv2.resize(t,(T,T),interpolation=cv2.INTER_CUBIC);k=T/(2*S)
    for q2 in L:
        if q2 is not q: cv2.polylines(t,[np.array([[((p[0]-x0)/RES-cx+S)*k,((p[1]-z0)/RES-cy+S)*k] for p in q2['p']],np.int32)],True,(0,255,255),1)
    for a in D['areas']:
        if a['k']=='bunker': cv2.polylines(t,[np.array([[((p[0]-x0)/RES-cx+S)*k,((p[1]-z0)/RES-cy+S)*k] for p in a['p']],np.int32)],True,(255,255,0),1)
    pts=np.array([[((p[0]-x0)/RES-cx+S)*k,((p[1]-z0)/RES-cy+S)*k] for p in q['p']],np.int32);cv2.polylines(t,[pts],True,(0,0,255),1)
    cv2.putText(t,f"{i} {q['a']}m2",(4,14),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,0,0),3);cv2.putText(t,f"{i} {q['a']}m2",(4,14),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,255,255),1)
    r,c=divmod(i,cols);sheet[r*T:(r+1)*T,c*T:(c+1)*T]=t
cv2.imwrite(f'{BK}{cid}-planche.jpg',sheet,[cv2.IMWRITE_JPEG_QUALITY,88]);print(sheet.shape)
