import sys,json,numpy as np,cv2
sys.path.insert(0,'./tools');import fetch_maurice as f
from kit import geo
d=sys.argv[1];W,E,S,N,WP,HP=geo(d);w,h=WP//2,HP//2
a=f.grille(S,W,N,E,w,h);np.save(f'{d}/dem.npy',a);gy,gx=np.gradient(a)
sh=np.clip(175+(gx-gy)*110,60,255).astype(np.uint8);im=cv2.cvtColor(sh,cv2.COLOR_GRAY2BGR)
# mélange avec la photo pour repérer les surfaces
ph=cv2.resize(cv2.imread(f'{d}/all.jpg'),(w,h),interpolation=cv2.INTER_AREA);mix=(ph.astype(np.float32)*(sh[...,None]/175.0)).clip(0,255).astype(np.uint8)
cv2.imwrite(f'{d}/hill.png',im);cv2.imwrite(f'{d}/mix.jpg',mix,[cv2.IMWRITE_JPEG_QUALITY,90])
