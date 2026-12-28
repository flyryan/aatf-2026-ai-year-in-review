import {source} from '../overture/plates.ts'
import {type C,type Point,oval,tint} from '../overture/paint.ts'
import {type Frame,shot} from '../march/camera.ts'
export {passingPier} from '../may/pan.ts'
import {rand,mod} from '../stage/math.ts'

export const wide=(w:number,h:number,x:number,y:number,span=975,phone=612,dx=.692,dy=.512)=>{
  const a=w/h
  return a<1.12?shot(w,h,x,y,Math.max(phone,a*span*.884),.5,.623):
    shot(w,h,x,y,Math.max(span*.905,a*span*.566),dx,dy)
}
export const bottom=(f:Frame)=>f.top+f.width*f.h/f.w
export const at=(f:Frame,x:number,y:number):Point=>[(x-f.left)*f.w/f.width,(y-f.top)*f.w/f.width]

// Keep a background's horizon level across aspect ratios. On tall screens,
// extend from the darkest margin only, not the front of a desk or a prop.
export function surround(c:C,im:HTMLImageElement,f:Frame,x:number,y:number,width:number,height:number,sky='#081926',base='#15121c'){
  const r=f.left+f.width,b=bottom(f)
  c.fillStyle=sky;c.fillRect(f.left-1,f.top-1,f.width+2,b-f.top+2)
  if(f.top<y){
    c.drawImage(source(im),0,0,im.width,8,x,y-34,width,35)
  }
  c.drawImage(source(im),x,y,width,height)
  if(f.top<y+45){
    c.fillStyle=tint(c,0,y-24,0,y+45,sky,sky+'00');c.fillRect(x,y-35,width,80)
  }
  const z=height+y
  if(b>z-2){
    c.fillStyle=base;c.fillRect(f.left-2,z-1,f.width+4,Math.max(1,b-z+4))
  }
  // Its shade is there before a moving frame reaches the lower edge.
  if(b>z-8){
    c.save();c.globalAlpha*=Math.min(1,(b-z+8)/6)
    c.fillStyle=tint(c,0,z-68,0,z,base+'00',base+'51',base)
    c.fillRect(x,z-68,width,70)
    c.restore()
  }
  for(const [left,right,s] of [[f.left-1,x+84,1],[x+width-84,r+1,-1]]){
    if(right<=left)continue
    const edge=s>0?x:x+width
    c.fillStyle=tint(c,edge,0,edge+84*s,0,sky,sky+'00')
    c.fillRect(left,f.top-1,right-left,b-f.top+2)
  }
}

export function dust(c:C,f:Frame,t:number,n=60){
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<=n;i++){
    const p=rand(i*73),z=.46+rand(i*6.37)
    const x=mod(rand(88*i)*1077+t*8*z,1077)
    const y=mod(p*700-t*4*z,700)-75
    if(x<f.left||x>f.left+f.width||y<f.top||y>bottom(f))continue
    c.globalAlpha=(.16+.12*Math.sin(t*1.92+i))*(1-Math.abs(y-285)/374)
    oval(c,x,y,1.07*z,z,'#ffe29d')
  }
  c.restore()
}
