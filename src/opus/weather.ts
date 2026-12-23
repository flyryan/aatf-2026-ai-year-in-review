import {InstancedMesh,Matrix4,Vector3,Quaternion,Euler} from 'three'
import {rand,mix,sat} from '../stage/math.ts'
import {Sheets,stock,type V2,type V3} from './kit.ts'
import {type Paper} from './paper.ts'
import {ramp,snap} from './clock.ts'
import {ground} from './land.ts'

// Rain on "rain", held in the air on "stop", and snow on "snow". These are
// the same few hundred scraps of paper all the way through.
export const cue={rain:26,stop:30,drop:31.8,snow:66,settle:78}
const count=620,span=15
function drop(){
  const s=new Sheets(),blue=stock(0xa6e4f7,0,0,.72),deep=stock(0x66bbe0,0,0,.72)
  const rim:V2[]=[[0,.34],[.07,.12],[.105,-.02],[.075,-.12],[0,-.165],[-.075,-.12],[-.105,-.02],[-.07,.12]]
  for(let turn=0;turn<2;turn++){
    const at=([x,y]:V2):V3=>turn?[0,y,x]:[x,y,0]
    for(let i=1;i<rim.length-1;i++)s.leaf([at(rim[0]),at(rim[i]),at(rim[i+1])],turn?deep:blue,[0,1,2])
  }
  return s.geometry()
}
function flake(){
  const s=new Sheets(),w=stock(0xf4faff,0,0,.72)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,c=Math.cos(a),q=Math.sin(a)
    const at=(u:number,v:number):V3=>[c*u-q*v,q*u+c*v,0]
    s.leaf([at(0,-.026),at(.2,-.018),at(.2,.018),at(0,.026)],w,[0,1,2,3])
    for(const k of [-1,1])s.leaf(k>0?[at(.1,0),at(.155,.062),at(.135,.078),at(.075,0)]:[at(.075,0),at(.135,-.078),at(.155,-.062),at(.1,0)],w,[0,1,2,3])
  }
  return s.geometry()
}
type Bit={x:number,z:number,phase:number,speed:number,turn:number,lean:number,size:number}
const bits:Bit[]=Array.from({length:count},(_,i)=>({
  x:mix(-9,21,rand(i*1.7+.3)),z:mix(-13,12.5,rand(i*2.9+7)),phase:rand(i*5.1+3),speed:.88+.24*rand(i*3.3+1),
  turn:rand(i*7.7)*6.283,lean:rand(i*4.3)-.5,size:.8+.5*rand(i*6.1)
}))
const mod=(x:number,m:number)=>((x%m)+m)%m
export class Weather{
  readonly drops:InstancedMesh
  readonly flakes:InstancedMesh
  private m=new Matrix4();private p=new Vector3();private q=new Quaternion();private e=new Euler();private s=new Vector3()
  constructor(paint:Paper){
    this.drops=new InstancedMesh(drop(),paint,count)
    this.flakes=new InstancedMesh(flake(),paint,count)
    this.drops.frustumCulled=this.flakes.frustumCulled=false
  }
  // Height of one scrap before it turns to snow. They all start above the
  // frame, so the first line of rain comes down as a front.
  private wet(d:Bit,b:number,stop:number){
    const y=span+d.phase*span-(Math.min(b,stop)-cue.rain+.9)*d.speed*7.6
    return y>span?-99:mod(y,span)
  }
  // Paper weather leaves with the colours and comes back with them.
  // Rain and snow each have a clock, and stop is when the rain is told to.
  pose(b:number,clock=b,thin=1,rain=b,stop=cue.stop,melt=1){
    const there=thin*(1-ramp(76.4,78.2,clock)*(1-ramp(116.6,118.4,clock))),drop=stop+(cue.drop-cue.stop)
    this.drops.visible=there>0&&rain>cue.rain-1&&rain<drop+1.4
    this.flakes.visible=there*melt>0&&b>cue.snow-.5
    if(!this.drops.visible&&!this.flakes.visible)return
    const {m,p,q,e,s}=this
    for(let i=0;i<count;i++){
      const d=bits[i]
      if(this.drops.visible){
        const y=this.wet(d,rain,stop),held=rain>stop
        const hung=held?.05*Math.sin((rain-stop)*.55+d.phase*20)*sat((rain-stop)/3):0
        // Let go again, all of them, and down before the picture changes.
        const loose=Math.max(0,rain-drop-d.phase*.2),down=17*loose*loose
        const shown=y<-10?0:sat((y+hung-down-ground(d.x,d.z))/.2)
        const splash=rain<stop?sat((y-ground(d.x,d.z))/.35):1
        p.set(d.x,y+hung-down,d.z);e.set(.12*d.lean,d.turn+(held?.1*Math.sin(rain*.4+i):0),.1*d.lean);q.setFromEuler(e)
        s.set(1,rain<stop?1.75:1+.75*Math.exp(-(rain-stop)*4)*Math.cos((rain-stop)*9)+Math.min(.75,loose*1.6),1).multiplyScalar(d.size*shown*splash)
        this.drops.setMatrixAt(i,m.compose(p,q,s))
      }
      if(this.flakes.visible){
        // Every flake opens where a drop was left hanging.
        const y=this.wet(d,cue.stop,cue.stop),hung=.05*Math.sin((b-cue.stop)*.55+d.phase*20)
        const turned=cue.snow+d.phase*2.2-.35
        const fall=Math.max(0,b-turned),drift=.62*d.speed*fall
        const top=span+1.5,yy=mod(y+hung-drift,top)
        const sway=Math.min(1,fall*.4)
        p.set(d.x+sway*.55*Math.sin(fall*.42+d.phase*9),yy,d.z+sway*.4*Math.cos(fall*.36+d.phase*7))
        e.set(fall*.5*d.lean+d.turn*.2,d.turn+fall*.34*(d.lean>0?1:-1),fall*.22);q.setFromEuler(e)
        const g=ground(p.x,p.z)
        const pop=snap(turned,turned+1,b,.3)
        s.setScalar(d.size*pop*there*melt*sat((yy-g-.9)/.8)*sat((top-yy)/1.2)*1.05)
        this.flakes.setMatrixAt(i,m.compose(p,q,s))
      }
    }
    this.drops.instanceMatrix.needsUpdate=this.flakes.instanceMatrix.needsUpdate=true
  }
}
