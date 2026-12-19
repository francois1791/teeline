"""Atelier de tracé d'après la photo IGN. kit.py fetch <id> W E S N | kit.py view <id> x0 y0 w h scale out [step]"""
import sys,os,json,math,subprocess,xml.etree.ElementTree as ET
import numpy as np,cv2
def geo(d):
    W,E,S,N=json.load(open(f'{d}/geo.json'));lat=(S+N)/2
    WP=int(round((E-W)*111320*math.cos(math.radians(lat))/0.5));HP=int(round((N-S)*110574/0.5));return W,E,S,N,WP,HP
def fetch(d,W,E,S,N,src='ign'):
    os.makedirs(d,exist_ok=True);json.dump([W,E,S,N],open(f'{d}/geo.json','w'));W,E,S,N,WP,HP=geo(d)
    im=np.zeros((HP,WP,3),np.uint8);T=1800
    for y in range(0,HP,T):
        for x in range(0,WP,T):
            w=min(T,WP-x);h=min(T,HP-y)
            w0=W+x/WP*(E-W);e0=W+(x+w)/WP*(E-W);n0=N-y/HP*(N-S);s0=N-(y+h)/HP*(N-S)
            ua=f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox={w0},{s0},{e0},{n0}&bboxSR=4326&imageSR=4326&size={w},{h}&format=jpg&f=image'
            u=f'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:4326&BBOX={s0},{w0},{n0},{e0}&WIDTH={w}&HEIGHT={h}&FORMAT=image/jpeg'
            for k in range(4):
                subprocess.run(['curl','-s','--max-time','90',ua if src=='esri' else u,'-o','/tmp/t.jpg']);t=cv2.imread('/tmp/t.jpg')
                if t is not None and t.shape[:2]==(h,w): break
            im[y:y+h,x:x+w]=t
    cv2.imwrite(f'{d}/all.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,92]);print(WP,HP)
def osm_over(d,osm):
    W,E,S,N,WP,HP=geo(d);r=ET.parse(osm).getroot()
    nd={n.get('id'):((float(n.get('lon'))-W)/(E-W)*WP,(N-float(n.get('lat')))/(N-S)*HP) for n in r.findall('node')}
    O=[]
    for w in r.findall('way'):
        t={x.get('k'):x.get('v') for x in w.findall('tag')}
        if 'golf' in t or t.get('leisure')=='golf_course':
            O.append((t.get('golf','course'),t.get('ref',''),[nd[x.get('ref')] for x in w.findall('nd') if x.get('ref') in nd]))
    json.dump(O,open(f'{d}/osm.json','w'));print(len(O))
def view(d,x0,y0,w,h,sc,out,step=100):
    im=cv2.imread(f'{d}/all.jpg');o=im[y0:y0+h,x0:x0+w].copy()
    lab=cv2.cvtColor(o,cv2.COLOR_BGR2LAB);lab[...,0]=cv2.createCLAHE(2.5,(8,8)).apply(lab[...,0]);o=cv2.cvtColor(lab,cv2.COLOR_LAB2BGR)
    off=np.array([x0,y0])
    if os.path.exists(f'{d}/osm.json'):
        C={'green':(255,0,255),'bunker':(0,255,255),'tee':(255,128,0),'fairway':(120,255,120),'hole':(0,0,255),'course':(255,255,255)}
        for k,ref,p in json.load(open(f'{d}/osm.json')):
            if len(p)<2 or k not in C: continue
            q=(np.array(p)-off).astype(np.int32);cv2.polylines(o,[q],False,C[k],2 if k=='hole' else 1)
            if k=='hole': cv2.putText(o,ref,tuple(int(v) for v in q[0]),cv2.FONT_HERSHEY_SIMPLEX,1.2,(0,0,255),3)
    if os.path.exists(f'{d}/trace.json'):
        T=json.load(open(f'{d}/trace.json'))
        for k,col in (('greens',(255,0,255)),('bunkers',(0,255,255)),('tees',(255,128,0))):
            for p in T.get(k,[]): cv2.polylines(o,[np.array(p,np.int32)-off],True,col,2)
        for n,L in T.get('holes',{}).items():
            q=np.array(L,np.int32)-off;cv2.polylines(o,[q],False,(0,140,255),2);cv2.putText(o,str(n),tuple(int(v) for v in q[0]),cv2.FONT_HERSHEY_SIMPLEX,1.2,(0,140,255),3)
    o=cv2.resize(o,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA if sc<1 else cv2.INTER_CUBIC);H,Wd=o.shape[:2]
    for x in range((x0//step+1)*step,x0+w,step):
        X=int((x-x0)*sc);cv2.line(o,(X,0),(X,H),(255,255,255),1);cv2.putText(o,str(x),(X+2,12),cv2.FONT_HERSHEY_SIMPLEX,.42,(0,255,255),1)
    for y in range((y0//step+1)*step,y0+h,step):
        Y=int((y-y0)*sc);cv2.line(o,(0,Y),(Wd,Y),(255,255,255),1);cv2.putText(o,str(y),(2,Y-2),cv2.FONT_HERSHEY_SIMPLEX,.42,(0,255,255),1)
    cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,86])
if __name__=='__main__':
    a=sys.argv
    if a[1]=='fetch': fetch(a[2],*map(float,a[3:7]),*(a[7:8]))
    elif a[1]=='osm': osm_over(a[2],a[3])
    else: view(a[2],*map(int,a[3:7]),float(a[7]),a[8],int(a[9]) if len(a)>9 else 100)
