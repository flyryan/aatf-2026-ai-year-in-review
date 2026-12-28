import {type C,type Point,tint,spot,paint,ease,mix,pulse,sheet} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {shot,lens,type Frame} from '../march/camera.ts'
import {bottom,at} from '../june/camera.ts'
export {shot,lens,bottom,at,type Frame}
export const sky='#081929'
export const amber='#ffd17a'
export const mint='#85f5e8'
const edge=3000/7

export function stage(w:number,h:number,x:number,y:number,span:number,phone:number,ux=.69,uy=.512,py=.637){
  const aspect=w/h
  if(aspect<1.12)return shot(w,h,x,y,Math.max(phone,span*aspect*.8),.5,py)
  return shot(w,h,x,y,Math.max(.896*span,span*aspect*9/16),ux,uy)
}

// Mask at the painting's native resolution. Reapplying a circular clip
// after scaling gave the same frame different pixels on a return seek.
export type Rect=[number,number,number,number]
export function cutout(plate:HTMLImageElement,mask:Path2D,placement:Rect,bounds:Rect=placement){
  const [left,top,w,h]=placement,[x,y,width,height]=bounds
  const sx=plate.naturalWidth/w,sy=plate.naturalHeight/h
  const px=Math.floor((x-left)*sx)-1,py=Math.floor((y-top)*sy)-1
  const pw=Math.ceil((x+width-left)*sx)-px+1,ph=Math.ceil((y+height-top)*sy)-py+1
  const part=sheet(pw,ph)
  part.setTransform(sx,0,0,sy,-left*sx-px,-top*sy-py)
  part.clip(mask,'evenodd')
  part.resetTransform()
  part.drawImage(source(plate),-px,-py)
  return (c:C)=>c.drawImage(part.canvas,left+px/sx,top+py/sy,pw/sx,ph/sy)
}

// The paintings are 21:9 panoramas. Frame each lens inside the artwork.
// Fade to the colour of the room beyond its borders on tall phones.
// Never stretch a sill, bridge pier or reflection to fill the canvas.
export function lowerEdge(c:C,f:Frame,below:string){
  const hi=bottom(f)
  if(hi<=edge-68)return
  c.fillStyle=tint(c,0,edge-68,0,edge,below+'00',below+'40',below)
  c.fillRect(-1,edge-68,1002,69)
  if(hi>edge){c.fillStyle=below;c.fillRect(f.left-1,edge-1,f.width+2,hi-edge+2)}
}
// Where a second painting continues the first one upward, the walls and windows go on
// into the shade. Its last rows are feathered and lie over the first ones below.
// On a tall phone the headline stands up there, so the shade begins lower.
function vault(c:C,im:HTMLImageElement,f:Frame,shade:string){
  if(f.top>=14)return
  const height=1000*im.naturalHeight/im.naturalWidth,overlap=1000*36/im.naturalWidth
  c.drawImage(source(im),0,overlap-height,1000,height)
  const phone=f.w/f.h<1.12
  const [from,to,depth]=phone?[44,-28,'dc']:[6,-190,'c8']
  const top=overlap-height+4
  const fade=c.createLinearGradient(0,from,0,top)
  fade.addColorStop(0,shade+'00')
  fade.addColorStop((from-to)/(from-top),shade+depth)
  fade.addColorStop(1,shade)
  c.fillStyle=fade;c.fillRect(f.left-1,f.top-1,f.width+2,from-f.top+1)
}
export function panorama(c:C,im:HTMLImageElement,f:Frame,above=sky,below:string|null='#0a1522',crown?:HTMLImageElement){
  const lo=f.top,hi=bottom(f),l=f.left,r=l+f.width
  c.fillStyle=above;c.fillRect(l-1,lo-1,r-l+2,hi-lo+2)
  c.drawImage(source(im),0,0,1000,edge)
  // Start each feather at its transparent end so a moving camera never
  // switches the treatment of pixels that are already on screen.
  if(crown)vault(c,crown,f,above)
  else if(lo<52){
    c.fillStyle=tint(c,0,0,0,52,above,above+'65',above+'00');c.fillRect(-1,-1,1002,54)
  }
  if(below!==null)lowerEdge(c,f,below)
  if(l<89){
    c.fillStyle=tint(c,0,0,89,0,above,above+'00')
    c.fillRect(l-1,lo-1,91-l,hi-lo+2)
  }
  if(r>901){
    c.fillStyle=tint(c,901,0,1000,0,above+'00',above)
    c.fillRect(901,lo-1,r-900,hi-lo+2)
  }
}

// A small hand-inked sparkle at an actual point of contact.
export function flare(c:C,x:number,y:number,r:number,color=amber,power=1){
  if(power<.002||r<=0)return
  c.save()
  c.translate(x,y);c.scale(r,r);c.globalAlpha*=power;c.globalCompositeOperation='screen'
  spot(c,0,0,1,1,color,color+'63',color+'16',color+'00')
  spot(c,0,0,2.1,.107,color+'af',color+'00')
  paint(c,'M-.41 0Q-.023 -.018 0 -.63Q.02 -.02 .41 0Q.021 .016 0 .63Q-.021 .019 -.41 0','#fffae2')
  c.restore()
}

export const xy=(p:Point,q:Point,u:number):Point=>[mix(p[0],q[0],u),mix(p[1],q[1],u)]
export function cubic(p:Point,q:Point,r:Point,s:Point,u:number):Point{
  const v=1-u
  return [p[0]*v**3+3*q[0]*v*v*u+3*r[0]*v*u*u+s[0]*u**3,
    p[1]*v**3+3*q[1]*v*v*u+3*r[1]*v*u*u+s[1]*u**3]
}

// The glows, moving point and strokes are all sampled from the same
// curve. A short tail never overtakes its own tip, including on seeks.
export function filament(c:C,point:(u:number)=>Point,from:number,to:number,color:string,weight=1,n=54){
  if(to-from<.0001)return
  c.save()
  const path=new Path2D()
  for(let i=0;i<=n;i++)path.lineTo(...point(mix(from,to,i/n)))
  c.globalCompositeOperation='screen'
  paint(c,path,null,weight*8,color+'19')
  paint(c,path,null,weight*3.1,color+'61')
  paint(c,path,null,weight,color)
  c.restore()
}
export function lamp(c:C,x:number,y:number,t:number,k:number,r=3.5){
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=.47+.48*pulse(Math.sin(t*1.7+k*6.7),.81,.2)
  spot(c,x,y,r*1.3,r,'#fff9d7ee','#ffe78761','#f3872700')
  c.restore()
}

// Feathered circular aperture for the trip through the monitor, the
// terminal glass and the processor. Work in screen pixels on the spare frame.
export function reveal(c:C,layer:C,x:number,y:number,u:number,width=.08){
  if(u<=0)return
  if(u<1){
    const w=c.canvas.width,h=c.canvas.height
    const far=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
    const radius=far*u*(1+width)
    const edge=Math.min(radius*.73,width*far)
    // With a subpixel iris Chrome can skip destination-in entirely and
    // flash the unmasked frame. Keep the outgoing shot until it is visible.
    if(radius+edge<.5)return
    layer.save();layer.globalCompositeOperation='destination-in'
    const g=layer.createRadialGradient(x,y,radius-edge,x,y,radius+edge)
    g.addColorStop(0,'#000');g.addColorStop(.5,'#0009');g.addColorStop(1,'#0000')
    layer.fillStyle=g;layer.fillRect(0,0,w,h);layer.restore()
  }
  c.drawImage(layer.canvas,0,0)
  if(u<1)kindle(c,x,y,u,width)
}
// A small aperture shows only a dark scrap of the next picture. Open it as
// a point of light and let the picture resolve as the light spreads.
function kindle(c:C,x:number,y:number,u:number,width:number){
  const {width:w,height:h}=c.canvas,m=Math.min(w,h)
  const radius=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*u*(1+width)
  const light=1-ease(.04*m,.165*m,radius)
  if(light<=0)return
  const r=1.9*radius+.012*m
  c.save();c.globalCompositeOperation='screen';c.globalAlpha*=light
  spot(c,x,y,r,r,'#fff8e4','#ffeec2f2','#ffdc93a6','#ffbd5a38','#ffab3c00')
  c.restore()
}

export function cross(c:C,layer:C,x:number,y:number,u:number){
  c.save();c.globalAlpha*=ease(0,1,u)
  c.drawImage(layer.canvas,0,0);c.restore()
  flare(c,x,y,.27*Math.min(c.canvas.width,c.canvas.height),amber,.36*Math.sin(u*Math.PI)**2)
}
