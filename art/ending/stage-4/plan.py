"""The plan from above with names and rays, from the pictures of guides.py: python plan.py RAW OUT.jpg"""
import sys,cv2,numpy as np
import room as R
X,Y,W,H=.55,-.72,2.5,1.75               # as PLAN in guides.py
def draw(raw,out):
    tiles=[]
    P=R.room['places'];fmt=lambda p:'(%.2f, %.2f)'%tuple(p);B=R.room['burst'];pad=R.room['pad']['wide'];foot=R.on(*R.room['lamp']['foot'])
    for n,title in(('tap','K: at the keyboard (5.2)'),('slide','K to P: the scoot (6.0)'),('page','P: beside the pad (6.8)'),('write','Q: he writes, square in front of the pad (14.4)'),('lamp','P: the lamp (22.4)'),('front','P to W: the scoot back, turning towards us (23.3)'),('window','W: at the window (24.0)')):
        i=cv2.imread(f'{raw}/plan-{n}.png');k=i.shape[1]/W;q=lambda x,y:(int(round((x-X+W/2)*k)),int(round((Y+H/2-y)*k)))
        line=lambda a,b,c,w=2:cv2.line(i,q(*a),q(*b),c,w,cv2.LINE_AA);say=lambda p,t,c=(25,25,25),s=.6:cv2.putText(i,t,q(*p),0,s*1.15,c,1 if s<.6 else 2,cv2.LINE_AA)
        w=R.room['window'];x=R.room['wall']['x']
        cv2.rectangle(i,q(x,w['from']),q(x+.09,w['to']),(235,190,120),-1)
        for c in w['up']:cv2.rectangle(i,q(x+.04,c+.011),q(x+.06,c-.011),(40,40,40),-1)
        say((1.33,-.02),'window',(120,70,10));d=R.sky(R.room['burst']['across'],0)
        o=R.page('wide');mid=o[0]+o[1]*355+o[2]*215
        for off in(-.13,0,.13) if n=='window' else():a=mid[:2]+np.array([-d[1],d[0]])*off;line(a,a+d[:2]*1.45,(60,150,235),1)
        n=='window' and say((.83,-.36),'light of the bursts',(20,90,170));e=R.eye
        S=R.heading(pad['turn']+90)[:2];n=='write' and line(np.array(P['Q'])-S*.1,np.array(P['Q'])+S*.72,(40,150,40),1)
        for a in(-330,1560):v=R.ray(a,0);line(e[:2],e[:2]+v[:2]*2.4,(150,90,150),1)
        cv2.circle(i,q(e[0],min(e[1],9)),7,(150,60,150),-1);say((-.6,-1.5),'camera 1 stands 5 cm below this edge' if e[1]<Y-H/2 else 'camera 1',(60,20,60),.55)
        for m,p in R.room['places'].items():cv2.circle(i,q(*p),int(R.room['stool']['radius']*k),(20,120,20),1,cv2.LINE_AA);say((p[0]-.02,p[1]-.27-(.05 if m=='W' else 0)),m,(20,100,20),.7)
        say((-.66,.1),title,s=.8);say((-.66,-.86),'front edge of the desk y -0.79',s=.55);tiles.append(i)
    key=np.full_like(tiles[0],238);
    for j,t in enumerate(['1 m = %d pixels'%round(tiles[0].shape[1]/W),'red: his left arm, with the pencil   blue: his right arm','green line: his middle and the pad\'s, one line','pad %d x %d cm, middle %s, turned %d degrees'%(round(pad['wide']*100),round(pad['wide']*100*pad['size'][1]/pad['size'][0]),fmt(pad['middle']),pad['turn']),'last year\'s leaf: as large as the pad, on its left','stools: P %s  Q %s  K %s  W %s'%tuple(fmt(P[k]) for k in 'PQKW'),'window: x 1.62, y -0.10 to -1.24','light of the bursts: %d degrees across, %d high'%(B['across'],B['high'])]):cv2.putText(key,t,(40,110+j*85),0,.95,(30,30,30),1,cv2.LINE_AA)
    tiles.append(key);b=np.vstack([np.hstack(tiles[:4]),np.hstack(tiles[4:])]);cv2.imwrite(out,cv2.resize(b,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[1,88])
if __name__=='__main__':draw(*sys.argv[1:])
