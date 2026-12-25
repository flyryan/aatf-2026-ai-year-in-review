import {type C,sheet} from '../overture/paint.ts'
import type {View} from './light.ts'
import {emptied} from '../overture/kept.ts'

// What stands close by crosses the picture so fast in a swing that its edges
// flicker. A lens gathers the light of the whole way instead: this draws a
// layer spread evenly along `length`, centred on where it stands now.
let layers:[C,C]|undefined
export function clearSmear(){
  for(const c of layers??[])c.canvas.width=c.canvas.height=1
  layers=undefined
}
emptied(clearSmear)
// Across the picture a long smear needs few points, so the layer shrinks that way.
const longest=24,margin=longest/2+2
function stock(wide:number,tall:number){
  if(layers&&layers[0].canvas.width===wide&&layers[0].canvas.height===tall)return layers
  clearSmear()
  return layers=[sheet(wide,tall),sheet(wide,tall)]
}
export const stockSmear=({w,h,q}:View)=>stock(Math.ceil(w*q)+2*margin,Math.ceil(h*q))
// Four copies a pass, the second pass four times as wide as the first.
export function spread(length:number){
  const step=length/16
  return [step,4*step].map(d=>[-1.5,-.5,.5,1.5].map(k=>k*d))
}
export function smear(c:C,v:View,length:number,draw:(c:C)=>void){
  if(length<.5){draw(c);return}
  const k=Math.min(v.q,longest/length)
  let [a,b]=stockSmear(v)
  const {width,height}=a.canvas
  // Cut on whole pixels: Safari can drop a picture cut in between.
  const x=Math.min(width,Math.ceil(v.w*k)+2*margin)
  a.setTransform(1,0,0,1,0,0)
  a.clearRect(0,0,width,height)
  a.setTransform(k,0,0,v.q,margin,0)
  a.save();draw(a);a.restore()
  for(const taps of spread(length*k)){
    b.setTransform(1,0,0,1,0,0)
    b.globalAlpha=.25
    for(const [i,shift] of taps.entries()){
      b.globalCompositeOperation=i?'lighter':'copy'
      b.drawImage(a.canvas,0,0,x,height,shift,0,x,height)
    }
    b.globalAlpha=1;b.globalCompositeOperation='source-over'
    ;[a,b]=[b,a]
  }
  c.drawImage(a.canvas,0,0,x,height,-margin/k,0,x/k,height/v.q)
}

// The same for a dive: the finished picture is spread away from the point (x,y)
// it heads for, `length` of the distance far. That point itself stays sharp, and
// so does whatever lies beyond `reach` and only stands behind what comes closer.
export function rush(c:C,x:number,y:number,length:number,reach=Infinity){
  const {width:w,height:h}=c.canvas
  // Half the size is enough where the light is spread over several pixels.
  let [a,b]=stock(Math.ceil(w/2),Math.ceil(h/2))
  if(length*Math.hypot(w,h)<4)return
  const X=x/2,Y=y/2
  a.setTransform(1,0,0,1,0,0)
  a.globalAlpha=1;a.globalCompositeOperation='copy'
  a.drawImage(c.canvas,0,0,w/2,h/2)
  for(const [step,copies] of [[length/32,2],[length/16,4],[length/4,4]]){
    b.globalCompositeOperation='copy'
    for(let i=0;i<copies;i++){
      const k=Math.exp(step*i)
      b.setTransform(k,0,0,k,X-X*k,Y-Y*k)
      b.globalAlpha=1/(i+1)
      b.drawImage(a.canvas,0,0)
      b.globalCompositeOperation='source-over'
    }
    ;[a,b]=[b,a]
  }
  a.setTransform(1,0,0,1,0,0)
  a.globalAlpha=1;a.globalCompositeOperation='destination-in'
  const mask=a.createRadialGradient(X,Y,1.5/length,X,Y,8/length)
  mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000')
  a.fillStyle=mask;a.fillRect(0,0,w,h)
  if(reach<Math.hypot(w,h)){
    const rim=a.createRadialGradient(X,Y,reach/2,X,Y,reach*.65)
    rim.addColorStop(0,'#000');rim.addColorStop(1,'#0000')
    a.fillStyle=rim;a.fillRect(0,0,w,h)
  }
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(a.canvas,0,0,2*a.canvas.width,2*a.canvas.height)
  c.restore()
}
