# Takes single pictures out of the clips that the leaves of glass are cut from. README.md says who made them.
import subprocess,os
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))+'/'
CLIPS,WORK=ROOT+'working/ending/lamp/clips/',ROOT+'working/ending/lamp/'
clips={'push':CLIPS+'lever-wide-close.mp4','hook':CLIPS+'hook-wide.mp4','figure':CLIPS+'press-and-spin.mp4','study':CLIPS+'c1.mp4'}
def frames(name,want):
    d=WORK+'frames/'+name;os.makedirs(d,exist_ok=True);need=sorted({n for n in want if not os.path.exists(d+'/%04d.png'%n)})
    if need:
        sel='+'.join('eq(n\\,%d)'%n for n in need);t=d+'/t';os.makedirs(t,exist_ok=True)
        subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',clips[name],'-vf','select='+sel,'-fps_mode','passthrough',t+'/%04d.png'],check=True)
        for i,n in enumerate(need):os.rename(t+'/%04d.png'%(i+1),d+'/%04d.png'%n)
        os.rmdir(t)
    return lambda n:d+'/%04d.png'%n
