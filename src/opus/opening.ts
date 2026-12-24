import {Euler,Quaternion,type Object3D} from 'three'
import {type C,glow,oval} from '../overture/paint.ts'
import {mix,rand} from '../stage/math.ts'
import type {Pose,Frame} from './room.ts'
import type {View} from './stage.ts'
import {bump,ramp,sat,track} from './clock.ts'
import {view} from './shots.ts'

// The bar before the poem, beats -4 to 0, and what it runs on into. The red
// plane glides in and touches down on beat 0, the first chord. It hops once,
// slides to rest, and Skunky leans in for a look before the sheet unfolds.
// Only the film has this. The town that people can walk round starts on beat 0
// with the plane's old, quicker landing, and so does the hall in the ending.
export const cue={enter:-4,touch:0,hop:.7,rest:1.3,lean:[.3,1.7],us:[1.5,2.9],unfold:3.4,over:6.4} as const

// Where its middle is and how it lies, at a few beats: x, y, z, roll, yaw,
// pitch. High over our left shoulder and leaning over so that its back is in
// the lamplight, then level, nose up a little, and down.
const path=[
  [-4,-26.5,10.8,14.2,.44,.70,-.17],[-2.7,-17.6,8.3,9.6,.30,.60,-.24],[-1.3,-8.8,3.0,7.4,.08,.33,-.15],
  [0,-2.5,0,2.9,-.03,.08,.05],[1.3,0,0,0,0,0,0]
]
function along(b:number){
  const n=path.length,i=Math.min(n-1,Math.max(1,path.findIndex(p=>b<p[0])+(b>=path[n-1][0]?n:0))),p=path[i-1],q=path[i],h=q[0]-p[0],k=sat((b-p[0])/h)
  // It arrives at speed and ends at rest.
  const slope=(j:number,v:number)=>j===n-1?0:j===0?(path[1][v]-path[0][v])/(path[1][0]-path[0][0]):(path[j+1][v]-path[j-1][v])/(path[j+1][0]-path[j-1][0])
  return [1,2,3,4,5,6].map(v=>(1+2*k)*(1-k)**2*p[v]+k*(1-k)**2*h*slope(i-1,v)+k*k*(3-2*k)*q[v]-k*k*(1-k)*h*slope(i,v))
}
export function fly(o:Object3D,b:number,upright=false){
  const [far,y,z,roll,yaw,pitch]=along(b)
  // An upright picture shows less of its way, so there it starts further in.
  const x=far+(upright?7.2*sat(-b/4)**1.5:0)
  const hop=(a:number,c:number,h:number)=>b>a&&b<c?4*h*(b-a)*(c-b)/(c-a)**2:0
  const rock=b>0&&b<cue.over?Math.exp(-b*2.1)*Math.sin(b*8.2)*(1-ramp(3,cue.over,b)):0
  // Its nose is 18 from the middle, and so is its tail: whichever is lower touches.
  const tilt=pitch-.035*rock
  o.position.set(x,.03+Math.max(y,18*Math.abs(Math.sin(tilt)))+hop(0,cue.hop,.42)+hop(cue.hop,1.1,.08),z)
  o.quaternion.copy(new Quaternion().setFromEuler(new Euler(roll+.035*rock,yaw,tilt,'YZX')))
}
// The wings give when it lands.
export const flex=(b:number)=>b<0?0:.05*Math.exp(-b*1.7)*Math.sin(b*9)*(1-ramp(1.6,cue.unfold,b))

// The camera is on its way in from the first frame. The shot's own move starts
// from a standstill on beat 0, so this one meets it where it is fastest.
export function approach(b:number,aspect:number,shown:ReturnType<typeof view>){
  if(b>=cue.unfold)return shown
  const p=view(cue.unfold,aspect),q=view(cue.unfold+.02,aspect),k=(b-cue.unfold)/.02
  const on=(a:number,c:number)=>a+(c-a)*k,v:View={...p.view,eye:q.view.eye.clone().sub(p.view.eye).multiplyScalar(k).add(p.view.eye),
    at:q.view.at.clone().sub(p.view.at).multiplyScalar(k).add(p.view.at),fov:on(p.view.fov,q.view.fov)}
  const f:Frame={...p.frame,x:on(p.frame.x,q.frame.x),y:on(p.frame.y,q.frame.y),width:on(p.frame.width,q.frame.width)}
  v.look={...p.view.look,focus:v.eye.distanceTo(v.at)}
  return {...shown,view:v,frame:f}
}

// He hears it before he sees it, follows it down, leans in, and looks up at us:
// is this from you? Then the paper moves. After that he is his old self.
export function greet(b:number,p:Pose,still:boolean):Pose{
  if(b>=cue.over)return p
  const g=p.gaze,own=1-ramp(3,3.9,b),lean=ramp(...cue.lean,b)*(1-ramp(4.7,cue.over,b)),on=still?0:1
  const look=track(b,[[-4,-.98],[-2.2,-.9],[-.6,-.72],[.5,-.66],[1.45,-.7],[1.95,.1],[2.8,.1],[3.3,-.62]])
  const down=track(b,[[-4,-.5],[-2.4,-.22],[-.8,.32],[.4,.72],[1.45,.8],[1.95,0],[2.8,.02],[3.3,.72]])
  const smile=track(b,[[-4,.12],[-2.6,.02],[-.8,.12],[.3,.3],[1.5,.42],[2.1,.78],[3.2,.6]])
  const wide=.3+.5*bump(-2.9,1.1,b)+.5*bump(.3,.8,b),start=on*(.55*bump(-3.5,.4,b)+.75*bump(.12,.32,b))
  const blink=on*Math.max(...[1.68,3.05].map(a=>Math.exp(-(((b-a)/.19)**2))))
  return {...p,lean,
    x:p.x-9*lean,y:mix(p.y,-6*start,own)+7*lean,turn:p.turn-.045*lean+.05*bump(2.3,.8,b)+.02*own*bump(-2.6,1.2,b),
    tail:p.tail-.12*start*own+.03*Math.sin(b*.9)*own*on,
    warm:Math.max(p.warm,.30*ramp(-1.2,.6,b)*(1-ramp(4.7,cue.over,b))),
    gaze:{...g,look:mix(g.look,look,own),down:mix(g.down,down,own),smile:mix(g.smile,smile,own),wide:mix(g.wide,wide,own),
      blink:Math.max(g.blink*(1-own),blink),snap:mix(g.snap,start*.8,own),quirk:mix(g.quirk,.3+.8*bump(-3,1,b)+.7*bump(2.35,.7,b),own)}}
}

// The room is awake too: dust in the lamp's light, and a town at night behind
// the glass. It settles while the sheet unfolds.
type Spot=readonly [x:number,y:number,rx:number,ry:number]
const wide={lamp:[165,92],fall:[330,470],beacon:[832,43],street:[180,232,890],bars:[[352,383],[695,720]],
  windows:[[84,322,10,18],[151,318,10,16],[445,350,9,15],[636,342,9,13],[754,274,8,12],[780,318,8,12],[706,172,12,5]] as Spot[]}
const tall={lamp:[401,-68],fall:[500,440],beacon:[768,-116],street:[332,102,826],bars:[[626,656]],
  windows:[[350,200,9,16],[379,196,9,14],[409,195,8,13],[490,246,7,12],[689,148,8,12],[717,215,8,13],[770,28,13,5]] as Spot[]}
export function life(c:C,b:number,upright:boolean){
  const on=1-ramp(4.6,cue.over,b)
  if(on<=0)return
  const s=upright?tall:wide,t=b*.4,[lx,ly]=s.lamp,[fx,fy]=s.fall
  c.save();c.globalAlpha*=on
  // The warning light on the tower breathes, one breath in 1.8 seconds.
  const pulse=.5+.5*Math.sin(t*3.49-.6),[bx,by]=s.beacon
  c.save();c.globalAlpha*=.2+.8*pulse;glow(c,bx,by,15,15,'#ff4a3ad0','#ff4a3a40','#ff4a3a00');c.restore()
  // Somebody crosses a lit room, somebody turns a lamp on.
  s.windows.forEach(([x,y,rx,ry],i)=>{
    const k=i%3===0?ramp(-3+i*.5,-2.6+i*.5,b):.5+.5*Math.sin(t*(1.1+.37*i)+i*2.4)
    c.save();c.globalAlpha*=(i%3===0?.62:.34)*k;oval(c,x,y,rx,ry,'#ffce86');c.restore()
  })
  // Cars, far down in the street.
  const [x0,sy,x1]=s.street
  for(let i=0;i<7;i++){
    const way=i%2?1:-1,run=((rand(i*9.1)+way*t*(.035+.02*rand(i*3.7)))%1+1)%1,x=x0+(x1-x0)*run
    // The window's bars are nearer than the street.
    const edge=Math.min(sat(Math.min(run,1-run)*9),...s.bars.map(([l,r])=>sat((Math.abs(x-(l+r)/2)-(r-l)/2-3)/6)))
    c.save();c.globalAlpha*=.5*edge;oval(c,x,sy+3*rand(i*5.3)+(way>0?3:0),3.6,3.6,way>0?'#ff8f6a':'#fff0cc');c.restore()
  }
  c.restore()
  // Dust falls through the cone, and the plane's wake stirs it.
  c.save();c.globalAlpha*=on
  const wake=ramp(-3.2,-1,b)*(1-ramp(.5,3.5,b))
  for(let i=0;i<34;i++){
    const d=((rand(i*2.3)+t*(.022+.03*rand(i*4.1)))%1+1)%1,side=rand(i*7.9)*2-1,sway=.10*Math.sin(t*(.5+rand(i))+i*1.7)
    const x=mix(lx,fx,d)+(side+sway)*mix(26,150,d)+wake*30*Math.sin(i*2.1+t*2.2),y=mix(ly,fy,d)-wake*24*Math.cos(i*1.3+t*1.9)
    const lit=sat(d*5)*sat((1-d)*4)*(.35+.65*Math.abs(Math.sin(t*(.8+rand(i*6.7))+i)))
    c.save();c.globalAlpha*=.62*lit;oval(c,x,y,.9+1.3*rand(i*8.3),.9+1.3*rand(i*8.3),'#ffe6b0');c.restore()
  }
  c.restore()
}
