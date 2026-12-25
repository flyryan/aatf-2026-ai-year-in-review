import {type C,type Point,ease,mix,oval,spot,sheet,tint,pulse,within} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {fract,rand,sat} from '../stage/math.ts'
import {type View,halo,line,track} from './light.ts'
import type {Art} from './art.ts'
import {emptied} from '../overture/kept.ts'

// The pub is 680 units across. All distances, including the glass and
// the reflected bridge, use the same dolly and water plane.
export function dolly(t:number,{w,h,portrait}:View){
  const f=Math.max(h*1.04,w*.72)
  const z=track(t,[[0,451,-116],[2,227,-105],[3.8,65,-69],[4.6,18,-37],[5,5,-26],[5.24,0,-17]])
  const lift=ease(.83,4.21,t)
  const x=track(t,[[0,353,-3.2],[1.98,303,-7],[3.52,328.3,8],[4.03,329.6],[5.24,329.6]])
  const y=mix(282.5,234.9,lift)+.56*Math.sin(t*4)*(1-lift)
  const u=w*(portrait?.5:.508+.131*ease(0,2.97,t)-.094*ease(3.5,5.19,t))
  const v=h*((portrait?.525:.442)+.071*lift)
  return {f,z,x,y,u,v}
}
type Camera=ReturnType<typeof dolly>
const surface=323
const plate=(cel:Art[string])=>source(cel as HTMLImageElement)
const pane=[329.6,234.9] as Point
const lead=[339,234] as Point

function panes(c:C,g:Camera,t:number,art:Art,interior:()=>void){
  const f=g.f/g.z
  const x=g.u+(pane[0]-g.x)*f,y=g.v+(pane[1]-g.y)*f
  const kx=.179*f,ky=.221*f
  const glass=ease(3.84,4.48,t)
  const window=()=>{c.translate(x,y);c.scale(kx,ky);c.translate(-lead[0],-lead[1])}
  c.save()
  if(g.z>6.35){
    window()
    c.clip(new Path2D('M125 98L190 60H481L551 97V308L489 331H185L125 306Z'))
    c.drawImage(plate(art.pane),0,0,680,382.5)
    c.globalCompositeOperation='screen'
    c.globalAlpha*=.69;halo(c,338,231,254,148)
  }
  c.restore()
  if(glass>0){
    c.save()
    // Through the centre casement. The wood remains opaque until the
    // camera AND its near corners have passed it.
    if(g.z>6.35){
      c.beginPath()
      c.rect(x-36*kx,y-53*ky,72*kx,134*ky);c.clip()
    }
    c.globalAlpha*=glass
    interior()
    c.restore()
  }
  if(glass>0&&t<5.19){
    c.save()
    window()
    c.beginPath();c.rect(303,181,72,134);c.clip()
    c.globalAlpha*=glass*(1-ease(5.02,5.19,t))
    // Painted on the window plane, so the lead strips pass the lens
    // without scaling the room or prop shadows behind the glass.
    c.fillStyle=tint(c,303,180,378,278,'#ffd28956','#ffefa624','#42789e29')
    c.fillRect(303,178,84,154)
    for(let i=-6;i<=6;i++)for(const s of [-1,1]){
      const a=339+18.64*(i+.5)
      const start:Point=[a-70,234-102.813*s],end:Point=[a+71,234+104.3*s]
      line(c,start,end,1.92,'#261c1a')
      line(c,start,end,1.39,'#483734')
      line(c,[start[0]+.51,start[1]],[end[0]+.51,end[1]],.26,'#977552')
    }
    for(let i=1;i<176;i++){
      const a=303+72*rand(i*3),b=182+132*fract(rand(i*11)+t*.011*rand(i*31)**4)
      const r=.045+.432*rand(i*7)**4
      oval(c,a,b,r,r*1.48,'#1a142852')
      oval(c,a-.24*r,b-.65*r,.51*r,r*.41,'#fffbd1a7')
      oval(c,a,b+.92*r,.49*r,r*.23,'#ffd19891')
    }
    c.restore()
  }
}

function windows(c:C,t:number,reflection=false){
  c.save()
  c.globalCompositeOperation='screen'
  for(const [x,y,r] of [[98,226,5],[245,191,21],[587,201,21],[388,157,9],[330,231,24],[325,152,16],[447,160,12],[547,234,15],[632,238,13],[567,204,8],[441,112,6],[446,230,14]]){
    const a=.36+.097*Math.sin(x+t*5.9)+.038*Math.sin(t*15+.72*y)
    c.globalAlpha=a*(reflection?1.6:1)
    halo(c,x,y,r*1.72,r*1.83)
    if(r===21)halo(c,x,y,8,6,'white')
  }
  c.restore()
}

function facade(c:C,t:number,art:Art,g:Camera,reflection=false){
  c.save()
  const k=g.f/g.z
  c.translate(g.u,g.v)
  c.scale(k,reflection?-k:k)
  c.translate(-g.x,reflection?g.y-2*surface:-g.y)
  c.drawImage(plate(art.quay),0,0,680,382.5)
  windows(c,t,reflection)
  c.restore()
}

function viaduct(c:C,t:number,art:Art,g:Camera,z:number,width:number,reflection=false){
  if(g.z-z<8)return
  const k=g.f/(g.z-z)*width/680
  const x=g.u+(330-g.x)*g.f/(g.z-z)
  const y=g.v+(surface-g.y)*g.f/(g.z-z)
  c.save()
  c.translate(x,y)
  c.scale(k,reflection?-k:k)
  c.translate(-340,-348)
  c.drawImage(plate(art.arch),0,0,680,382.5)
  c.globalCompositeOperation='screen'
  for(const a of [72,607]){
    const r=31+1.42*Math.sin(t*8+a)
    halo(c,a,259,r*1.86,r*1.7)
    halo(c,a,259,11,18,'white')
  }
  c.restore()
}

// Three sheets of rain, each in the camera's reference frame. A drop
// falling close by crosses the lens faster and subtends a longer streak.
function rain(c:C,v:View,t:number,g:Camera,camera:number){
  const {w,h}=v
  const strength=1-ease(3.7,4.4,camera)
  if(!strength)return
  c.save()
  c.globalCompositeOperation='screen'
  for(let j=0;j<3;j++){
    const n=[293,161,45][j],b=[.55,.97,1.38][j]
    c.lineWidth=b*1.51
    c.globalAlpha=strength*[.13,.22,.19][j]
    c.strokeStyle='#dceaf4'
    c.beginPath()
    for(let i=1;i<=n;i++){
      const r=i*7+j*42.8,tau=t*b*(1.54+.59*rand(r*4))+rand(r*9)
      const u=fract(tau)*1.25-.125
      const x=(fract(rand(r*5+Math.floor(tau))+.16-.27*u)*1.3-.15)*w
      const y=u*h,sz=(14+rand(r*6)*22)*b
      const spread=.075*b*(x-g.u)/h
      c.moveTo(x-sz*(-.25+spread),y-sz);c.lineTo(x,y)
    }
    c.stroke()
  }
  c.restore()
}

// The November approach begins in the bell reflection, before time zero
// in the standalone feature. Extend the dolly over that whole distance
// without slowing the weather or changing when we pass the window.
export const approach=2.075
export const through=5.24
export function riverTime(t:number){
  if(t>=through)return t
  const p=sat((t+approach)/(through+approach))
  // Start moving while the reflection is forming. Ease through the
  // first arch slowly enough to see its silhouette around the pub, and
  // take speed off the last few inches as the leaded pane fills the lens.
  return through*p*(1-.68*(1-p)*(1-1.37*p))
}

// Sample the same patch of water for the reflected bridges and anything
// else caught on the surface during the transition into this shot.
export function rippleAt(g:Camera,y:number,h:number,t:number){
  const u=(y-g.v-g.f/g.z*(surface-g.y))/h
  const beta=g.z-(surface-g.y)*g.f/(y-g.v)
  const d=Math.sin(beta*1.14-2*t)+Math.sin(beta*2.03+3*t)*.43+.21*Math.sin(beta*7.4-t*9)
  return {x:(3+53*u)*d,sh:Math.sin(.32*beta-5.31*t)*(1+24*u)}
}

export class River{
  private reflection?:C
  constructor(){emptied(me=>me.dispose(),this)}
  draw(c:C,v:View,t:number,art:Art,room:()=>void,camera=t){
    const {w,h}=v,g=dolly(camera,v)
    if(g.z<1.2){room();return}
    const roll=track(camera,[[0,-.026,-.028],[1.33,.035],[2.89,-.022],[4.1,0]])
    c.save();c.translate(.5*w,.5*h);c.rotate(roll);c.translate(-.5*w,-.5*h)
    if(g.z>6.35){
      facade(c,t,art,g)
      if(camera<3.7)this.water(c,v,g,t,art)
      viaduct(c,t,art,g,190,408)
      viaduct(c,t,art,g,337,273)
    }
    panes(c,g,camera,art,room)
    rain(c,v,t,g,camera)
    c.restore()
  }
  private water(c:C,v:View,g:Camera,t:number,art:Art){
    const {w,h}=v,shore=g.v+g.f/g.z*(surface-g.y)
    if(shore>=h+76)return
    const target=Math.min(1376,Math.ceil(w*v.q)),k=target/w
    const b=this.reflection??=sheet(target+200,Math.ceil(h*k+100))
    if(b.canvas.width!==target+200||b.canvas.height!==Math.ceil(h*k+100)){
      b.canvas.width=target+200;b.canvas.height=Math.ceil(h*k+100)
    }
    b.setTransform(k,0,0,k,100,0)
    b.fillStyle='#1c3547';b.fillRect(-100/k,0,w+200/k,h+100/k)
    facade(b,t,art,g,true)
    viaduct(b,t,art,g,190,408,true);viaduct(b,t,art,g,337,273,true)
    c.save()
    c.beginPath();c.rect(-76,shore-.7,w+152,h+81-shore);c.clip()
    c.fillStyle='#152837';c.fillRect(-76,shore-1,w+152,h-shore+82)
    c.globalAlpha=.78
    const dy=Math.max(1.46,1.5/v.q)
    for(let y=shore-1;y<=h+80;y+=dy){
      const {x,sh}=rippleAt(g,y,h,t)
      within(c,b.canvas,100-56*k+x*k,(y+sh)*k,(w+112)*k,dy*k,-56,y,w+112,dy+.65)
    }
    c.globalAlpha=.68
    c.fillStyle=tint(c,0,shore,0,h+78,'#07152873','#19416661','#102035cc')
    c.fillRect(-76,shore-6,w+152,h-shore+90)
    c.globalCompositeOperation='screen'
    for(let i=1;i<=478;i++){
      const z=rand(i*3)*451
      if(z>g.z-27)continue
      const k=g.f/(g.z-z),x=g.u+(rand(i*23)*620-g.x)*k
      const y=g.v+(surface-g.y)*k
      if(x< -34||x>w+34||y>h+67)continue
      const phase=fract(rand(i*51)+1.84*t)
      c.globalAlpha=.44*(1-phase)
      const r=k*(.08+phase*1.95)
      oval(c,x,y,r,Math.max(.14,r*.145),'transparent',0,.76,'#acd5ef')
    }
    for(let i=1;i<=530;i++){
      const y=mix(shore,h+30,rand(i)),wisp=rand(i*6)
      const jitter=fract(rand(i*5)+t*(.16+.1*wisp))
      const x=w*(wisp+.014*Math.sin(t*4+i))
      c.globalAlpha=(.04+.32*pulse(jitter,.5,.175))*sat((y-shore)/33)
      line(c,[x,y],[x+3+31*rand(i*13),y],.81+rand(i*9),'#f5d798')
    }
    c.restore()
  }
  dispose(){this.reflection=undefined}
}
