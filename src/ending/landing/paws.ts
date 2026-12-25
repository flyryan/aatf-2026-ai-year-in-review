import data from '../../../art/ending/landing/paws.json' with {type:'json'}
import {type Axis,type Bones,Warp,bind,bones,graft,grid,joints,limb,spine} from './puppet.ts'

// His two paws above the page. Each side has one spread paw, and all else is that paw with
// its fingers bent. Only the grip he writes with is a drawing of its own, for there one sees
// the paw from the side of the thumb. On the way from the one to the other the whole forearm
// rolls: what lies at the bottom comes up, the index finger comes over the pencil, and
// half way, where both drawings have the same shape, the spread one goes on.
//
// All of it in pixels of the arm drawings: the arm lies level, the paw to the left.
export type Side='left'|'right'
export const fingers=['index','middle','ring','thumb'] as const
export type Finger=typeof fingers[number]
type Point3=readonly number[]
type Piece={cut:number[][],rect:number[],in?:number[],axis?:number[][],graft?:number[]}
type Pose=Partial<Record<string,Point3[]>>
type Drawn={hold:number[],size?:number[],drawings:Record<string,{file:string,marks:Point3[],parts:Record<string,Piece>}>}
const drawn=data as unknown as {scale:number,left:Drawn,right:Drawn,poses:Record<Side,Record<string,Pose>>}
export const {scale}=drawn
export const holds=(side:Side)=>drawn[side].hold as unknown as readonly [number,number]

// One part: its mesh in the drawing, where that is on the sheet of its side, 0 to 1, and
// where its corners are now, x, y and height. The pencil has a picture of its own.
// like: the same place on the other drawing of this finger, for its colours.
export type Part={readonly key:string,readonly points:Float32Array,readonly faces:number[],readonly at:Float32Array,readonly uv:Float32Array,readonly own:boolean,like?:Float32Array}
type Made=Part&{bound?:Float32Array,axis?:Axis,graft?:number[],hand?:Warp,held:Float32Array}
const twins=[['free.index','write.index'],['free.thumb','write.thumb']] as const
export class Paw{
  readonly parts=new Map<string,Made>()
  readonly side:Side
  constructor(side:Side){this.side=side}
  // One part for each step, while the film before still plays.
  *make():Generator<'work'>{
    const {drawings,size:[W,H]=[1,1]}=drawn[this.side],place:Record<string,readonly [number,number]>={}
    const onSheet=(key:string,points:Float32Array)=>points.map((v,i)=>(v+place[key][i%2])/(i%2?H:W))
    for(const [drawing,{marks,parts}] of Object.entries(drawings))for(const [name,p] of Object.entries(parts)){
      const key=drawing+'.'+name,[x,y,w,h]=p.rect,[X,Y]=p.in??[0,0],own=!p.in,fine=p.axis||marks.length&&name!=='arm',{points,faces}=grid(x,y,w,h,fine?Math.ceil(w/13):16,fine?Math.ceil(h/13):1),n=points.length/2
      const axis=p.axis as unknown as Axis|undefined,from=marks.flatMap(m=>[m[0],m[1]])
      place[key]=[X-x,Y-y]
      this.parts.set(key,{key,points,faces,own,uv:own?points.map((v,i)=>(v-(i%2?y:x))/(i%2?h:w)):onSheet(key,points),at:new Float32Array(n*3),held:new Float32Array(axis?n*3:0),axis,graft:p.graft,bound:axis&&bind(axis,points),hand:fine&&marks.length?new Warp(from,points):undefined})
      yield 'work'
    }
    for(const pair of twins)for(const [a,b] of [pair,[pair[1],pair[0]]]){
      const p=this.parts.get(a),q=this.parts.get(b)
      if(p&&q){const there=new Float32Array(p.points.length);limb(p.bound!,spine(q.axis!),p.held);for(let i=0;i<there.length/2;i++){there[i*2]=p.held[i*3];there[i*2+1]=p.held[i*3+1]}p.like=onSheet(b,there)}
    }
  }
  // With the hand: `marks` says where its points are.
  hand(key:string,marks:ArrayLike<number>){const p=this.parts.get(key)!;p.hand!.place(marks,p.at);return key}
  // A finger along its axis, and at its root with the hand.
  finger(key:string,axis:Axis,marks:ArrayLike<number>){
    const p=this.parts.get(key)!
    limb(p.bound!,spine(axis),p.at);p.hand!.place(marks,p.held);graft(p.bound!,p.held,p.at,p.graft![0],p.graft![1]);return key
  }
  // As it is painted, moved by x and y. The forearm rises towards his elbow.
  stiff(key:string,x=0,y=0,z=(px:number)=>90+(px-700)/scale*.6,tips?:{x:number,y:number,from:number,to:number}){
    const {points,at}=this.parts.get(key)!
    for(let i=0;i<points.length/2;i++){const px=points[i*2],k=tips?soon(tips.from,tips.to,px):0;at[i*3]=px+x+(tips?.x??0)*k;at[i*3+1]=points[i*2+1]+y+(tips?.y??0)*k;at[i*3+2]=z(px)}
    return key
  }
  // Something straight: a point `along` of the drawing lies at x, y, and from there it runs with this turn.
  rod(key:string,along:number,mid:number,x:number,y:number,turn:number,z:(along:number)=>number){
    const {points,at}=this.parts.get(key)!,c=Math.cos(turn),s=Math.sin(turn)
    for(let i=0;i<points.length/2;i++){const a=points[i*2]-along,b=points[i*2+1]-mid;at[i*3]=x+a*c-b*s;at[i*3+1]=y+a*s+b*c;at[i*3+2]=z(points[i*2])}
    return key
  }
}

// Every pose as numbers one can count with.
type Counted={fingers:Record<Finger,Bones>,marks:Record<string,Float32Array>}
const flat=(m:Point3[])=>Float32Array.from(m.flatMap(([x,y,z])=>[x,y,z]))
const sides={left:{like:'grip',rest:'free'},right:{like:'open',rest:'open'}} as const
export const poses=Object.fromEntries((['left','right'] as const).map(side=>{
  const all=drawn.poses[side],like=all[sides[side].like],near=Object.fromEntries(fingers.map(f=>[f,bones(like[f] as unknown as Axis)]))
  return [side,Object.fromEntries(Object.entries(all).map(([name,p])=>[name,{
    fingers:Object.fromEntries(fingers.map(f=>[f,bones(p[f] as unknown as Axis,near[f])])),
    marks:Object.fromEntries(Object.entries(drawn[side].drawings).filter(([,d])=>d.marks.length).map(([d,{marks}])=>[d,flat(p[d]??marks)]))
  }]))]
})) as unknown as Record<Side,Record<string,Counted>>
const sum=(from:Float32Array,...add:[Float32Array,Float32Array,number][])=>{
  const out=Float32Array.from(from)
  for(const [a,b,k] of add)if(k)for(let i=0;i<out.length;i++)out[i]+=(b[i]-a[i])*k
  return out
}
// Through the middle one in one sweep: nothing stops there.
const sweeps=(a:Float32Array,m:Float32Array,b:Float32Array,u:number)=>a.map((v,i)=>{const c=2*m[i]-(v+b[i])/2;return (1-u)*(1-u)*v+2*u*(1-u)*c+u*u*b[i]})
const bow=(a:number,m:number,b:number,u:number)=>{const c=2*m-(a+b)/2;return (1-u)*(1-u)*a+2*u*(1-u)*c+u*u*b}

// The left one. roll: 0 he writes, 1 the palm is down and the pencil under it. lays: the
// fingers lie along it. opens: each finger for itself. dx, dy: so far the fingers push the
// point from where the arm alone would have it.
export type Left={roll:number,lays:number,opens:Record<Finger,number>,dx:number,dy:number}
// Where he has the pencil, so far from its point, and how it runs: `from` as he writes, and
// from there on seen from the arm. It turns in his fingers from across to nearly along.
export const pinched={along:272,x:273.8,y:162.6,turn:78*Math.PI/180}
const overhand=18*Math.PI/180,laid=7*Math.PI/180
export type Held={x:number,y:number,turn:number}
export const pinch=(roll:number,lays:number,from:Held=pinched):Held=>({x:bow(from.x,286,320,roll),y:bow(from.y,203,240,roll),turn:bow(from.turn,46*Math.PI/180,overhand,roll)+(laid-overhand)*lays})
export const meets=.5
// A part, how much of the other drawing's colours it has, and how much of it is there at all.
// At the moment the one drawing takes over from the other, both have half of each.
export type Shown=readonly [string,number,number?]|string
const soon=(a:number,b:number,v:number)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)}
export function left(paw:Paw,{roll,lays,opens,dx,dy}:Left,pencil?:Held&{z:(along:number)=>number}):Shown[]{
  const {write,half,grip,lay,free}=poses.left,v=Math.min(1,roll),own=1-v
  const axis=(f:Finger)=>{
    const b=v<1?sweeps(write.fingers[f],half.fingers[f],grip.fingers[f],v):grip.fingers[f],j=joints(sum(b,[grip.fingers[f],lay.fingers[f],lays],[lay.fingers[f],free.fingers[f],opens[f]]))
    // Only the tips of thumb and finger draw the circles.
    if(own&&(f==='index'||f==='thumb'))for(const [i,k] of [[2,.18],[3,.62],[4,1]]){j[i][0]+=dx*k*own;j[i][1]+=dy*k*own}
    return j
  }
  const marks=(d:string)=>v<1?sweeps(write.marks[d],half.marks[d],grip.marks[d],v):grip.marks[d],F=marks('free'),out:Shown[]=[]
  // The forearm lies over its end.
  const pen=[...(pencil?[paw.rod('pencil.pencil',16+pinched.along,84.4,pencil.x,pencil.y,pencil.turn,pencil.z)]:[]),paw.stiff('free.arm')]
  const back=()=>[paw.finger('free.ring',axis('ring'),F),paw.finger('free.middle',axis('middle'),F)]
  if(v<meets){
    const W=marks('write'),s=soon(0,.30,v),c=.5*soon(.28,meets,v)
    if(v>.05)out.push(...back())
    if(s<1)out.push(paw.stiff('write.curls',-50*s,120*s,()=>25,{x:.6*dx*own,y:.6*dy*own,from:470,to:330}))
    out.push(paw.hand('write.base',W),[paw.finger('write.index',axis('index'),W),c],...pen,paw.hand('write.ball',W))
    // The back of the hand comes over the pencil from its outline, and never as a veil. Behind
    // that fur lies on fur, with the same circles.
    if(v>0)out.push([paw.hand('free.wrist',F),0,soon(0,.15,v)],paw.hand('free.back',F),[paw.hand('free.edge',F),0,1-soon(.25,.45,v)])
    out.push([paw.finger('write.thumb',axis('thumb'),W),c])
  }else{
    const c=.5*(1-soon(meets,.72,v))
    out.push(...back(),...pen,paw.hand('free.palm',F),[paw.finger('free.index',axis('index'),F),c],[paw.finger('free.thumb',axis('thumb'),F),c])
  }
  return out
}

// The right one: from pose to pose, and how far on its way each finger is. The hand itself
// goes with the middle finger.
export type Right=readonly (readonly [pose:string,ways:Record<Finger,number>])[]
export function right(paw:Paw,way:Right):{under:string[],thumb:string}{
  const all=poses.right,axis=(f:Finger)=>joints(sum(all[way[0][0]].fingers[f],...way.slice(1).map(([p,w],i)=>[all[way[i][0]].fingers[f],all[p].fingers[f],w[f]] as [Float32Array,Float32Array,number])))
  const marks=sum(all[way[0][0]].marks.open,...way.slice(1).map(([p,w],i)=>[all[way[i][0]].marks.open,all[p].marks.open,w.middle] as [Float32Array,Float32Array,number]))
  return {under:[paw.stiff('open.arm'),paw.hand('open.palm',marks),...(['ring','middle','index'] as const).map(f=>paw.finger('open.'+f,axis(f),marks))],thumb:paw.finger('open.thumb',axis('thumb'),marks)}
}
