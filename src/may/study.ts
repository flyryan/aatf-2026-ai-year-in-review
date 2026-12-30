import {source} from '../overture/plates.ts'
import {type C,tint} from '../overture/paint.ts'
import type {Frame} from '../march/camera.ts'

// The square plate keeps the original lamp and windows in the top 562.5
// units. The painting continues below them all the way to the cupboard.
// A taller viewport uncovers the front edge, at its original angle.
export function studyRoom(c:C,im:HTMLImageElement,cam:Frame){
  const {left,top,width,w,h}=cam,right=left+width,bottom=top+width*h/w
  const l=left-1,r=right+1
  c.save()
  c.fillStyle='#081725'
  c.fillRect(l,top-1,r-l,bottom-top+2)
  c.drawImage(source(im),0,0,1000,1000)
  // Continue the wall and the rear edge in their own planes, outside
  // the original crop only. Keep the lamp and desk fixed in world space.
  for(const near of [true,false]){
    if(near?left>=0:right<=1000)continue
    const x=near?0:1000
    const amount=near?222:150
    const u=im.naturalWidth*amount/1000
    const clip=near?'M-230 375L1 320V1000H-230Z':'M999 292L1160 301V1000H999Z'
    for(const base of [false,true]){
      c.save()
      if(base)c.clip(new Path2D(clip))
      const slope=near?(base?.35:.195):(base?-.332:-.089)
      c.transform(-1,slope,0,1,x*2,-slope*x)
      c.drawImage(source(im),near?0:im.naturalWidth-u,0,u,im.naturalHeight,near?-.5:1000-amount,0,amount+.5,1000)
      c.restore()
    }
    const outer=near?-151:134,inner=near?171:-65
    c.fillStyle=tint(c,x+inner,0,x+outer,0,'#08192900','#07162548','#081726c4','#081725')
    const from=near?l:x+inner
    // The shade reaches into the painting. The camera may cross the edge, so it comes with the distance.
    c.save();c.globalAlpha*=Math.min(1,(near?-left:right-1000)/40)
    c.fillRect(from,top-1,(near?x+inner:r)-from,bottom-top+2)
    c.restore()
  }
  if(top<0){
    // Continue the vertical wall above the picture under the title gradient.
    c.drawImage(source(im),0,0,im.naturalWidth,im.naturalHeight*.014,0,top-1,1000,15-top)
    c.fillStyle=tint(c,0,Math.min(top*.47,-65),0,15,'#081725','#081725b5','#08172500')
    c.fillRect(l,top-1,r-l,16-top)
  }
  if(bottom>562){
    c.fillStyle=tint(c,0,562,0,959,'#180e1400','#180e1444','#160e17')
    c.fillRect(l,562,r-l,bottom-561)
  }
  c.restore()
}
