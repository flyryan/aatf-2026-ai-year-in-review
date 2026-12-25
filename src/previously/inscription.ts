import {type C,type Point,ease,mix,sheet} from '../overture/paint.ts'
import {leftGrasp} from '../overture/hands.ts'
import type {Inscription} from '../overture/paper.ts'
import at from './times.json' with {type:'json'}
import {emptied} from '../overture/kept.ts'

// Registration on the actual 127px letterpress line. Each pen path is a
// centerline within a glyph. The tip, reveal mask and scratch share a clock.
const strokes:Point[][][]=[
  [[[42,-83],[32,-83],[26,-80],[22,-72],[22,-11]],[[10,-58],[39,-58]]],
  [[[64,-55],[74,-59],[90,-59],[101,-55],[107,-48],[107,-34],[107,-10]],[[104,-33],[91,-35],[75,-34],[66,-28],[65,-19],[71,-12],[81,-9],[94,-12],[105,-20]]],
  [[[177,-54],[166,-59],[150,-60],[141,-56],[138,-48],[143,-41],[154,-37],[168,-33],[175,-28],[176,-21],[172,-14],[163,-10],[149,-9],[136,-15]]],
  [[[212,-75],[212,-33],[212,-24],[215,-13],[226,-10],[232,-11]],[[198,-58],[231,-58]]],
  [[[261,-33],[304,-33],[301,-48],[292,-57],[278,-60],[266,-57],[257,-46],[255,-33],[259,-20],[269,-13],[280,-9],[296,-12],[304,-16]]],
  [[[337,-12],[337,-59],[337,-30],[344,-47],[357,-56],[365,-58]]],
  [[[383,-13],[383,-12]]],
  [[[410,-79],[410,-65],[406,-56],[400,-49]],[[442,-79],[442,-65],[438,-55],[432,-49]]]
]
const bounds=[0,51,123,189,243,321,368,397,465]
const start=(i:number)=>strokes[i][0][0]
const finish=(i:number)=>strokes[i].at(-1)!.at(-1)!
const lerp=(a:Point,b:Point,s:number):Point=>[mix(a[0],b[0],s),mix(a[1],b[1],s)]
function walk(c:C,path:Point[],u:number){
  const lengths=path.map(([x,y],i)=>i?Math.hypot(x-path[i-1][0],y-path[i-1][1]):0)
  const total=lengths.reduce((a,b)=>a+b,0)
  let remaining=total*u,tip=path[0]
  c.beginPath();c.moveTo(...tip)
  for(let i=1;i<path.length;i++){
    const d=lengths[i]
    tip=lerp(path[i-1],path[i],Math.min(1,remaining/d));c.lineTo(...tip)
    if(remaining<=d)break
    remaining-=d
  }
  if(u>0)c.stroke()
  return tip
}
function nib(c:C,t:number):{tip:Point,lift:number}{
  let tip=start(0),lift=0
  for(let i=0;i<strokes.length;i++){
    const [begin,end]=at.letters[i]
    if(t<begin){
      if(!i)return {tip,lift:0}
      const s=ease(at.letters[i-1][1],begin,t)
      return {tip:lerp(finish(i-1),start(i),s),lift:.25*Math.sin(Math.PI*s)}
    }
    if(t>=end){
      c.fillRect(bounds[i],-99,bounds[i+1]-bounds[i],106)
      tip=finish(i)
      continue
    }
    c.save()
    c.beginPath();c.rect(bounds[i],-99,bounds[i+1]-bounds[i],106);c.clip()
    c.lineCap=c.lineJoin='round'
    c.lineWidth=34
    const u=(t-begin)/(end-begin)
    const [a,b]=strokes[i]
    if(!b)tip=walk(c,a,ease(0,.99,u))
    else {
      tip=walk(c,a,ease(0,.525,u))
      if(u>.525&&u<.625){
        const s=ease(.525,.625,u)
        tip=lerp(tip,b[0],s)
        lift=.15*Math.sin(Math.PI*s)
      }else if(u>=.625)tip=walk(c,b,ease(.625,.985,u))
    }
    c.restore()
    return {tip,lift}
  }
  return {tip,lift}
}

export class Writing {
  private mask=sheet(960,234)
  constructor(){emptied(me=>{me.mask=sheet(960,234)},this)}
  frame(t:number,low:boolean,desk:number):Inscription{
    // His right paw holds the far edge while the left one writes. They change
    // over before he reads the line back, which is where the opening begins.
    const hold=low?0:ease(at.overhead-.29,at.write-.15,t)*(1-ease(at.lead-1.02,at.lead-.52,t))
    const steady=low?1:ease(at.lead-.52,at.lead-.02,t)
    const follow=low?+(t>=at.lead-.45):ease(at.lead-.63,at.lead,t)
    const mask=this.mask
    let pen:Point=[0,0],height=0
    return {desk,hold,steady,follow,
      draw(c,W,H,plate){
        if(t>=at.ink||(low&&t>at.write+1.02)){
          c.drawImage(plate,0,0,W,H)
          const scale=(W<550?93:127)/127
          pen=[(W<550?38:81)+finish(7)[0]*scale,(W<550?406:350)+finish(7)[1]*scale]
          return
        }
        if(low||t<at.write-.83)return
        const s=(W<550?93:127)/127
        const x=W<550?38:81,y=W<550?406:350
        mask.save();mask.clearRect(0,0,960,234)
        mask.scale(2,2);mask.translate(5,105)
        const {tip,lift}=nib(mask,t-at.write)
        mask.globalCompositeOperation='source-in'
        mask.drawImage(plate,-x/s,-y/s,W/s,H/s)
        mask.restore()
        c.drawImage(mask.canvas,x-5*s,y-105*s,480*s,117*s)
        pen=[x+s*tip[0],y+s*tip[1]];height=lift
      },
      pencil(c,W,H){
        if(low||t<at.write-.83||t>at.lead-.49)return
        const arrive=1-ease(at.write-.83,at.write,t),leave=ease(at.ink,at.lead-.49,t)
        const up=arrive+leave
        const elbow=.17*ease(2.07,2.61,c.canvas.width/c.canvas.height)
        // Bring the forearm up from below, so the fist rides under the line.
        const tilt=-.02+.4*elbow-.093*(pen[0]/W-.4)+.045*Math.sin(t*4.1)+.2*arrive+.15*leave
        const lift=height+.73*up
        const x=pen[0]-W*.42*arrive-W*.36*leave
        const y=pen[1]-height*36+arrive*H*.92+leave*H*.95-31*Math.sin(up*Math.PI)
        leftGrasp(c,[x,y],tilt,W<550?.258:.358,lift,(1-lift)*.72,true)
      }
    }
  }
}
