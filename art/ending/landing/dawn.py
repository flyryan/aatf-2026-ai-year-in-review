"""The last picture: one drawing, twice lit. The sunny one is kept whole. How
the blue hour differs from it is soft, so a small map of ratios is enough.
   python art/ending/landing/dawn.py     (needs numpy, opencv)"""
import cv2,numpy as np
L='working/ending/build/landing/masters/';P='public/ending/landing/'
for name,shade,sun,(w,h) in [('wide','dawn-wide-shade-1','dawn-wide-sun-2',(2880,1620)),('tall','dawn-tall-shade-1','dawn-tall-sun-2',(1560,2080)),('phone','dawn-phone-shade-1','dawn-phone-sun-2',(1530,2720))]:
    a,b=[cv2.resize(cv2.imread(L+n+'.png')[...,:3],(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255 for n in(shade,sun)]
    if name=='phone':
        # Upright the wall goes on above the painting: 262.5 units more of it.
        more=round(262.5*w/1000);a,b=[cv2.copyMakeBorder(i,more,0,0,0,cv2.BORDER_REFLECT_101) for i in(a,b)];h+=more
    # Same drawing, but a hair's breadth of difference: compare soft copies.
    s=3.2*max(w,h)/2880
    k=(cv2.GaussianBlur(a,(0,0),s)+.02)/(cv2.GaussianBlur(b,(0,0),s)+.02)
    m=max(w,h)/960;size=(round(w/m),round(h/m))
    small=cv2.resize(k,size,interpolation=cv2.INTER_AREA)
    print(name,'ratio',small.min(),np.percentile(small,99.9))
    cv2.imwrite(P+'dawn-'+name+'.webp',(b*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
    cv2.imwrite(P+'dawn-'+name+'-blue.webp',(small/2*255).clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
    back=cv2.resize(cv2.imread(P+'dawn-'+name+'-blue.webp').astype(np.float32)/255*2,(w,h),interpolation=cv2.INTER_LINEAR)
    made=((b+.02)*back-.02).clip(0,1)
    print(' error',np.abs(made-a).mean()*255)
