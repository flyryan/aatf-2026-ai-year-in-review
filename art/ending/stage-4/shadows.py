"""Maps from the pictures of light.py: python shadows.py RAW OUT [shapes]. Red: how much light the window with its bars
lets through, green: past monitor, lamp and keys, blue: past him. 255 is all of it. Prints how much
of the pad, of the open leaf and of the pressed word is lit."""
import sys,cv2,numpy as np
import room as R
PAGE={'wide':(-760,-90,1570,611),'tall':(-460,-80,950,720)}
def main(raw,out,shapes=('wide','tall')):
    for s in shapes:
        for v in('room','page') if s=='wide' else('page',):
            g=lambda n:cv2.imread(f'{raw}/{s}-{v}-{n}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)
            o=g('open');lit=o>o.max()*.02;m=[np.where(lit,np.clip(g(n)/np.maximum(o,1),0,1),0) for n in('him','things','window')]
            cv2.imwrite(f'{out}/shadow-{v}'+('-tall' if s=='tall' else '')+'.png',cv2.GaussianBlur(cv2.medianBlur((np.stack(m,-1)*255+.5).astype(np.uint8),5),(0,0),1.2))
            if v=='page':
                x,y,_,_=PAGE[s];w,h=R.room['pad'][s]['size'];cut=lambda a,b,c,d:[k[round((b-y)*2):round((d-y)*2),round((a-x)*2):round((c-x)*2)] for k in m]
                for n,q in(('pad',cut(0,0,w,h)),('leaf',cut(-w,0,0,h)),('word',cut(*R.word(s)))):print('LIT',s,n,*(f'{k} {float(i.mean())*100:.0f} %' for k,i in zip(('past him','past the things','through the window'),q)),'together %.0f %%'%(float((q[0]*q[1]*q[2]).mean())*100),'darkest place %.2f'%float((q[0]*q[1]*q[2]).min()))
if __name__=='__main__':main(*sys.argv[1:3],*([sys.argv[3:]] if sys.argv[3:] else []))
