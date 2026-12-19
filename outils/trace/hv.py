import sys,cv2
d,src,x0,y0,w,h,sc,out=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:7]),float(sys.argv[7]),sys.argv[8]
im=cv2.imread(f'{d}/{src}');o=cv2.resize(im[y0//2:(y0+h)//2,x0//2:(x0+w)//2],None,fx=sc*2,fy=sc*2,interpolation=cv2.INTER_CUBIC)
for x in range((x0//200+1)*200,x0+w,200): X=int((x-x0)*sc);cv2.line(o,(X,0),(X,o.shape[0]),(255,255,255),1);cv2.putText(o,str(x),(X+2,12),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,0,255),1)
for y in range((y0//200+1)*200,y0+h,200): Y=int((y-y0)*sc);cv2.line(o,(0,Y),(o.shape[1],Y),(255,255,255),1);cv2.putText(o,str(y),(2,Y-2),cv2.FONT_HERSHEY_SIMPLEX,.45,(0,0,255),1)
cv2.imwrite(out,o,[cv2.IMWRITE_JPEG_QUALITY,88])
