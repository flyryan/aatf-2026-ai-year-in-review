"""The square every key drawing is painted in: 2048 pixels, with the stool always in the same place and he always as large as in the drawing at the lamp.
square(t, O) is the film's camera at t, zoomed and moved so that the figure O lands in that square; so a drawing and the grey figure can be laid over each other."""
import numpy as np,moves,path,press
SCALE,SEAT=.5527,(999.,1505.)            # px of a 1280 wide picture for one of the square's, and the middle of the stool's seat in it
def deep(c,p):return float((np.asarray(p)-c['pos'])@c['R'][2])
def square(t,O):
    """The film's camera at t, zoomed and moved so that size and stool are as in the press drawing."""
    ref=moves.body(moves.move(press.CLICK))['stool seat'][1][:3,3];a=path.camera(press.CLICK,1280,720);K=a['f']/deep(a,ref)/SCALE;s=O['stool seat'][1][:3,3];c=dict(path.camera(t,2048,2048));c['f']=K*deep(c,s);c['ox']=c['oy']=0.;q=path.spot(c,s);c['ox'],c['oy']=SEAT[0]-q[0],SEAT[1]-q[1];return c
