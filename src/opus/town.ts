import {Group,Mesh,type Object3D} from 'three'
import {rand} from '../stage/math.ts'
import {Sheets,stock,pierced,type Stock,type V2,type V3} from './kit.ts'
import {type Paper} from './paper.ts'
import {ground,hill} from './land.ts'
import {away,bump,ramp,snap} from './clock.ts'

export type Inks={home:()=>Paper,roof:()=>Paper,tree:()=>Paper,moon:()=>Paper,plain:()=>Paper}
const cream=stock(0xfff3da,0xc08a55),white=stock(0xfff6e2,0xb98a5a),dark=stock(0x33241f,0x120c0c)
const pane=stock(0xffc65c,0,0,1)
export const red=stock(0xdc4a30,0x74160f),teal=stock(0x2f8792,0x0b3d4c),gold=stock(0xe9ab3e,0x8a4f12),plum=stock(0x7c4b78,0x371a3a)
const bark=stock(0x9a6640,0x4a2817)

// A house folded from one sheet. The front faces +z with its door on the
// hinge at the left, and every pane is a hole with a lamp behind it.
export type HouseShape={w:number,d:number,h:number,peak:number,roof:Stock,wall?:Stock,door?:Stock,
  windows:[number,number,number,number][],doorAt:number,doorSize?:V2,chimney?:V2,side?:boolean}
export class House{
  readonly root=new Group()
  readonly body=new Group()
  readonly door=new Group()
  readonly paint:Paper
  readonly tiles:Paper
  readonly lamp:V3
  constructor(ink:Inks,readonly shape:HouseShape){
    const {w,d,h,peak,roof,wall=cream,door=red,windows,doorAt,doorSize=[.5,.92],chimney,side=true}=shape
    this.paint=ink.home();this.tiles=ink.roof()
    const s=new Sheets(),t=new Sheets()
    const warm={...wall,glow:.32}
    const hole:[number,number,number,number]=[doorAt,0,doorSize[0],doorSize[1]]
    const front=new Group();front.position.z=d/2
    const f=new Sheets()
    pierced(f,w,h,[hole,...windows],warm,0,.07)
    f.board([[-w/2,h,0],[w/2,h,0],[0,h+peak,0]],.07,warm,[0])
    front.add(new Mesh(f.geometry(),this.paint))
    pierced(s,w,h,[],warm,-d/2+.07,.07)
    s.board([[-w/2,h,-d/2+.07],[w/2,h,-d/2+.07],[0,h+peak,-d/2+.07]],.07,warm,[0])
    // Gable ends lean on the same creases as the front.
    for(const x of [-1,1]){
      const at=(z:number,y:number):V3=>[x*w/2,y,z*x]
      const holes=side?[[-.24,h*.36,.48,h*.4]]:[]
      const cuts=[-d/2,...holes.flatMap(o=>[o[0],o[0]+o[2]]),d/2]
      for(let i=0;i<cuts.length-1;i++){
        const a=cuts[i],b=cuts[i+1],gap=holes.length&&i===1
        const rows=gap?[[0,holes[0][1]],[holes[0][1]+holes[0][3],h]]:[[0,h]]
        rows.forEach(([lo,hi],k)=>s.board([at(-a,lo),at(-b,lo),at(-b,hi),at(-a,hi)],.07,warm,
          gap?[1,3,k?2:0]:i?[3]:holes.length?[1]:[]))
      }
      if(side){
        s.leaf([at(.24,h*.36),at(-.24,h*.36),at(-.24,h*.76),at(.24,h*.76)].map(([X,Y,Z]):V3=>[X-x*.06,Y,Z]),pane)
        s.box(x*(w/2-.01),h*.36,0,.05,h*.4,.05,white);s.box(x*(w/2-.01),h*.55,0,.05,.05,.48,white)
        s.box(x*(w/2+.03),h*.33,0,.1,.06,.62,white)
      }
    }
    const over=.2,slope=Math.hypot(w/2,peak),nx=peak/slope,ny=w/2/slope
    for(const x of [-1,1]){
      const top:V2=[0,h+peak+.05],low:V2=[x*(w/2+over*ny),h-over*nx+.05]
      const a=[top,low].map(([X,Y]):V2=>[X+x*nx*.045,Y+ny*.045])
      const z=d/2+.17
      const quad:V3[]=x>0?[[a[1][0],a[1][1],z],[a[1][0],a[1][1],-z],[a[0][0],a[0][1],-z],[a[0][0],a[0][1],z]]
        :[[a[1][0],a[1][1],-z],[a[1][0],a[1][1],z],[a[0][0],a[0][1],z],[a[0][0],a[0][1],-z]]
      t.board(quad,.08,roof,[2])
    }
    if(chimney){
      const [x,z]=chimney,y=h+peak*(1-Math.abs(x)/(w/2))
      s.box(x,y-.25,z,.34,.95,.34,red);s.box(x,y+.66,z,.46,.12,.46,cream)
    }
    // Panes sit a little behind the wall, crossed by a folded mullion.
    const p=new Sheets()
    for(const [x,y,a,b] of windows){
      p.leaf([[x,y,-.06],[x+a,y,-.06],[x+a,y+b,-.06],[x,y+b,-.06]],pane)
      p.box(x+a/2,y,-.02,.045,b,.045,white);p.box(x+a/2,y+b/2-.022,-.02,a,.045,.045,white)
      p.box(x+a/2,y-.07,.05,a+.16,.07,.13,white)
    }
    const [x,y,a,b]=hole
    p.leaf([[x,y,-.11],[x+a,y,-.11],[x+a,y+b,-.11],[x,y+b,-.11]],{...pane,paper:0xffb347})
    for(const [u,v,g,k] of [[x-.05,0,.07,b+.05],[x+a-.02,0,.07,b+.05]])p.box(u+g/2,v,.02,g,k,.07,white)
    p.box(x+a/2,b,.02,a+.14,.07,.09,white)
    p.box(x+a/2,-.02,.16,a+.2,.07,.24,white)
    front.add(new Mesh(p.geometry(),this.paint))
    const l=new Sheets()
    l.board([[0,.03,0],[a,.03,0],[a,b,0],[0,b,0]],.045,door)
    l.box(a*.82,b*.5,.02,.055,.055,.06,gold)
    l.leaf([[a*.2,b*.52,.004],[a*.8,b*.52,.004],[a*.8,b*.86,.004],[a*.2,b*.86,.004]],{...door,paper:mixInk(door)})
    this.door.position.set(x,0,.035);this.door.add(new Mesh(l.geometry(),this.paint))
    front.add(this.door)
    this.body.add(front,new Mesh(s.geometry(),this.paint),new Mesh(t.geometry(),this.tiles))
    this.root.add(this.body)
    this.lamp=[x+a/2,b*.55,d/2+.35]
  }
  light(power:number){this.paint.uniforms.power.value=power}
  swing(k:number){this.door.rotation.y=-1.95*k}
}
const mixInk=(s:Stock)=>{
  const a=s.paper,b=s.ink,m=(n:number)=>Math.round(((a>>n)&255)*.72+((b>>n)&255)*.28)
  return m(16)<<16|m(8)<<8|m(0)
}

// Pop up out of the page. Flat first, then the fold passes upright.
export function rise(o:Object3D,b:number,at:number,long=1.5,give=.14){
  const k=snap(at-.35,at-.35+long,b,give)
  o.visible=k>.004
  o.rotation.x=-1.5*(1-k)
  o.scale.set(.6+.4*Math.min(1,k*1.4),Math.max(.02,k),Math.max(.04,Math.min(1.04,k)))
}

export function pleats(s:Sheets,y:number,r:number,h:number,count:number,ink:Stock,twist:number,inner=.72){
  for(let i=0;i<count*2;i++){
    const p=(j:number):V3=>{const a=twist+j/count*Math.PI,q=j%2?r*inner:r;return [Math.cos(a)*q,y+(j%2?r*.05:0),Math.sin(a)*q]}
    const tip=(j:number):V3=>{const a=twist+j/count*Math.PI,q=r*.05;return [Math.cos(a)*q,y+h,Math.sin(a)*q]}
    s.leaf([p(i+1),p(i),tip(i),tip(i+1)],{...ink,paper:i%2?ink.paper:shadeOf(ink.paper,.86)},[3],
      [[i*.35,0],[i*.35+.35,0],[i*.35+.35,h],[i*.35,h]])
  }
}
const shadeOf=(n:number,k:number)=>[16,8,0].reduce((v,s)=>v|Math.round(((n>>s)&255)*k)<<s,0)

// The one that is too big to climb: how tall, in how many tiers, and when.
export const fir={height:18.5,count:10,from:47.9,to:54.2}
const foot=(height:number,count:number)=>height*.62/(count+.6)
function tier(height:number,count:number,i:number,from:number,to:number,b:number){
  const at=from+(to-from)*(i/count)**1.05,home=foot(height,count)+i*(height-foot(height,count))/(count+.35)
  return {k:snap(at,at+1.1,b,.2),y:home*Math.min(1,.3+.7*away(at-.6,at+.7,b))}
}
// How high its tip is at a beat.
export function top(b:number,{height,count,from,to}=fir){
  let high=height*.93*ramp(from-.1,to,b)
  const step=(height-foot(height,count))/(count+.35)
  for(let i=0;i<count;i++){
    const {k,y}=tier(height,count,i,from,to,b)
    if(k>.004)high=Math.max(high,y+step*(1.75-.3*i/count)*Math.max(.01,.35+.65*k))
  }
  return high
}

export class Pine{
  readonly root=new Group()
  readonly tiers:Group[]=[]
  readonly trunk:Mesh
  constructor(paint:Paper,readonly height:number,readonly count:number,girth:number,readonly seed:number,greens:Stock[],pleat=13){
    const t=new Sheets(),foot=height/(count+.6)*.62
    t.tube([0,-.2,0],[0,height*.93,0],girth*.17,girth*.035,7,bark,seed)
    this.trunk=new Mesh(t.geometry(),paint);this.root.add(this.trunk)
    const step=(height-foot)/(count+.35)
    for(let i=0;i<count;i++){
      const s=new Sheets(),k=i/count,r=girth*(1-k*.86)**.92
      pleats(s,0,r,step*(1.75-.3*k),Math.max(8,Math.round(pleat*(1-k*.35))),greens[i%greens.length],seed+i*.7,.74)
      const g=new Group();g.position.y=foot+i*step;g.add(new Mesh(s.geometry(),paint))
      this.tiers.push(g);this.root.add(g)
    }
  }
  // One tier after another, each pushed up by the one below it.
  grow(b:number,from:number,to:number,wind=0,now=b){
    const n=this.tiers.length
    this.root.visible=b>from-.1
    const up=ramp(from-.1,to,b)
    this.trunk.scale.y=Math.max(.001,up)
    this.tiers.forEach((g,i)=>{
      const {k,y}=tier(this.height,n,i,from,to,b)
      g.visible=k>.004
      g.scale.set(k,Math.max(.01,.35+.65*k),k)
      g.position.y=y
      g.rotation.y=(1-k)*2.4+.02*Math.sin(now*.5+i)*wind
      g.position.x=wind*.02*i*Math.sin(now*.38+i*.35)
    })
  }
}

export class Ball{
  readonly root=new Group()
  constructor(paint:Paper,r:number,h:number,leaf:Stock,seed:number){
    const s=new Sheets()
    s.tube([0,-.1,0],[0,h,0],.09,.06,6,bark,seed)
    // Honeycomb paper opens into a ball of thin half discs.
    const count=12,arc=9
    for(let i=0;i<count;i++){
      const a=seed+i/count*Math.PI*2,c=Math.cos(a),q=Math.sin(a)
      const at=(j:number):V3=>{const v=j/arc*Math.PI;return [c*Math.sin(v)*r,h+r*.72-Math.cos(v)*r,q*Math.sin(v)*r]}
      for(let j=0;j<arc;j++)s.leaf([[0,h+r*.72,0],at(j),at(j+1)],{...leaf,paper:i%2?leaf.paper:shadeOf(leaf.paper,.84)},[0,2])
    }
    this.root.add(new Mesh(s.geometry(),paint))
  }
}

export function bell(){
  const s=new Sheets(),rings:[number,number][]=[[.05,.36],[.13,.32],[.16,.2],[.2,.07],[.26,0]]
  for(let i=0;i<rings.length-1;i++)s.tube([0,rings[i+1][1]-.36,0],[0,rings[i][1]-.36,0],rings[i+1][0],rings[i][0],9,gold,0,false)
  s.box(0,-.44,0,.08,.1,.08,dark)
  return s.geometry()
}

export class School{
  readonly house:House
  readonly tower=new Group()
  readonly bell=new Group()
  readonly flag:Mesh
  constructor(ink:Inks){
    const win=(x:number):[number,number,number,number]=>[x,.5,.4,.66]
    this.house=new House(ink,{w:3.7,d:1.7,h:1.45,peak:.95,roof:teal,door:gold,wall:stock(0xf3d9ac,0xa2642c),
      windows:[win(-1.6),win(-1),win(.6),win(1.2)],doorAt:-.27,doorSize:[.54,.95]})
    const s=new Sheets(),t=new Sheets(),y=2.05
    for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])s.box(x*.36,y,z*.36,.11,1.05,.11,cream)
    s.box(0,y-.4,0,.92,.42,.92,stock(0xf3d9ac,0xa2642c));s.box(0,y+1,0,1.04,.1,1.04,white)
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4,q=a+Math.PI/2,r=.86
      t.leaf([[Math.cos(q)*r,y+1.08,Math.sin(q)*r],[Math.cos(a)*r,y+1.08,Math.sin(a)*r],[0,y+2.05,0]],red)
    }
    s.tube([0,y+1.95,0],[0,y+2.95,0],.03,.02,5,dark)
    this.bell.position.set(0,y+.98,0);this.bell.add(new Mesh(bell(),this.house.paint))
    const f=new Sheets()
    f.leaf([[0,0,0],[.75,.12,0],[.75,.46,0],[0,.4,0]],red)
    this.flag=new Mesh(f.geometry(),this.house.paint);this.flag.position.set(.03,y+2.5,0)
    this.tower.add(new Mesh(s.geometry(),this.house.paint),new Mesh(t.geometry(),this.house.tiles),this.bell,this.flag)
    this.house.body.add(this.tower)
  }
  pose(b:number,now=b){
    this.bell.rotation.z=Math.sin((b-42)*3.6)*.62*bump(42.4,1.2,b)*(b>41.8?1:0)
    this.flag.rotation.y=.35*Math.sin(now*.9)+.3
  }
}

export class Bakery{
  readonly house:House
  readonly steam:Mesh[]=[]
  readonly sign=new Group()
  constructor(ink:Inks){
    this.house=new House(ink,{w:2.9,d:1.8,h:1.75,peak:.9,roof:gold,door:teal,wall:stock(0xfbd9b4,0xa85a30),
      windows:[[-1.18,.42,1.22,.72]],doorAt:.42,doorSize:[.56,1.02],chimney:[.8,-.35]})
    const s=new Sheets(),n=9,w=2.62
    for(let i=0;i<n;i++){
      const l=-w/2+i*w/n,r=l+w/n,ink=i%2?white:red
      s.leaf([[l,1.18,1.52],[r,1.18,1.52],[r,1.52,.93],[l,1.52,.93]],ink)
      s.leaf([[l,1.04,1.55],[l+w/n/2,.98,1.55],[r,1.04,1.55],[r,1.18,1.52]],ink,[3])
      s.leaf([[l,1.04,1.55],[r,1.18,1.52],[l,1.18,1.52]],ink,[0,1])
    }
    // Loaves in the window, round and golden, scored across the top.
    const crust=stock(0x98500f,0x98500f,0,.52),score=stock(0xe3a548,0xe3a548,0,.52)
    for(let i=0;i<3;i++){
      const x=-.93+i*.36,y=.56,z=.86
      s.tube([x-.16,y,z],[x-.09,y,z],.045,.115,12,crust,0,true,false);s.tube([x-.09,y,z],[x+.09,y,z],.115,.115,12,crust,0,false,false);s.tube([x+.09,y,z],[x+.16,y,z],.115,.045,12,crust,0,true,false)
      for(const k of [-.07,0,.07])s.leaf([[x+k-.03,y+.035,z+.121],[x+k-.008,y+.03,z+.121],[x+k+.034,y+.1,z+.08],[x+k+.012,y+.105,z+.08]],score,[0,1,2,3])
    }
    const g=new Sheets()
    g.board(loaf(1),.08,gold);g.board(loaf(-1),.08,gold)
    this.sign.position.set(-1.62,1.72,.95);this.sign.add(new Mesh(g.geometry(),this.house.paint))
    s.box(-1.62,2.02,.6,.05,.05,.8,dark)
    this.house.body.add(new Mesh(s.geometry(),this.house.paint),this.sign)
  }
  pose(b:number,now=b){this.sign.rotation.z=.16*Math.sin(now*1.15)*(.35+bump(44.6,1.6,b))}
}
const loaf=(k:number):V3[]=>k>0?[[-.36,-.16,0],[.36,-.16,0],[.44,.04,0],[-.44,.04,0]]:[[-.44,.04,0],[.44,.04,0],[.26,.2,0],[-.26,.2,0]]

// Planks turn over one by one and land on the far bank.
export class Bridge{
  readonly root=new Group()
  readonly planks:Group[]=[]
  readonly rails:Mesh
  constructor(ink:Inks,readonly length=3.7,width=1.15){
    const n=11,paint=ink.home()
    for(let i=0;i<n;i++){
      const g=new Group(),s=new Sheets(),x=(i+.5)/n*length-length/2
      s.box(length/n/2,0,0,length/n*.88,.075,width,i%2?stock(0xd99a58,0x6a3a1a):stock(0xc88548,0x5b2f16))
      g.position.set(x-length/n/2,this.arch(x),0)
      g.rotation.z=Math.atan(-1.5*x/(length*.5)**2)
      g.add(new Mesh(s.geometry(),paint));this.planks.push(g);this.root.add(g)
    }
    const r=new Sheets()
    for(const z of [-1,1]){
      for(let i=0;i<=6;i++){const x=(i/6-.5)*length;r.box(x,this.arch(x)-.1,z*width*.5,.08,.62,.08,red)}
      for(let i=0;i<12;i++){
        const a=(i/12-.5)*length,b=((i+1)/12-.5)*length
        r.tube([a,this.arch(a)+.5,z*width*.5],[b,this.arch(b)+.5,z*width*.5],.045,.045,5,red,0,false)
      }
      const m=8
      for(let i=0;i<m;i++){
        const a=(i/m-.5)*length*.96,b=((i+1)/m-.5)*length*.96
        r.leaf([[a,this.arch(a)-.42+.3*(2*i/m-1)**2,z*width*.46],[b,this.arch(b)-.42+.3*(2*(i+1)/m-1)**2,z*width*.46],
          [b,this.arch(b),z*width*.46],[a,this.arch(a),z*width*.46]],stock(0xe6c186,0x8a5a2a),[1,3])
      }
    }
    this.rails=new Mesh(r.geometry(),paint);this.root.add(this.rails)
  }
  private arch(x:number){return .78-.75*(x/(this.length*.5))**2}
  pose(b:number){
    this.root.visible=b>39.4
    this.planks.forEach((g,i)=>{
      const at=39.55+i*.115,k=snap(at,at+.7,b,.2),x=(i+.5)/11*this.length-this.length/2
      g.visible=k>.003
      g.rotation.z=Math.atan(-1.5*x/(this.length*.5)**2)+2.7*(1-Math.min(1.1,k))
    })
    const k=snap(40.5,41.7,b,.2)
    this.rails.visible=k>.004;this.rails.scale.y=Math.max(.01,k)
  }
}

// It's a crescent, because that is what everybody cuts out.
export function crescent(r=1.75){
  const s=new Sheets(),n=26,face=stock(0xffeab0,0xa86a1c,0,.8),edge=stock(0xf2c263,0x8a5414,0,.8)
  const outer=(i:number):V2=>{const a=-Math.PI*.5+i/n*Math.PI;return [r*Math.cos(a+Math.PI),r*Math.sin(a)]}
  const inner=(i:number):V2=>{const a=-Math.PI*.5+i/n*Math.PI;return [r*.52*Math.cos(a+Math.PI)+r*.02,r*Math.sin(a)*.985]}
  for(const z of [1,-1])for(let i=0;i<n;i++){
    const a=outer(i),b=outer(i+1),c=inner(i+1),d=inner(i),h=z*.13
    // A crease down the middle gives the moon a lit side and a shaded side.
    const mid=(p:V2,q:V2):V3=>[(p[0]+q[0])/2,(p[1]+q[1])/2,h+z*.2*Math.sin((i+.5)/n*Math.PI)]
    const m0:V3=[(a[0]+d[0])/2,(a[1]+d[1])/2,h+z*.24*Math.sin(i/n*Math.PI)],m1:V3=[(b[0]+c[0])/2,(b[1]+c[1])/2,h+z*.24*Math.sin((i+1)/n*Math.PI)]
    void mid
    const uv=(p:V3|V2):V2=>[p[0]/r*.5+.5,p[1]/r*.5+.5]
    const A:V3=[...a,h*.2],B:V3=[...b,h*.2],C:V3=[...c,h*.2],D:V3=[...d,h*.2]
    const one:V3[]=[A,m0,m1,B],two:V3[]=[m0,D,C,m1]
    s.leaf(z>0?[...one].reverse():one,face,z>0?[0,2]:[0,2],(z>0?[...one].reverse():one).map(uv))
    s.leaf(z>0?[...two].reverse():two,edge,[0,2],(z>0?[...two].reverse():two).map(uv))
  }
  return s.geometry()
}

export const greens=[stock(0x3d8a6d,0x123f38),stock(0x4f9d74,0x17463a),stock(0x357a68,0x0f3a36)]
export const spring=[stock(0x8dbb6c,0x34602f),stock(0x79ad70,0x2c5a35)]

// Where everything stands. x to the right, z towards the reader.
export const lots={
  home:[hill.x,hill.z,0] as V3,
  school:[-1.5,-3.6,.34] as V3,
  bakery:[13.2,1.35,-.62] as V3,
  tree:[5.7,-9,0] as V3,
  row:[[14.9,-2.6,-.5],[.7,5.6,.5],[6.6,8.5,-.12],[10.9,8.7,-.3],[-3,1.6,.62],[15.2,5.9,-.85]] as V3[]
}
export const cottages:HouseShape[]=[
  {w:1.7,d:1.5,h:1.2,peak:1,roof:plum,door:gold,windows:[[.2,.5,.38,.46]],doorAt:-.5,doorSize:[.44,.8],chimney:[-.5,-.2]},
  {w:1.5,d:1.4,h:1.05,peak:.95,roof:red,door:teal,windows:[[-.55,.45,.36,.42]],doorAt:.1,doorSize:[.42,.76],chimney:[.42,-.25]},
  {w:1.9,d:1.4,h:1.15,peak:.85,roof:teal,door:red,windows:[[-.78,.46,.36,.44],[.42,.46,.36,.44]],doorAt:-.21,doorSize:[.42,.78]},
  {w:1.6,d:1.5,h:1.5,peak:.9,roof:gold,door:plum,windows:[[.18,.46,.38,.42],[-.2,1.02,.38,.32]],doorAt:-.52,doorSize:[.44,.8],chimney:[.4,.1]},
  {w:1.6,d:1.4,h:1.1,peak:1,roof:gold,door:red,windows:[[.12,.45,.4,.44]],doorAt:-.55,doorSize:[.44,.78]},
  {w:1.7,d:1.4,h:1.25,peak:.95,roof:red,door:teal,windows:[[.2,.48,.38,.46]],doorAt:-.54,doorSize:[.44,.8],chimney:[-.45,-.2]}
]
export const place=(o:Object3D,[x,z,turn]:V3,sink=.04)=>{o.position.set(x,ground(x,z)-sink,z);o.rotation.y=turn}
// Clear of water, road and doors, and low in front, where the camera is.
export const shrubs=([[9.9,-10.2,.95],[12.3,-9.8,1.15],[14.7,-8.8,.9],[16.7,-9.6,1.15],[17.1,-5.8,1],[-3.7,-8.5,1.7],[-1.2,-9.7,2],[.1,-8.4,1.1],
  [-4.3,-1.2,1.1],[-4,4.6,.85],[17,1.4,1.1],[11.8,-5.6,1.25],[12.9,4.4,.5],[8.8,8.2,.5],[14.9,9.1,.6],[4.7,7.4,.6],[-2.6,8.6,.75],[17.2,9.6,.6],
  [2.5,6.7,.5],[-.7,-6.2,1.1],[3.1,-6.3,.8],[9.9,-7.6,1.2]] as [number,number,number][])
  .map(([x,z,s],i):[number,number,number,number]=>[x,z,s*(.92+.16*rand(i*3.3)),i])

// A little engine and two carriages in Opus teal, folded from written card.
// They run along the empty line, out of this story and into the next one.
export class Train{
  readonly root=new Group()
  private wheels:[Mesh,number][]=[]
  private pieces:Group[]=[]
  private rod:Mesh
  constructor(readonly paint:Paper){
    const s=new Sheets(),body=stock(0x3f9dab,0x0d4656),dim=stock(0x2f7d8b,0x0b3d4c),brass=stock(0xf0b548,0x9a5a16),black=stock(0x2a3a44,0x16222a),lit=stock(0xffd07a,0,0,1)
    // Three sheets, so that they can fold up one after another.
    const parts=[s,new Sheets(),new Sheets()]
    // The boiler, its bands, the smokebox and a lamp.
    s.tube([.1,.64,0],[1.72,.64,0],.36,.36,14,body);s.tube([1.72,.64,0],[2.14,.64,0],.37,.37,14,black);s.tube([2.14,.64,0],[2.2,.64,0],.37,.3,14,brass)
    for(const x of [.5,1.12,1.68])s.tube([x,.64,0],[x+.06,.64,0],.378,.378,14,brass,0,false)
    s.tube([2.16,.82,0],[2.34,.82,0],.09,.12,10,brass);s.tube([2.335,.82,0],[2.345,.82,0],.1,.1,10,lit)
    s.tube([1.92,.96,0],[1.92,1.24,0],.1,.1,10,black);s.tube([1.92,1.22,0],[1.92,1.42,0],.11,.2,10,brass)
    s.tube([.86,.94,0],[.86,1.12,0],.15,.13,10,brass);s.tube([.86,1.12,0],[.86,1.2,0],.13,.04,10,brass)
    // The cab, with a window to look out of.
    s.box(-.35,.3,0,.95,1.0,.8,body,dim);s.box(-.3,1.3,0,1.24,.08,1.0,brass)
    this.windows(s,-.36,.76,.46,.4,1,lit)
    // Running board, buffer beam and the slatted guard in front.
    s.box(.78,.26,0,3.1,.1,.86,dim);s.box(2.36,.2,0,.1,.2,.8,red)
    for(let k=0;k<4;k++)s.box(2.46+k*.05,.05+.035*(3-k),(0),.05,.04,.74-.12*k,brass)
    for(const [j,c] of [-2.45,-5.25].entries()){
      const s=parts[j+1]
      s.box(c,.3,0,2.4,.88,.8,body,dim);s.box(c,.27,0,2.44,.06,.86,brass);s.box(c,1.18,0,2.54,.07,.96,brass);s.box(c,1.25,0,2.2,.07,.6,dim)
      this.windows(s,c,.64,.4,.4,4,lit)
      s.box(c+1.41,.3,0,.5,.07,.1,black);s.box(c+1.41,.36,0,.12,.09,.16,brass)
    }
    parts.forEach(p=>{const g=new Group();g.add(new Mesh(p.geometry(),this.paint));this.pieces.push(g);this.root.add(g)})
    const w=wheel().geometry()
    for(const [x,r,j] of [[.2,.27,0],[.82,.27,0],[1.44,.27,0],[-.55,.18,0],[2.02,.18,0],...[-2.45,-5.25].flatMap((c,i)=>[[c-.75,.2,i+1],[c+.75,.2,i+1]])]){
      const m=new Mesh(w,this.paint);m.position.set(x,r,0);m.scale.set(r,r,1);this.wheels.push([m,r]);this.pieces[j].add(m)
    }
    const r=new Sheets();r.box(.62,-.03,.47,1.4,.06,.04,brass);this.rod=new Mesh(r.geometry(),this.paint);this.pieces[0].add(this.rod)
  }
  // Panes in cream frames, on both sides.
  private windows(s:Sheets,x:number,y:number,w:number,h:number,n:number,lit:Stock){
    for(let i=0;i<n;i++)for(const k of [-1,1]){
      const c=x+(i-(n-1)/2)*.56,z=k*.405,a=k>0?-1:1,l=c+a*w/2,r=c-a*w/2
      s.leaf([[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z]],lit)
      for(const X of [c-w/2,c+w/2])s.box(X,y-.03,k*.415,.04,h+.06,.03,white)
      for(const Y of [y-.04,y+h])s.box(c,Y,k*.415,w+.08,.04,.03,white)
    }
  }
  // The carriages first, then the engine.
  unfold(age:number){
    this.pieces.forEach((g,i)=>{
      const k=snap(0,.8,age-(2-i)*.16,.3);g.visible=k>.004
      g.scale.set(1,Math.max(.01,k),.35+.65*Math.min(1,k))
    })
  }
  pose(x:number,z:number,b:number,wind:number){
    this.root.position.set(x,.1+.012*Math.sin(b*24)*wind,z)
    for(const [m,r] of this.wheels)m.rotation.z=-x/r
    const a=-x/.27;this.rod.position.set(.2+.15*Math.cos(a),.27+.15*Math.sin(a),0)
  }
}
function wheel(){
  const s=new Sheets(),tyre=stock(0x2a3a44,0x16222a),spoke=stock(0xf0b548,0x9a5a16),n=20
  s.tube([0,0,-.42],[0,0,-.36],1,1,n,tyre);s.tube([0,0,.36],[0,0,.42],1,1,n,tyre)
  const at=(a:number,r:number,z=.424):V3=>[Math.cos(a)*r,Math.sin(a)*r,z]
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;s.leaf([at(a,.68),at(a,.84),at(b,.84),at(b,.68)],spoke,[1,3])}
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,q=.1;s.leaf([at(a-q*4,.2),at(a-q*.8,.7),at(a+q*.8,.7),at(a+q*4,.2)],spoke)}
  s.tube([0,0,.42],[0,0,.45],.26,.2,10,spoke)
  return s
}
// The empty line grows sleepers and rails ahead of the train.
export function railway(){
  const s=new Sheets(),wood=stock(0xb98552,0x6a3a1a),iron=stock(0x5d7480,0x2a3a44),n=78,d=.46
  const bar=(l:number,r:number,y:number,h:number,z:number,w:number,k:Stock,open:number[])=>{
    const uv:V2[]=[[l,0],[l,0],[l,.1],[l,.1]]
    s.leaf([[l,y+h,z+w],[r,y+h,z+w],[r,y+h,z-w],[l,y+h,z-w]],k,open,uv)
    s.leaf([[l,y,z+w],[r,y,z+w],[r,y+h,z+w],[l,y+h,z+w]],k,open,uv)
  }
  for(let i=0;i<n;i++){
    const x=i*d;bar(x+.1,x+.32,0,.045,0,.66,wood,[])
    for(const z of [-.39,.39])bar(x,x+d,.045,.055,z,.035,iron,[1,3])
  }
  return s.geometry()
}
// Smoke, crumpled out of thin paper: one ball of it from a chimney, or a
// whole cloud from an engine.
export function puff(cloud=false){
  const s=new Sheets(),w=stock(0xfffaf0,0xfffaf0,0,cloud?.72:.6)
  const ball=(x:number,y:number,z:number,size:number,n:number,rows:number)=>{
    const at=(i:number,j:number):V3=>{
      const a=i/n*Math.PI*2+(j%2)*.4,v=j/rows*Math.PI,r=size*(1+.16*Math.sin(i*2.7+j*1.9+x*9))
      return [x+Math.cos(a)*Math.sin(v)*r,y+Math.cos(v)*r*.86,z+Math.sin(a)*Math.sin(v)*r]
    }
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)].reverse()
      s.leaf(j===0?[q[0],q[1],q[3]]:j===rows-1?[q[1],q[2],q[3]]:q,w,[0,1,2,3])
    }
  }
  if(!cloud)ball(0,0,0,.5,7,4)
  else for(const [x,y,z,r] of [[0,0,0,.42],[.36,.08,.1,.3],[-.35,.04,-.06,.32],[.08,.3,-.04,.3],[-.14,-.12,.24,.28],[.2,-.14,-.1,.27]])ball(x,y,z,r,10,6)
  return s.geometry()
}
