import {type C, mix, tint, ease} from '../overture/paint.ts'

export type Frame={w:number,h:number,width:number,left:number,top:number}
export function shot(w:number,h:number,x:number,y:number,width:number,u:number,v:number):Frame{
  return {w,h,width,left:x-width*u,top:y-width*h/w*v}
}
export function lens(c:C,f:Frame){
  c.scale(f.w/f.width,f.w/f.width)
  c.translate(-f.left,-f.top)
}
// Overscan in the March rooms goes past the front edge of the desk.
// Keep the screen and window registered to the original animation.
// The painting goes on to the edge of the picture. Only where the frame reaches
// past it is there more wall to add, and only above it does the room end in the dark.
export function roomPlate(c:C,im:HTMLImageElement,f:Frame,inset:number,ceiling=1){
  const {left,top,width,w,h}=f
  const bottom=top+width*h/w,right=left+width
  const l=Math.min(-1,left-1),r=Math.max(1001,right+1)
  const low=1000-inset
  c.fillStyle='#071724';c.fillRect(l,top-1,r-l,bottom-top+2)
  c.drawImage(im,0,-inset,1000,1000)
  if(left<78){
    c.fillStyle=tint(c,0,0,78,0,'#071724','#07172400')
    c.fillRect(0,-inset,78,1000)
  }
  if(right>1000){
    c.save();c.beginPath();c.rect(1000,-inset,r-1000,1000);c.clip()
    c.translate(2000,0);c.scale(-1,1);c.drawImage(im,0,-inset,1000,1000);c.restore()
  }
  if(top<16&&ceiling>0){
    c.save();c.globalAlpha*=ceiling
    c.fillStyle=tint(c,0,-inset+1,0,16,'#071724','#07172495','#07172400')
    c.fillRect(l,-inset-1,r-l,inset+17)
    c.restore()
  }
  if(bottom>590){
    c.fillStyle=tint(c,0,590,0,low-2,'#07172400','#07172445','#071724')
    c.fillRect(l,590,r-l,bottom-589)
  }
}
// Widescreen backdrops from the other chapters. A moving frame may cross the lower
// edge, so the shade there comes over the first five units.
export function plate(c:C,im:HTMLImageElement,f:Frame,ceiling=36,floor=532){
  const {left,top,width,w,h}=f
  const bottom=top+width*h/w,right=left+width
  const l=Math.min(-1,left-1),r=Math.max(1001,right+1)
  const sy=im.height/562.5,sx=im.width/1000
  const band=(a:number,b:number,y:number,z:number)=>{
    if(l< -1)c.drawImage(im,0,a*sy,sx*33,(b-a)*sy,l,y,34-l,z-y)
    if(r>1001)c.drawImage(im,sx*984,a*sy,sx*16,(b-a)*sy,983,y,r-983,z-y)
    c.drawImage(im,0,a*sy,im.width,(b-a)*sy,0,y,1000,z-y)
  }
  if(top<0){
    band(0,ceiling,top-1,ceiling)
    c.fillStyle=tint(c,0,Math.min(top*.47,-65),0,ceiling,'#081725','#081725b5','#08172500')
    c.fillRect(l,top-1,r-l,ceiling-top+1)
  }
  band(top<0?ceiling-1:0,bottom>562.5?floor+1:562.5,top<0?ceiling-1:0,bottom>562.5?floor+1:562.5)
  if(bottom>562.5){
    band(floor,562.5,floor,bottom+1)
    c.save();c.globalAlpha*=Math.min(1,(bottom-562.5)/5)
    c.fillStyle=tint(c,0,floor,0,bottom,'#180e1400','#180e1430','#160e17ce')
    c.fillRect(l,floor,r-l,bottom+1-floor)
    c.restore()
  }
}
// A continuous dolly. Interpolate the projected point of interest and
// log magnification together so the target never moves away during a push.
export function dolly(a:Frame,b:Frame,x:number,y:number,k:number){
  const u=mix((x-a.left)/a.width,(x-b.left)/b.width,k)
  const v=mix((y-a.top)/a.width,(y-b.top)/b.width,k)*a.w/a.h
  return shot(a.w,a.h,x,y,a.width*(b.width/a.width)**k,u,v)
}
export const tallY=(aspect:number)=>.585+.058*ease(.48,.81,aspect)

// Leave all four sail tips inside the glass from a tall phone through
// an ultrawide monitor. Pan up as the top and bottom crop closes in.
export function closeup(w:number,h:number){
  const a=w/h
  const width=Math.min(112,a*73,Math.max(29,a*64))
  const x=501+27.6*(1-ease(.56,1.78,a))
  return shot(w,h,x,270-4.9*ease(1.79,2.4,a),width,.5,.5)
}
