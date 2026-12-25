import {type C,type Point,ease,mix,sheet} from '../../overture/paint.ts'
import {rand,sat} from '../../stage/math.ts'
import {cues,taps} from './times.ts'
import {dotSize,dots,size} from './page.ts'
import {type Paws,arm,leftRuns,rightRuns,sized} from './arms.ts'
import {type Finger,type Left,type Right,holds,pinch,pinched,scale} from './paws.ts'
import {above3,held,high,on,sweep} from './leaf.ts'
import {circle,turns} from './wax.ts'
import {emptied} from '../../overture/kept.ts'

// Two paws, and each is an actor. The right one takes last year's leaf by its edge,
// carries it over the fold, rubs it flat and then holds the pad for him. The left one
// writes: it goes to the place where a word stood a year ago, sets the point down and does
// not write. It comes off again. Then three dots, drawn in small circles. It lays the
// pencil on the open leaf and leaves.
//
// He sits square in front of the pad, as at 0:28, so both arms come from below and one
// sees the backs of his paws.
// `at`, `angle`: where the left arm is held and how its forearm runs; pencil: its point and
// how it runs, from the point to its end. lift: how high all of it is, 0 to 1.
// how: what his fingers do.
export type Hand={held:'write'|'swing'|'lay'|'free',at:Point,angle:number,tip:Point,pencil:number,lift:number,how:Left}
const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
const degree=Math.PI/180
// From a point of an arm's painting to another one, on the page.
const off=([x,y]:Point,dx:number,dy:number,turn:number,phone:boolean):Point=>{const k=sized(phone)/scale,s=Math.sin(turn),c=Math.cos(turn);return [x+(dx*c-dy*s)*k,y+(dx*s+dy*c)*k]}
// The other way round: how a point of the page is seen from there, in pixels of the painting.
const seen=([x,y]:Point,[X,Y]:Point,turn:number,phone:boolean):Point=>{const k=sized(phone)/scale,s=Math.sin(turn),c=Math.cos(turn);return [((x-X)*c+(y-Y)*s)/k,((y-Y)*c-(x-X)*s)/k]}
// The pencil in the writing paw runs across the forearm, and he has it here, seen from
// where the arm is held.
const {along,turn:across}=pinched,[X,Y]=holds('left'),spot=[pinched.x-X,pinched.y-Y] as const
// Then the writing grip turns into the one from above, and the pencil in it; the fingers lie
// down along it; and as it lies, they open one after the other, the thumb first.
const rolls=(t:number)=>ease(lays,lays+.34,t),settles=(t:number)=>ease(lays+.30,laid-.11,t)
const still={index:0,middle:0,ring:0,thumb:0}
const opening:Record<Finger,readonly [number,number]>={thumb:[-.02,.16],index:[.01,.20],middle:[.04,.24],ring:[.07,.27]}
const each=(ways:Record<Finger,readonly [number,number]>,from:number,t:number)=>Object.fromEntries(Object.entries(ways).map(([f,[a,b]])=>[f,ease(from+a,from+b,t)])) as Record<Finger,number>
// Up fast off the wood, slower at the top, down with its weight.
const bounce=(u:number)=>{const v=sat(u)**.82;return 4*v*(1-v)}
const [paper]=cues.paper,[lifts]=cues.lifts,[lays,laid]=cues.laid,[comes,gone]=cues.paws.left

// How high the pencil is off the wood on its beat, 0 to about 1. Before the
// first beat he holds it up and waits, and while he moves on his stool too.
export function tapping(t:number){
  if(t<taps[0])return .55*ease(taps[0],taps[0]-.13,t)+.03*Math.sin(t*2)
  const i=taps.findLastIndex(x=>x<=t+1e-9),from=taps[i],to=taps[i+1]??from+.4
  if(to-from>1){
    const up=ease(from,from+.3,t)*(1-ease(to-.14,to,t)**1.6)
    return .5*up+.03*Math.sin(t*2)*up
  }
  return (.62+.3*rand(i*3.3))*bounce((t-from)/(to-from))
}
// How much of a dot is there: the ring round it first, then he fills it from there.
export function grown(i:number,t:number){
  const [from,to]=cues.circles[i],ring=1/turns(i),s=t-from
  return s<=0?0:t>=to?1:s<cues.ring?ring*s/cues.ring:ring+(1-ring)*(s-cues.ring)/(to-from-cues.ring)
}
// Where the point is then, from the dot's middle, in radii.
const round=(i:number,share:number)=>circle(i,1-share)
// The pencil when it lies on the open leaf beside the fold: its point, its angle and its
// length. The point is up, and it leans to the right a little.
export const lying=(phone:boolean)=>phone?{x:-55,y:175,angle:1.658,long:233}:{x:-66,y:100,angle:1.658,long:249}
// What he does with the point while he writes. rest: where it would be if only the arm
// moved. What is left between the two his fingers do. tilt: of arm and pencil together.
type Stroke={tip:Point,rest:Point,lift:number,tilt:number}
// Of each small circle the fingers make this much, and the wrist the rest.
const fingers=.66
// The point comes off the last dot.
function lifted(t:number,phone:boolean):Stroke{
  const to=cues.circles[2][1],[x,y]=dots(phone)[2],[cx,cy]=round(2,1),r=dotSize(phone),k=phone?.8:1,up=ease(to,to+.2,t),tip:Point=[x+cx*r-4*up*k,y+cy*r-5*up*k],f=fingers*r*(1-up)
  return {tip,rest:[tip[0]-cx*f,tip[1]-cy*f],lift:.34*up,tilt:.02*cx*(1-up)-.05*up}
}
function stroke(t:number,phone:boolean):Stroke{
  const places=dots(phone),k=phone?.8:1,r=dotSize(phone),f=fingers*r,[first]=cues.dots,far:Point=phone?[-120,460]:[-150,330]
  // The place on the line, a hair before the first letter.
  const start:Point=[places[0][0]-4*k,places[0][1]-1*k]
  if(t<paper){
    // Up from below, to the empty place. There it stops for a moment before it trusts
    // the paper.
    const u=ease(comes,paper-.12,t),land=ease(paper-.2,paper,t),tip:Point=[start[0]+far[0]*(1-u),start[1]+far[1]*(1-u)-12*Math.sin(Math.PI*u)]
    return {tip,rest:tip,lift:.42*(1-land**1.6),tilt:-.06*Math.sin(Math.PI*u)}
  }
  if(t<lifts){
    // The point stands on the paper. The wrist leans into the first stroke, and
    // nothing comes.
    const s=t-paper,lean=ease(.10,.34,s)*(1-ease(.42,.6,s))
    return {tip:start,rest:[start[0]+2.6*lean*k,start[1]-1.2*lean*k],lift:0,tilt:.030*lean+.004*Math.sin(t*9)*ease(.2,.4,s)*(1-ease(.42,.6,s))}
  }
  if(t<first){
    const go=ease(lifts,lifts+.35,t),land=ease(first-.34,first,t),[cx,cy]=round(0,0)
    const wander:Point=[places[0][0]+5*Math.sin(t*2.3)*k,places[0][1]-5*k],tip=lerp(lerp(start,wander,go),[places[0][0]+cx*r,places[0][1]+cy*r],land)
    return {tip,rest:[tip[0]-cx*f*land,tip[1]-cy*f*land],lift:.34*go*(1-land*land),tilt:(.03*Math.sin(t*1.3)-.05)*go*(1-land)+.02*cx*land}
  }
  // Three dots. Between two of them the pencil tips up and down again.
  for(const [i,at] of cues.dots.entries()){
    const next=cues.dots[i+1],[,to]=cues.circles[i]
    if(next!==undefined&&t>=next)continue
    const [x,y]=places[i],[cx,cy]=round(i,grown(i,t)),tip:Point=[x+cx*r,y+cy*r],rest:Point=[tip[0]-cx*f,tip[1]-cy*f]
    if(t<=to)return {tip,rest,lift:0,tilt:.02*cx*ease(0,.1,t-at)+.02*(1-ease(0,.1,t-at))*round(i,0)[0]}
    if(next!==undefined){
      const v=(t-to)/(next-to),[nx,ny]=round(i+1,0),[X,Y]=places[i+1],land=ease(.66,1,v),up=ease(0,.30,v)*(1-land*land),go=ease(.22,.78,v)
      return {tip:lerp(tip,[X+nx*r,Y+ny*r],go),rest:lerp(rest,[X+nx*(r-f),Y+ny*(r-f)],go),lift:.34*up,tilt:.02*cx*(1-ease(0,.2,v))+.02*nx*land-.17*up}
    }
    break
  }
  return lifted(t,phone)
}
// The left arm, with the pencil until it lies there.
export function hand(t:number,phone:boolean):Hand|undefined{
  if(t<=comes||t>=gone)return
  const {tip,rest,lift,tilt}=stroke(Math.min(t,lays+.1),phone),angle=leftRuns(rest,phone)+tilt,slant=angle+across
  // The arm goes with `rest`, and the pencil from its point through his fingers: what is
  // between the two they do.
  const at=off(off(rest,along,0,slant,phone),-spot[0],-spot[1],angle,phone),[tx,ty]=seen(tip,at,angle,phone),runs=Math.atan2(spot[1]-ty,spot[0]-tx)
  const from={x:tx+along*Math.cos(runs),y:ty+along*Math.sin(runs),turn:runs},how={roll:rolls(t),lays:settles(t),opens:each(opening,laid,t),dx:from.x-spot[0],dy:from.y-spot[1]}
  if(t<lays)return {held:'write',at,angle,tip,pencil:angle+runs,lift,how}
  // Back to his left, onto the open leaf. On the way the pencil turns in his fingers until
  // it lies along the fold under his palm.
  const k=phone?.8:1,to=lying(phone),ends=to.angle-7*degree,goal=off([to.x,to.y],along,0,to.angle,phone)
  if(t<laid){
    const u=ease(lays,laid-.05,t),by:Point=[mix(at[0],goal[0],.70),at[1]+24*k],now=lerp(lerp(at,by,u),lerp(by,goal,u),u),a=mix(angle,ends,ease(.1,1,u))
    const up=mix(lift*(1-u),.55,Math.sin(Math.PI*u))*(1-ease(laid-.20,laid,t)**1.5)
    const p=pinch(how.roll,how.lays,{x:from.x+X,y:from.y+Y,turn:runs}),x=p.x-X-along*Math.cos(p.turn),y=p.y-Y-along*Math.sin(p.turn)
    return {held:how.roll<.5?'write':how.lays<.5?'swing':'lay',at:now,angle:a,tip:off(now,x,y,a,phone),pencil:a+p.turn,lift:up,how}
  }
  // His fingers open, and the arm goes up a little and back to himself along its own forearm.
  const go=ease(laid+.05,gone,t)**1.3*(phone?640:480)
  return {held:'free',at:[goal[0]+go*Math.cos(ends),goal[1]+go*Math.sin(ends)],angle:ends,tip:[to.x,to.y],pencil:to.angle,lift:.30*ease(laid,laid+.2,t),how}
}
// The right arm. `at`: the point between thumb and finger, as one sees it from above; `z`:
// how high it is. thumb: it has the leaf between thumb and fingers, the thumb on the
// print and all the rest behind the paper. Else all of the paw is on top.
// `on`: while the leaf moves, where on it that point is: how far from the fold, and which row.
// way: what his fingers do, from pose to pose; name: the pose they are in or nearest to.
type Does='take'|'carry'|'open'|'smooth'|'rest'
export type Other={name:Does,at:Point,z:number,near:number,thumb?:true,on?:Point,way:Right}
// He closes them on the edge. As the leaf stands the thumb lets go first, and one finger
// after the other comes round onto its back. While he takes it down they spread until the
// whole paw lies flat on the paper; there they stay, and later he lets them go loose. At
// the end they lift off and begin to close.
const same=(a:number,b:number):Record<Finger,readonly [number,number]>=>({thumb:[a,b],index:[a,b],middle:[a,b],ring:[a,b]})
const {takes:grabs,upright:lets}=cues.leaf,[,rubbed]=cues.leaf.smooths,[,goes]=cues.paws.holds
const does:readonly (readonly [Does,number,Record<Finger,readonly [number,number]>])[]=[
  ['carry',grabs,{thumb:[-.13,.02],index:[-.16,.02],middle:[-.18,.02],ring:[-.20,.02]}],
  ['open',lets,{thumb:[-.12,.10],index:[-.08,.16],middle:[-.05,.19],ring:[-.02,.22]}],
  ['smooth',lets,{thumb:[.46,.80],index:[.42,.76],middle:[.45,.79],ring:[.49,.83]}],
  ['rest',rubbed,{thumb:[.05,.40],index:[.08,.42],middle:[.10,.45],ring:[.13,.48]}],
  ['take',goes,{...same(0,.36),index:[.03,.40]}]]
export function fingersOf(t:number):{way:Right,name:Does}{
  const way:[string,Record<Finger,number>][]=[['take',{...still}]];let name:Does='take'
  for(const [pose,from,when] of does){
    const u=each(when,from,t);if(pose==='take')for(const f in u)u[f as Finger]*=.6
    if(u.index>0||u.ring>0||u.middle>0||u.thumb>0)way.push([pose,u])
    if(u.middle>=.5&&pose!=='take')name=pose
  }
  return {way,name}
}
// On the pad's lower edge, right of the dots: the corner is out of the picture by then.
export const rests=(phone:boolean):Point=>phone?[200,562]:[520,409]
// How far it still is from the fold on its way down, as a part of the whole leaf.
const slides=[[0,1],[.15,.58],[.32,.21],[.58,.06],[1,0]] as const
const rubs=(phone:boolean):Point[]=>{const [,H]=size(phone);return phone?[[-32,H*.94],[-27,H*.78]]:[[-36,H*.95],[-30,H*.76]]}
export function other(t:number,phone:boolean,eye:Point=[size(phone)[0]/2,size(phone)[1]/2]):Other|undefined{
  const [,H]=size(phone),{takes,lift,upright,smooths:[rub,ends]}=cues.leaf,[from,to]=cues.paws.right,[holds,leaves]=cues.paws.holds,place=rests(phone)
  if(t<=from||t>=to)return
  // The camera is nearer to a paw that is up, and so are we: half of that is enough.
  const {way,name}=fingersOf(t),[x,y]=held(phone),near=(z:number)=>1+.5*(high(phone)/(high(phone)-z)-1),runs=rightRuns(t,phone),[a,b]=rubs(phone)
  if(t<lift){
    // Up from below, straight along its own forearm, to the edge of the paper. Half open,
    // and then the thumb is on it and two fingers under it.
    const u=ease(from,takes,t),away=(1-u)*H*(phone?.72:1.05),z=26*Math.sin(Math.PI*u)
    return {way,name,thumb:true,at:above3([x+away*Math.cos(runs),y+away*Math.sin(runs),z],eye,phone),z,near:near(z)}
  }
  if(t<upright){
    // It has the leaf by its edge, and the leaf goes where it goes.
    // Its fingers are behind the paper until one sees that edge on, and then on its back.
    const p=on(t,x,y,phone),at=above3(p,eye,phone),front=at[0]>above3(on(t,x-24,y,phone),eye,phone)[0]
    return {way,name,...front&&{thumb:true},at,z:p[2],near:near(p[2]),on:[x,y]}
  }
  if(t<rub){
    // The open paw lies on its blank back now and takes it down. It slides from the edge
    // to the fold first, for there it can press: so it stays in the picture.
    const u=ease(upright,rub,t),s=x*sweep(slides,sat((t-upright)/(rub-upright)))-a[0]*u,row=mix(y,a[1],u),p=on(t,s,row,phone)
    return {way,name,at:above3(p,eye,phone),z:p[2],near:near(p[2]),on:[s,row]}
  }
  // Flat, and once along the fold.
  if(t<ends)return {way,name,at:lerp(a,b,ease(rub,ends,t)),z:0,near:1}
  // To the pad's lower edge, and there it lies. Then it goes down out of the picture.
  const u=ease(ends,holds,t),away=ease(leaves,to,t)**1.4*H*(phone?.66:.95),z=34*Math.sin(Math.PI*u)+26*ease(leaves,leaves+.2,t)
  return {way,name,at:[mix(b[0],place[0],u)+away*Math.cos(runs),mix(b[1],place[1],u)+away*Math.sin(runs)],z,near:near(z)}
}
// How the right one is now, for the card.
export const setOther=(paws:Paws,t:number,{way,at,z,near}:Other,phone:boolean)=>paws.right(way,{at,turn:rightRuns(t,phone),z,near},phone)
// And the left one. What is up comes nearer, all of it round one point. The pencil stands
// on its point as he writes, and later it lies.
export function setHand(paws:Paws,{held,at,angle,tip,pencil,lift,how}:Hand,phone:boolean){
  const z=60*sat(lift),[x,y]=seen(tip,at,angle,phone),steep=mix(.42,.05,how.roll),low=mix(2,8,how.lays)
  paws.left(how,held==='free'?undefined:{x:X+x+along*Math.cos(pencil-angle),y:Y+y+along*Math.sin(pencil-angle),turn:pencil-angle,z:px=>low+Math.max(0,px-16)/scale*steep},{at:[at[0],at[1]-8*lift],turn:angle,z,near:1+z/1200},phone)
}
// The pencil on the open leaf, with its shadow, for whoever paints this desk again.
export function lies(c:C,art:Record<string,HTMLImageElement>,phone:boolean){
  const {x,y,angle}=lying(phone);arm(c,art,'arm-pencil',[x,y],angle,phone,0)
}
// It lies there from the moment his paw lets go. The pencil as it stays there, in one
// picture for each format, as fine as the page beside it.
const left=new Map<boolean,HTMLCanvasElement>(),fine=3
const around=(phone:boolean)=>phone?{x:-120,y:140,w:110,h:310}:{x:-140,y:62,w:120,h:330}
export const forgetLeft=()=>left.clear()
emptied(forgetLeft)
export function prepareLeft(art:Record<string,HTMLImageElement>,phone:boolean){
  const {x,y,w,h}=around(phone),c=sheet(w*fine,h*fine)
  c.imageSmoothingQuality='high';c.scale(fine,fine);c.translate(-x,-y)
  lies(c,art,phone)
  left.set(phone,c.canvas);return c.canvas
}
export function drawLeft(c:C,art:Record<string,HTMLImageElement>,phone:boolean){
  const {x,y,w,h}=around(phone);c.drawImage(left.get(phone)??prepareLeft(art,phone),x,y,w,h)
}
