# What Blender's light has beside the even light of that lamp on a flat sheet, as bytes: 128 is 1, a step is .8/255.
# blender -b -P small.py -- FOLDER SHAPE
import numpy as np,sys,gzip
d,s=sys.argv[sys.argv.index('--')+1:];a=np.load(f'{d}/light-{s}.npy').astype(np.float32);b=np.clip((a-1)/.8*255+128.5,0,255).astype(np.uint8);print('SMALL',s,b.shape,'clipped',float((a<.6).mean()),float((a>1.4).mean()))
with gzip.open(f'{d}/light-{s}.gz','wb',6) as f:np.save(f,b)
