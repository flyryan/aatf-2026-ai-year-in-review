"""python lit.py RAW OUT NAMES…: from the pictures of lamp.py (light:lamp there, light-lamp here) how much of the lamp's light is left,
255 all of it; NAME-him.png he as a whole, NAME-arm.png his right arm alone. One pixel is one unit of the
painting, the corner lies at (-760,-350)."""
import sys,cv2,numpy as np
raw,out,*names=sys.argv[1:]
for n in names:
    g=lambda k:cv2.imread(f'{raw}/{n}-{k}.png',cv2.IMREAD_UNCHANGED).astype(np.float32);o=g('open');lit=o>o.max()*.004
    for k in('him','arm'):m=np.where(lit,np.clip(g(k)/np.maximum(o,1),0,1),1);cv2.imwrite(f'{out}/{n}-{k}.png',cv2.medianBlur((m*255+.5).astype(np.uint8),3));print(n,k,'darkest %.2f'%m.min(),'shaded %.1f %%'%((m[lit]<.5).mean()*100))
