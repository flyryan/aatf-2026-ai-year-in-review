import {type C,sheet} from '../overture/paint.ts'
import type {View} from './light.ts'

// What stands close by crosses the picture so fast in a swing that its edges
// flicker. A lens gathers the light of the whole way instead: this draws a
// layer spread evenly along `length`, centred on where it stands now.
let layers:[C,C]|undefined
export function clearSmear(){
  for(const c of layers??[])c.canvas.width=c.canvas.height=1
  layers=undefined
}
// Across the picture a long smear needs few points, so the layer shrinks that way.
const longest=24,margin=longest/2+2
export function stockSmear({w,h,q}:View){
  const wide=Math.ceil(w*q)+2*margin,tall=Math.ceil(h*q)
  if(layers&&layers[0].canvas.width===wide&&layers[0].canvas.height===tall)return layers
  clearSmear()
  return layers=[sheet(wide,tall),sheet(wide,tall)]
}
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
