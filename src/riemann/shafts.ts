import {type C,TAU,tint} from '../overture/paint.ts'
import {line} from './light.ts'
import {rand} from '../stage/math.ts'

// The 123 shafts of light around the rose window, each with a fine line along its middle. As the
// window comes close, every one of them covers half the picture. A tablet needed half of its time
// for them, so lightcard.ts draws them at once where it can. The numbers are the same for both.
const flutes=Array.from({length:123},(_,i)=>({a:TAU*(i+rand(97*i))/123,h:rand(661*i),slender:rand(123*i)}))
export const shaftCount=flutes.length
// From the window to where the light ends. A shaft begins a little outside of the middle.
export const hues=['#ffe7af00','#fff6b9b1','#ffbc65ac','#ffb86733','#ffd27500'],start=.016,lining=.87
// Of each shaft: its angle, how far its tip is and half its width there, both as shares of the
// reach, its strength, and the width of its line.
export function rays(t:number,brightness:number){
  return flutes.map(s=>{
    const tip=1+.34*s.h
    return {
      angle:s.a+.186*Math.cos(t*.5+s.h*5),tip,half:(.021+.046*s.slender)*tip,
      strength:brightness*(.31+.26*Math.cos(s.h*18+t*.89))*(s.slender<.51?.26:.43),width:1+2.6*s.h
    }
  })
}
export function shafts(c:C,x:number,y:number,r:number,t:number,brightness:number,tilt:number){
  c.save()
  c.translate(x,y);c.rotate(tilt)
  c.globalCompositeOperation='screen'
  const g=tint(c,0,0,r,0,...hues)
  for(const {angle,tip,half,strength,width} of rays(t,brightness)){
    const length=r*tip,b=half*r
    c.save()
    c.rotate(angle)
    c.globalAlpha=strength
    c.beginPath();c.moveTo(r*start,0);c.lineTo(length,-b);c.lineTo(length,b);c.closePath()
    c.fillStyle=g;c.fill()
    c.globalAlpha*=lining
    line(c,[0,0],[length,0],width,g)
    c.restore()
  }
  c.restore()
}
