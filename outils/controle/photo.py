"""photo.py <id> [esri] : photo aérienne + tracé du parcours (data json) -> $TEE_CONTROLE/ph/<id>.jpg (/tmp/controle/ par défaut) (1 px = 1 m) ; crop : photo.py <id> crop x0 z0 x1 z1 out [res]"""
import sys,os,json,math,subprocess,re
import numpy as np,cv2
R=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..')+'/';SOR=os.environ.get('TEE_CONTROLE','/tmp/controle/');OUT=SOR+'ph/';os.makedirs(OUT,exist_ok=True)
FILES={'phare':'data.json'}
sys.path.insert(0,R+'outils/lidar');import sources;SRC_IGN=sources.IGN['photo'];PHOTO={}   # la photo suit la source du dernier parcours chargé (fiche : relief)
def load(cid):
    PHOTO['S']=sources.de_la_fiche(cid);PHOTO['u']=PHOTO['S']['photo']
    D=json.load(open(R+FILES.get(cid,f'data-{cid}.json')));return D
def bbox(D,m=60):
    xs=[];zs=[]
    for a in D['areas']:
        if a['k']=='course':
            for x,z in a['p']:xs.append(x);zs.append(z)
    for h in D['holes']:
        for x,z in h['p']:xs.append(x);zs.append(z)
    return min(xs)-m,min(zs)-m,max(xs)+m,max(zs)+m
def fetch(D,x0,z0,x1,z1,res,src):
    PH=PHOTO.get('u') or SRC_IGN
    pr=D['proj'];lon=lambda x:pr['lon0']+x/pr['mx'];lat=lambda z:pr['lat0']-z/pr['my']
    WP=int(round((x1-x0)/res));HP=int(round((z1-z0)/res));im=np.zeros((HP,WP,3),np.uint8);T=1800
    for y in range(0,HP,T):
        for x in range(0,WP,T):
            w=min(T,WP-x);h=min(T,HP-y)
            w0=lon(x0+x*res);e0=lon(x0+(x+w)*res);n0=lat(z0+y*res);s0=lat(z0+(y+h)*res)
            ua=f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox={w0},{s0},{e0},{n0}&bboxSR=4326&imageSR=4326&size={w},{h}&format=jpg&f=image'
            if PH in ('module','tuiles') and src!='esri':im[y:y+h,x:x+w]=sources.photo(PHOTO['S'],s0,w0,n0,e0,w,h);continue
            u=PH.format(s=s0,w=w0,n=n0,e=e0,W=w,H=h)
            t=None;tmp=f'{SOR}t{os.getpid()}.jpg'
            for k in range(4):
                subprocess.run(['curl','-s','--max-time','90',ua if src=='esri' else u,'-o',tmp]);t=cv2.imread(tmp)
                if t is not None and t.shape[:2]==(h,w):break
            if t is not None and t.shape[:2]==(h,w):im[y:y+h,x:x+w]=t
    return im
def draw(D,im,x0,z0,res,big=1.0):
    P=lambda p:[int(round((p[0]-x0)/res)),int(round((p[1]-z0)/res))]
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB);lab[...,0]=cv2.createCLAHE(2.0,(8,8)).apply(lab[...,0]);o=cv2.cvtColor(lab,cv2.COLOR_LAB2BGR)
    C={'course':(255,255,255),'fairway':(140,255,140),'green':(255,0,255),'bunker':(0,255,255),'water':(255,200,0),'tee':(255,128,0)}
    for a in D['areas']:
        if a['k'] in C and len(a['p'])>=3:cv2.polylines(o,[np.array([P(p) for p in a['p']],np.int32)],True,C[a['k']],1 if a['k']!='green' else 2)
    TC={'white':(255,255,255),'yellow':(0,230,255),'blue':(255,120,0),'red':(0,0,255),'black':(0,0,0),'orange':(0,140,255)}
    for h in D['holes']:
        q=np.array([P(p) for p in h['p']],np.int32);cv2.polylines(o,[q],False,(0,140,255),2)
        cv2.circle(o,tuple(int(v) for v in q[-1]),4,(0,0,255),-1)
        s=max(.6,1.0*big);t0=tuple(int(v) for v in q[0])
        cv2.putText(o,str(h['n']),(t0[0]+6,t0[1]+6),cv2.FONT_HERSHEY_SIMPLEX,s,(0,0,0),5);cv2.putText(o,str(h['n']),(t0[0]+6,t0[1]+6),cv2.FONT_HERSHEY_SIMPLEX,s,(0,220,255),2)
    for t in D['tees']:
        c=tuple(int(v) for v in P(t['p']));cv2.circle(o,c,4,(0,0,0),-1);cv2.circle(o,c,3,TC.get(t['c'],(128,128,128)),-1)
    return o
if __name__=='__main__':
    a=sys.argv;cid=a[1];D=load(cid)
    if len(a)>2 and a[2]=='crop':
        x0,z0,x1,z1=map(float,a[3:7]);out=a[7];res=float(a[8]) if len(a)>8 else 0.5;src=a[9] if len(a)>9 else 'ign'
        im=fetch(D,x0,z0,x1,z1,res,src);o=draw(D,im,x0,z0,res,1.0)
        st=100
        for x in range(int(math.ceil(x0/st))*st,int(x1),st):
            X=int((x-x0)/res);cv2.line(o,(X,0),(X,o.shape[0]),(255,255,255),1);cv2.putText(o,str(x),(X+2,12),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,255,255),1)
        for z in range(int(math.ceil(z0/st))*st,int(z1),st):
            Y=int((z-z0)/res);cv2.line(o,(0,Y),(o.shape[1],Y),(255,255,255),1);cv2.putText(o,str(z),(2,Y-2),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,255,255),1)
        cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,88]);print(o.shape)
    else:
        src=a[2] if len(a)>2 else 'ign';x0,z0,x1,z1=bbox(D);res=1.0
        im=fetch(D,x0,z0,x1,z1,res,src);cv2.imwrite(OUT+cid+'-raw.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,90])
        o=draw(D,im,x0,z0,res);cv2.imwrite(OUT+cid+'.jpg',o,[cv2.IMWRITE_JPEG_QUALITY,88]);json.dump([x0,z0,x1,z1,res],open(OUT+cid+'.json','w'));print(cid,o.shape,[round(v) for v in (x0,z0,x1,z1)])
