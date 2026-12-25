"""The camera and what stands on the desk, as numbers for the film: python export.py OUT.json [step]"""
import json,sys,math
import numpy as np
import room as R,path,poses,moves
SHAPES={'16:9':(1920,1080),'4:3':(1440,1080),'9:16':(1080,1920),'9:19.5':(1080,2340),'2.16:1':(2160,1000)}
r=lambda v,n=4:[round(float(x),n) for x in v]
def seen(names):
    v=np.concatenate([np.asarray(q[0]) for n,q in R.things().items() if n.startswith(names)]);return {'from':r(v.min(0)),'to':r(v.max(0))}
def main(out,step=.1):
    D={'note':'camera: seconds; place X, Y, Z in metres; heading from the back wall normal to the right, pitch down, degrees, it never rolls; focal length and middle of the lens (x right, y down) in pixels of a picture of this size; how far on the way between room and pad: size, swing (0 to 1); the four corners of the pad in the picture, as parts of width and height, from the upper left, clockwise. A point p is seen at x+f*(right.d)/(ahead.d), y+f*(down.d)/(ahead.d), d=p-place. While size and swing are 0, k, x, y in cut say the same as a cut of the painting: pixels for a unit, unit in the middle. arms: shoulder, elbow, paw in page units and centimetres above the desk.','high':path.HIGH,'cameras':{},'arms':{}}
    for n,(w,h) in SHAPES.items():
        L=[]
        for t in np.arange(0,poses.CUES['end']+1e-6,step):
            t=round(float(t),3);c=path.camera(t,w,h);e=dict(t=t,at=c['at'],place=r(c['pos']),heading=round(c['heading'],3),pitch=round(c['pitch'],3),f=round(c['f'],2),middle=r((c['ox'],c['oy']),2),way=r((c['size'],c['swing'])),pad=[r(q) for q in path.corners(t,w,h)/[w,h]] if c['at']!='close' else None)
            if 'cut' in c:e['cut']=r(c['cut'])
            L.append(e)
        D['cameras'][n]={'size':[w,h],'pictures':L}
    for s in('wide','tall'):
        o,ex,ey=R.page(s);m=ex@ex;inv=lambda p:[round(float((p-o)@ex/m),1),round(float((p-o)@ey/m),1),round(float(p[2]*100),1)]
        D['arms'][s]=[dict(t=t,**{k:dict(shoulder=inv(O[f'arm {k} shoulder'][1][:3,3]),elbow=inv(O[f'arm {k} elbow'][1][:3,3]),paw=inv(O['paw '+k][1][:3,3])) for k in('left','right')}) for t in(10.4,11.0,11.6,12.3,12.6,13.0,14.4,16.0,17.6,18.8,19.1) for O in[moves.body(poses.act(t,s))]]
    foot=R.on(*R.room['lamp']['foot'])
    D['solids']=dict(monitor=seen(('monitor','glass')),keyboard=seen('keys'),lamp=seen('lamp'),lampFoot=dict(middle=r(foot),radius=round(R.room['lamp']['radius']*R.depth(foot)/R.f,4),high=R.room['lamp']['thick']),corners={n:[r(p) for p in np.asarray(v)] for n,(v,_) in R.things().items() if n in('monitor front','monitor back','monitor base','keys')},pencil=[[r(p) for p in poses.lying(s)] for s in('wide','tall')])
    json.dump(D,open(out,'w'),separators=(',',':'))
if __name__=='__main__':main(sys.argv[1],*map(float,sys.argv[2:]))
