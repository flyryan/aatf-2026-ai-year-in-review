"""The page as a landscape, in metres: paper.py FIELD OUT   writes OUT/wide-paper.npy (the paper alone) and OUT/wide-word.npy (the
pressed word, 1 where its deepest lines are), rows down the page, FINE metres apart; and the same for tall.
The paper: matt, uncoated. tooth: fibres, .25 to 1 mm across; cloud: thick and thin places, 2 to 6 mm; wave: it never lies quite flat."""
import sys,json,numpy as np
from scipy.ndimage import map_coordinates
FINE=.08e-3;PAGE={'wide':(710,431,.25),'tall':(410,560,.17)}
TOOTH,CLOUD,WAVE=1.2e-6,3e-6,40e-6        # how high, root mean square
DEEPEST=.45                               # the film's field where its deepest lines are (99.7 % of the pressed places lie below)
def band(shape,low,high,rms,seed):
    """Unruly heights whose hills are between low and high metres wide."""
    n=np.random.default_rng(seed).standard_normal(shape).astype(np.float32);f=np.hypot(np.fft.fftfreq(shape[0],FINE)[:,None],np.fft.rfftfreq(shape[1],FINE)[None]);g=np.exp(-(f*low/1.2)**4)*(1-np.exp(-(f*high/1.2)**4))
    h=np.fft.irfft2(np.fft.rfft2(n)*g,shape);return (h*(rms/h.std())).astype(np.float32)
if __name__=='__main__':
    field,out=sys.argv[1:];J=json.load(open(field+'/field.json'))
    for k,(name,(W,H,wide)) in enumerate(PAGE.items()):
        u=wide/W;nx,ny=int(W*u/FINE)+1,int(H*u/FINE)+1;paper=band((ny,nx),.25e-3,1e-3,TOOTH,7+k)+band((ny,nx),2e-3,6e-3,CLOUD,17+k)+band((ny,nx),45e-3,110e-3,WAVE,27+k)
        j=J[name];v=np.fromfile(f'{field}/word-{name}.f32',np.float32).reshape(j['h'],j['w']);x=np.linspace(0,W,nx);y=np.linspace(0,H,ny);b=j['box'];q=j['texels']
        word=map_coordinates(v,np.meshgrid((y-b['y'])*q-.5,(x-b['x'])*q-.5,indexing='ij'),order=3,mode='constant').astype(np.float32)/DEEPEST
        np.save(f'{out}/{name}-paper.npy',paper);np.save(f'{out}/{name}-word.npy',word);print(name,word.shape,'word most %.2f'%word.max(),'paper slope rms %.4f'%np.hypot(*np.gradient(paper,FINE)).std())
