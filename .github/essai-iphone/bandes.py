# pour chaque toucher, les images du film où l'écran change, côte à côte
import sys,re,os,glob,subprocess,shutil
from PIL import Image,ImageDraw,ImageChops,ImageStat
import imageio_ffmpeg
film,journal,debut,sortie=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4]
T=[(int(m[1])-debut,m[2]) for m in re.finditer(r'ESSAI (\d+) TOUCHE (.*)',open(journal).read())]
d='/tmp/im'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',film,'-vf','fps=20,scale=300:-2','-q:v','4',d+'/%06d.jpg'],check=True)
L=sorted(glob.glob(d+'/*.jpg')); print(len(L),'images,',len(T),'touchers')
N=15; bandes=[]
for k,(t,nom) in enumerate(T):
    a=max(0,int(t/50)-2); b=min(len(L),int(((T[k+1][0] if k+1<len(T) else t+4000))/50)-2); G=[]; prec=None
    for i in range(a,min(b,a+110)):
        im=Image.open(L[i]).convert('RGB'); p=im.convert('L').resize((75,162))
        if prec is None or ImageStat.Stat(ImageChops.difference(p,prec)).mean[0]>.35: G.append((i,im)); prec=p
    if len(G)>N: G=[G[round(j*(len(G)-1)/(N-1))] for j in range(N)]
    bande=Image.new('RGB',(N*122,276),'white'); q=ImageDraw.Draw(bande); q.text((2,1),f'{k+1} {nom}'.encode('latin-1','replace').decode('latin-1'),fill='red')
    for j,(i,im) in enumerate(G): bande.paste(im.resize((120,260)),(j*122,14)); q.text((j*122+60,1),str(i*50-t),fill='blue')
    bandes.append(bande)
for k in range(0,len(bandes),7):
    B=bandes[k:k+7]; im=Image.new('RGB',(N*122,276*len(B)))
    for j,x in enumerate(B): im.paste(x,(0,276*j))
    im.save(f'{sortie}-{k//7+1}.jpg',quality=62)
