import {type C,type Point,TAU,ease,mix,pulse,tint,windowed} from '../overture/paint.ts'
import {pen,halo,sparkle,dissolve} from './light.ts'
import {strand,shine} from './traces.ts'
import {pivot,joint} from './salute.ts'
import {sat,rand} from '../stage/math.ts'

// The two shafts refract through the moving shoes. The cyan beams
// converge on real points on the outstretched paws, then turn to gold.
// Much later Skunky releases this same light in the bow of the ship.
export const leave=31.54,receive=32.402
export const reach=(t:number)=>.013*Math.sin(t*3.1)+ease(31.8,33.51,t)*.209
export const shoulders:Point[]=[[267,300],[360,300]]
const fingers:Point[]=[[171,314],[456,314]]
const elbow=[
  [strand(.06,[[208,323,2.3],[229,317],[234,317,2.2]]),
    strand(.107,[[209,314],[217,312],[226,307],[235,307,2],[251,297,3.1]]),
    strand(.122,[[224,302],[236,295,3.2],[252,278]])],
  [strand(.06,[[414,323,2.4],[390,317,2.1]]),
    strand(.107,[[407,313],[391,306,2],[374,296,2.9]]),
    strand(.122,[[400,303],[390,295,3.4],[367,277]])]
]
const coat=[
  strand(.291,[[278,344,2.5],[277,369],[266,382],[262,409],[272,420],[271,435]]),
  strand(.248,[[289,323],[289,370],[278,380],[275,397],[281,408],[279,431,2.8]]),
  strand(.317,[[301,314],[301,370],[294,382],[294,425]]),
  strand(.317,[[313,314],[313,370],[322,381],[322,398],[319,409],[320,433]]),
  strand(.248,[[327,321],[327,364],[339,381],[340,403,3.9],[334,416],[336,460]]),
  strand(.291,[[343,349,2.6],[344,370],[355,388],[358,413],[347,425],[349,457,2.7]])
]
export function palm(i:number,t:number):Point{
  const [x,y]=joint(fingers[i],shoulders[i],(i?-1:1)*reach(t))
  return [x-314,y-576]
}
export function beam(i:number,t:number,shoe:Point,u:number):Point{
  const [x,y]=palm(i,t)
  const k=sat(u)
  return [mix(shoe[0],x,k)+(i?1:-1)*k*(1-k)*125,mix(shoe[1],y,k)]
}

export function refraction(c:C,t:number,x:number,y:number){
  if(t<leave||t>33.883)return
  c.save()
  c.globalCompositeOperation='screen'
  const at=(t-leave)/(receive-leave),tip=at*(.73+.27*at)
  for(const i of [0,1]){
    const side=i?1:-1
    const [px,py]=palm(i,t)
    const shoe:Point=[side*x,y]
    const meet=pulse(t,receive,.213)
    dissolve(c,.71*windowed(t,leave,leave+.274,receive,receive+.63),()=>{
      halo(c,...shoe,59,58,'cyan')
      sparkle(c,...shoe,19,t*.654)
      const bottom=mix(y,py,sat(tip))+.5
      const shade=tint(c,0,y,0,bottom+1,'#9bffff86','#5ccfff33','#c1f7ff21','#ffe2a250','#ffcd4500')
      pen(c,[[shoe[0]-9,y],[shoe[0]+9,y],[px+108,py+99],[px-88,py+99]],shade)
      for(let j=0;j<11;j++){
        const x0=px+83*(rand(j*21)-.5)
        pen(c,[shoe,[x0+7,py+63],[x0-5,py+63]],shade)
      }
    })
    for(let a=0;a<40;a++){
      const u=tip-a*.0121
      if(u<0||u>1)continue
      const [gx,gy]=beam(i,t,shoe,u)
      const size=(1-a/40)**2
      const spark=a===0
      dissolve(c,(.34+.66*size)*ease(0,.16,tip),()=>{
        halo(c,gx,gy,5+29*size,5+29*size,u<.52?'cyan':'gold')
        if(spark)sparkle(c,gx,gy,18,t)
      })
    }
    dissolve(c,.7*meet+.57*ease(receive,33.37,t),()=>{
      halo(c,px,py,108,153)
      halo(c,px,-249,271,19)
    })
  }
  c.restore()
}

// These paths are registered on the 627px original before the shoulder
// transforms. Every hole stays on its embroidered ring during the turn.
export function lightCoat(c:C,t:number){
  if(t<receive-.22)return
  c.save()
  c.globalCompositeOperation='screen'
  c.lineJoin=c.lineCap='round'
  const dt=t-receive
  for(const i of [0,1]){
    c.save()
    pivot(c,shoulders[i],(i?-1:1)*reach(t))
    const strength=pulse(dt,0,.138)
    dissolve(c,.81*strength+.44*ease(-.11,0,dt),()=>{
      const p=fingers[i]
      halo(c,...p,57,48);halo(c,...p,113,8)
      sparkle(c,...p,17*strength,t*.38)
      halo(c,p[0]+(i?-38:38),p[1],80,39)
    })
    for(const trace of elbow[i])shine(c,t,trace,(dt-trace.delay)*301)
    c.restore()
  }
  for(const trace of coat)shine(c,t,trace,(dt-trace.delay)*363)
  c.restore()
}

// Reflections race from the far side of the balcony toward the camera.
export function inlay(c:C,t:number){
  if(t<leave)return
  const n=ease(leave,receive+.223,t)
  c.save()
  c.globalCompositeOperation='screen'
  for(let j=0;j<36;j++){
    const a=j*TAU/36,u=Math.abs(j-18)/18
    const x=589*Math.sin(a),y=72*Math.cos(a)
    const head=pulse(u,n,.119)
    const brightness=ease(u-.06,u+.03,n)*ease(leave,leave+.28,t)
    dissolve(c,brightness,()=>{
      halo(c,x,y,33+48*head,12+36*head)
      sparkle(c,x,y,7+14*head)
    })
  }
  c.restore()
}
