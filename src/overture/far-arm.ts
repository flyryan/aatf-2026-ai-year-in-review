import {emptied,guard} from './kept.ts'
import {source} from './plates.ts'
import {type C,type Point,ease,mix,paint,piece,safari,sheet,spot,tint,windowed} from './paint.ts'
import {sat} from '../stage/math.ts'
import {startTimes} from './terminals.ts'
import {whole} from '../stage/whole.ts'

// Skunky's far arm is a painted puppet. tools/overture-arm.py makes straight strips
// of its parts: the arm, the back of the paw, a finger and the thumb. The film bends
// them along the bones of every frame, so no two frames of a gesture show the same
// drawing. All positions are in the 1000 units of the desk.
// `ink` is how far from its middle the outline runs, from one end to the other.
type Strip={x:number,y:number,long:number,half:number,ink:Digit}
const Q=5,strips={
  arm:{x:0,y:180,long:226,half:36,ink:[16.6,21.2,25.5,27.6,28.5,29.5]},
  // On the sheets of inLight, which have the finger four times: from straight to folded.
  palm:{x:0,y:100,long:66,half:20,ink:[16.6,16.6]},
  thumb:{x:0,y:271,long:50,half:13,ink:[9.4,9.4]},
  finger:{x:336,y:55,long:62,half:11,ink:[9.2,9.2]}
}

// Four poses of the paw, traced from art/overture/arm-poses.webp and seen from the wrist:
// x runs back to the elbow, y down to the thumb. Each digit has the place of its root,
// three bones with their length and their direction in degrees, 0 being straight ahead and
// 90 down, and half its thickness. The palm has its upper and its lower edge, and how far
// it goes to the front.
type Digit=readonly number[]
type Hand={palm:Digit,index:Digit,middle:Digit,ring:Digit,thumb:Digit}
const flat:Hand={palm:[-16.7,17,58],
  index:[-39,-7.3,9,1,18.6,21,24.4,63,9.7],
  middle:[-37,1.5,8.5,0,15.2,23.2,22.6,68.4,9.6],
  ring:[-24,6.5,8.5,0,12.5,28.6,20.3,64.1,9.8],
  thumb:[7.3,2.1,16,60,13.2,37.3,17.1,52.1,9.8]}
const hanging:Hand={palm:[-17,17,56],
  index:[-37,-7.8,11,6,19.2,25,21,44,9.7],
  middle:[-36,-.5,11,14,13,50.6,21.6,70,9.6],
  ring:[-22,4.5,11,16,12.5,54,16.5,78,9.7],
  thumb:[7,0,16,66,11.7,52,16.2,70,9.6]}
const opening:Hand={palm:[-20,24,63],
  index:[-43,-11.4,20.8,5.8,20.8,14,23.7,21,9.9],
  middle:[-37.9,-4.5,27,37.2,12.8,72,22,112,9.8],
  ring:[-36,2,22,60,14,98,18,142,9.5],
  thumb:[-11.5,-4,24.5,28,13.1,34,14.6,38,10.1]}
const pointed:Hand={palm:[-22,26.6,69],
  index:[-43.5,-12,27,2.5,23,8.5,25.7,8.5,9.5],
  middle:[-23.9,8.3,40.8,-2,16.7,80.2,25.3,202.4,9.6],
  ring:[-14.6,11.4,40.2,4.9,14.5,75.1,30.1,205.8,9.6],
  thumb:[-22.6,-17.8,22.3,40.6,12.1,56,17,71.7,10]}
// On the way home the finger joins the others before the paw is down.
const loose:Hand={palm:[-18,20,54],
  index:[-31,-10,27,10,20,30,22,52,9.6],
  middle:[-31,-2,26,26,13,66,21,96,9.6],
  ring:[-20,3,24,34,13,76,17,112,9.6],
  thumb:[-4,-5,25,46,12.5,46,15.5,58,9.8]}
// And while the paw goes down, its fingers trail a little above it. They touch the desk last.
const trailing:Hand={palm:[-17,18,57],
  index:[-38,-8,11,-6,19.5,9,23.5,41,9.7],
  middle:[-36.5,.3,10,-3,15,12,22,48,9.6],
  ring:[-23.5,5.5,10,-1,12.5,18,19.5,47,9.8],
  thumb:[5.5,1.4,17,51,13,31,17,43,9.7]}

export type Arm={
  shoulder:Point,elbow:Point,wrist:Point
  turn:number      // of the paw: 0 lies on the desk, and up from there
  reach:number     // 0 leans on the desk, 1 is stretched out: how the light and the traces lie
  hand:Hand
}
type Name='index'|'middle'|'ring'|'thumb'
const blend=(a:Digit,b:Digit,k:number):Digit=>a.map((n,i)=>mix(n,b[i],k))
// A smooth way through a list of poses, however many numbers they have.
function through(list:readonly Digit[],k:number):Digit{
  const i=Math.min(list.length-2,Math.floor(Math.max(0,k))),u=sat(k-i)
  if(u===0)return list[i]
  const a=list[Math.max(0,i-1)],b=list[i],c=list[i+1],d=list[Math.min(list.length-1,i+2)]
  return b.map((n,j)=>{
    const p=i?(c[j]-a[j])/2:0,q=i+2<list.length?(d[j]-n)/2:0
    return n+u*(p+u*(3*(c[j]-n)-2*p-q+u*(2*(n-c[j])+p+q)))
  })
}

const out=([x,y]:Point,{wrist,turn}:Pick<Arm,'wrist'|'turn'>):Point=>
  [wrist[0]+x*Math.cos(turn)-y*Math.sin(turn),wrist[1]+x*Math.sin(turn)+y*Math.cos(turn)]
// The joints of a digit, from its root to its tip.
function joints(arm:Arm,name:Name):Point[]{
  const d=arm.hand[name],list:Point[]=[[d[0],d[1]]]
  for(let i=2;i<8;i+=2){
    const [x,y]=list[list.length-1],a=d[i+1]*Math.PI/180
    list.push([x-d[i]*Math.cos(a),y+d[i]*Math.sin(a)])
  }
  return list.map(p=>out(p,arm))
}
export const tip=(arm:Arm,name:Name='index')=>joints(arm,name)[3]

// Lay a strip along points, each with its place on the strip and its thickness. Every
// piece is two halves that meet in the middle. Each half follows its own outline, so the
// ink runs on without a step, however the arm bends or swells.
type Bit=readonly [x:number,y:number,along:number,wide:number]
type Picture=HTMLImageElement|HTMLCanvasElement
function lay(c:C,im:Picture,{x,y,long,half,ink}:Strip,bits:readonly Bit[]){
  const n=bits.length,side=(i:number):Point=>{
    const [ax,ay]=bits[Math.max(0,i-1)],[bx,by]=bits[Math.min(n-1,i+1)],[mx,my]=bits[i]
    // Halfway between the directions before and after, not between the far ends.
    const p=Math.hypot(mx-ax,my-ay)||1,q=Math.hypot(bx-mx,by-my)||1
    const u=(mx-ax)/p+(bx-mx)/q,v=(my-ay)/p+(by-my)/q,d=Math.hypot(u,v)||1
    return [-v/d,u/d]
  }
  const line=(at:number,wide:number)=>{
    const k=at/long*(ink.length-1),i=Math.min(ink.length-2,Math.floor(k))
    return mix(ink[i],ink[i+1],k-i)*wide
  }
  for(let i=n-2;i>=0;i--){
    const [ax,ay,from,wa]=bits[i],[bx,by,to,wb]=bits[i+1],step=to-from
    if(step<1e-3)continue
    const [px,py]=side(i),[qx,qy]=side(i+1),mid=(from+to)/2,ha=line(mid,wa),hb=line(mid,wb)
    const u=(bx-ax)/step,v=(by-ay)/step,k=Math.hypot(u,v)
    for(const s of [-1,1]){
      const ox=(bx+qx*hb*s-ax-px*ha*s)/step,oy=(by+qy*hb*s-ay-py*ha*s)/step
      // On the inside of a tight bend there is no way left. The piece then keeps to the middle.
      const go=(ox*u+oy*v)/k/k,tight=go<.12
      const X:Point=tight?[u*.12,v*.12]:[ox,oy]
      const lack=Math.max(0,1/Math.max(.2,go)-1)*step
      const more=Math.min(long-to,.7/Math.max(.3,Math.hypot(...X))+(tight?step*3:lack))
      c.save();c.transform(X[0],X[1],px*wa,py*wa,ax,ay)
      // Both reach a little over the middle.
      const lap=half*.2
      if(s<0)piece(c,im,x+from*Q,y-half*Q,(step+more)*Q,(half+lap)*Q,0,-half,step+more,half+lap)
      else piece(c,im,x+from*Q,y-lap*Q,(step+more)*Q,(half+lap)*Q,0,-lap,step+more,half+lap)
      c.restore()
    }
  }
}

// A digit runs straight out of the paw, where its strip fades in, and bends at two
// joints. Its round tip keeps its shape, however far the rest is stretched.
const cap=11.5
function digit(c:C,im:Picture,arm:Arm,name:Name){
  const [root,first,second,end]=joints(arm,name)
  // Folded under, a finger has its shade on the outside.
  const folded=ease(80,150,arm.hand[name][7]),fold=Math.round(3*folded)
  const strip=name==='thumb'?strips.thumb:{...strips.finger,y:strips.finger.y+116*fold}
  const wide=arm.hand[name][8]/(name==='thumb'?9.4:9.2)
  const line:Point[]=[end]
  // The more it is folded, the more its knuckles stand out.
  const near=.5+.25*folded
  const round=(a:Point,b:Point,d:Point)=>{
    const p=between(a,b,near),q=between(b,d,1-near)
    const turn=Math.abs(Math.atan2((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]),(b[0]-a[0])*(d[0]-b[0])+(b[1]-a[1])*(d[1]-b[1])))
    const n=Math.max(2,Math.ceil(turn/.13))
    for(let i=0;i<=n;i++)line.push(between(between(p,b,i/n),between(b,q,i/n),i/n))
  }
  round(end,second,first);if(near<.51)line.pop();round(second,first,root);line.push(root)
  const steps=line.map((p,i)=>i?Math.hypot(...minus(p,line[i-1])):0)
  const total=steps.reduce((a,b)=>a+b),held=cap*wide
  const bits:Bit[]=[]
  let gone=0
  line.forEach((p,i)=>{
    const before=gone;gone+=steps[i]
    if(before<held&&gone>held)bits.push([...between(line[i-1],p,(held-before)/steps[i]),cap,wide])
    bits.push([...p,gone<=held?gone/wide:cap+(gone-held)/(total-held)*(strip.long-cap),wide])
  })
  lay(c,im,strip,bits)
  if(name!=='middle'||folded<=0)return
  // Where the end of the folded finger lies on the rest of it: a short line that swells.
  const d=minus(end,second),l=Math.hypot(...d),[u,v]=[d[0]/l,d[1]/l]
  const at=(along:number,off:number):Point=>[second[0]+u*along+v*off,second[1]+v*along-u*off]
  const crease=new Path2D()
  crease.moveTo(...at(3.5,7.6));crease.quadraticCurveTo(...at(13,11.8),...at(27,7.6))
  crease.lineTo(...at(27,5.8));crease.quadraticCurveTo(...at(13,10),...at(3.5,7.6))
  c.save();c.globalAlpha*=folded;c.fillStyle='#191513';c.fill(crease);c.restore()
}

const minus=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1]]
const plus=(a:Point,b:Point):Point=>[a[0]+b[0],a[1]+b[1]]
const between=(a:Point,b:Point,k:number):Point=>[mix(a[0],b[0],k),mix(a[1],b[1],k)]

// The middle of the arm: one smooth line leaves the paw in its direction and passes the elbow.
const stops=[0,120,226]
const girth=[[1.02,1.11,1.0,.98,.97],[1.29,1.24,.95,.74,.92]]
function spine({shoulder,elbow,wrist,turn,reach}:Arm):Bit[]{
  const lower=minus(elbow,wrist),upper=minus(shoulder,elbow),across=minus(shoulder,wrist)
  const l=Math.hypot(...lower),u=Math.hypot(...upper),w=Math.hypot(...across)
  const hand:Point=[Math.cos(turn),Math.sin(turn)],bone:Point=[lower[0]/l,lower[1]/l]
  const start:Point=[l*(hand[0]+bone[0])/2,l*(hand[1]+bone[1])/2]
  const middle=(k:number):Point=>[across[0]/w*k,across[1]/w*k]
  const line=(a:Point,b:Point,p:Point,q:Point,k:number):Point=>{
    const h=k*k*(3-2*k),i=k*(1-k)**2,j=k*k*(k-1)
    return [mix(a[0],b[0],h)+i*p[0]+j*q[0],mix(a[1],b[1],h)+i*p[1]+j*q[1]]
  }
  const thick=(k:number)=>through(girth[0].map((n,i)=>[mix(n,girth[1][i],reach)]),2*k)[0]
  return Array.from({length:49},(_,i)=>{
    const k=i/24,p=k<1?line(wrist,elbow,start,middle(l),k):line(elbow,shoulder,middle(u),upper,k-1)
    return [...p,k<1?mix(stops[0],stops[1],k):mix(stops[1],stops[2],k-1),thick(k)]
  })
}
// Where a point of the strip lies: `along` it, and `off` its middle.
function on(line:readonly Bit[],along:number,off:number):Point{
  let i=1
  while(i<line.length-1&&line[i][2]<along)i++
  const [ax,ay,from,wide]=line[i-1],[bx,by,to]=line[i],k=(along-from)/(to-from)
  const u=bx-ax,v=by-ay,d=Math.hypot(u,v)
  return [mix(ax,bx,k)-v/d*off*wide,mix(ay,by,k)+u/d*off*wide]
}
// Many pieces where it bends, few where it is straight.
function pieces(line:readonly Bit[]){
  const kept=[line[0]]
  let spent=0
  for(let i=1;i<line.length-1;i++){
    const [a,b,d]=[line[i-1],line[i],line[i+1]]
    const turn=Math.atan2(d[1]-b[1],d[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0])
    spent+=Math.abs(turn)*14+Math.hypot(b[0]-a[0],b[1]-a[1])/20
    if(spent>=.8){kept.push(b);spent=0}
  }
  kept.push(line[line.length-1])
  return kept
}

// The traces on his fur: along the strip and off its middle, at rest and stretched out.
type Trace=readonly (readonly [along:number,off:number])[]
const long:readonly {rest:Trace,out:Trace}[]=[
  {rest:[[29,-5.2],[73,-18.6],[91,-13.2],[136,-15.9],[194,-17.7],[201,-22.3],[222,-22.4]],
    out:[[18,-10.4],[60,-10.6],[93,-10.8],[143,-18.6],[180,-7.2],[198,-2.2],[202,-1.8]]},
  {rest:[[46,2.1],[92,-11.1],[107,-4.2],[144,-8.4],[199,-11.3],[206,-11.1]],
    out:[[30,-6.3],[111,-6.6],[124,-8],[155,-12.9],[200,-3.8],[206,-1.9]]}]
// These two only show at rest, and the others only when the arm is out.
const near:readonly Trace[]=[[[157,-22.9],[191,-23.2]],[[181,-2.8],[195,-2.8],[203,1.3],[224,.8]]]
const wide:readonly Trace[]=[[[193,-15.6],[213,-14],[221,-3.8],[226,-4]],[[120,4.9],[150,4.4],[159,-2.7],[193,4.8],[201,14.8],[217,15.2],[226,6.5]],[[181,17.6],[156,13.2],[150,4.4]]]
function draw(c:C,line:readonly Bit[],trace:Trace,color:string,last=0){
  const at=trace.map(([s,v])=>on(line,s,v)),path=new Path2D()
  const ring=([x,y]:Point,[u,v]:Point,r:number):Point=>{
    const d=Math.hypot(u-x,v-y)||1
    path.moveTo(x+r,y);path.arc(x,y,r,0,7)
    return [x+(u-x)/d*r,y+(v-y)/d*r]
  }
  const end=at.length-1
  const start=ring(at[0],at[1],2.7),stop=last?ring(at[end],at[end-1],last):at[end]
  path.moveTo(...start)
  for(const p of at.slice(1,-1))path.lineTo(...p)
  path.lineTo(...stop)
  paint(c,path,null,1.75,color)
}
function traces(c:C,line:readonly Bit[],reach:number){
  const alpha=c.globalAlpha,few=(list:readonly Trace[],k:number)=>{
    if(k<=0)return
    c.globalAlpha=alpha*k
    for(const trace of list)draw(c,line,trace,'#777b82')
    c.globalAlpha=alpha
  }
  few(near,1-ease(.1,.5,reach));few(wide,ease(.5,.9,reach))
  long.forEach(({rest,out},i)=>draw(c,line,rest.map(([s,v],j)=>[mix(s,out[j][0],reach),mix(v,out[j][1],reach)] as const),'#a59b95',i*3.6))
}

// The paw in the light of the terminals, strongest at the fingertip. The strips are lit
// before they are bent, on a sheet of their own for each of twelve strengths.
const W=646,H=458,FW=310,FH=110
function blank(im:CanvasImageSource){
  const c=sheet(W,H),q=sheet(FW,FH)
  c.drawImage(im,0,366,330,200,0,0,330,200)
  c.drawImage(im,652,366,250,130,0,206,250,130)
  // Half of one drawing over the other: take as much away first as is laid on.
  q.drawImage(im,336,482,FW,FH,0,0,FW,FH)
  for(let i=0;i<4;i++){
    c.drawImage(im,336,366,FW,FH,336,i*116,FW,FH)
    if(!i)continue
    c.save();c.globalAlpha=i/3;c.globalCompositeOperation='source-atop'
    c.drawImage(q.canvas,336,i*116);c.restore()
  }
  // Everything inside the ink.
  const inside=sheet(W,H);inside.drawImage(c.canvas,0,0)
  inside.globalCompositeOperation='destination-in'
  for(const [x,y] of [[0,7],[0,-7],[7,0],[5,5],[5,-5]])inside.drawImage(c.canvas,x,y)
  return {c,inside:inside.canvas}
}
// Without any light, but with the finger folded.
function unlit(im:CanvasImageSource){
  const {c,inside}=blank(im)
  // Folded, a finger turns its knuckle to the light. It gets plain round shading: bright
  // on the outside of the bend, dark on the inside and towards the tip under the palm.
  const folds=sheet(W,H)
  for(let i=1;i<4;i++){
    const y=i*116
    folds.save();folds.beginPath();folds.rect(336,y,FW,FH);folds.clip();folds.globalAlpha=i/3
    folds.fillStyle='#2e2b2b';folds.fillRect(336,y,FW,FH)
    spot(folds,336+20,y+70,100,70,'#1c1a1d','#1c1a1d00')
    spot(folds,336+128,y+104,110,46,'#282526','#28252600')
    spot(folds,336+122,y+30,92,44,'#393534','#343030','#2e2b2b00')
    folds.restore()
  }
  folds.globalCompositeOperation='destination-in';folds.drawImage(inside,0,0)
  c.drawImage(folds.canvas,0,0)
  // The inside of the bend has no outline, except round the tip. There the finger lies on
  // itself, and `digit` draws the crease.
  const q=sheet(FW,FH)
  q.fillStyle=tint(q,0,72,0,98,'#0000','#000');q.fillRect(0,0,FW,FH)
  q.globalCompositeOperation='destination-in';q.fillStyle=tint(q,50,0,75,0,'#0000','#000');q.fillRect(0,0,FW,FH)
  c.globalCompositeOperation='destination-out'
  for(let i=1;i<4;i++){c.globalAlpha=i/3;c.drawImage(q.canvas,336,i*116)}
  return c.canvas
}
// What the lamp adds at full strength: his fur in its colour, a warm rim above and a fine
// cool one from the window below. Each with how much of it is taken.
type Light=readonly [HTMLCanvasElement,number]
function shine(im:CanvasImageSource,dark:HTMLCanvasElement):readonly Light[]{
  const {inside}=blank(im),body=sheet(W,H),warm=sheet(W,H),cool=sheet(W,H)
  const fall=(g:C,x:number,y:number,w:number,h:number,...colors:string[])=>{g.fillStyle=tint(g,x,0,x+w,0,...colors);g.fillRect(x,y,w,h)}
  fall(body,0,0,330,200,'#0000002c','#0000001c','#0000000a','#00000002','#0000')
  fall(body,0,206,250,130,'#00000038','#0000002c','#0000001c')
  fall(body,336,0,FW,FH,'#000000d8','#00000078','#0000003c','#0000002c','#0000002c')
  fall(warm,0,0,330,200,'#000','#000000d0','#00000080','#00000028','#0000')
  fall(warm,0,206,250,130,'#000000d0','#000000b0','#00000070')
  fall(warm,336,0,FW,FH,'#000','#000','#000','#000','#000')
  fall(cool,0,0,330,200,'#000000b0','#000000d0','#00000090','#00000020','#0000')
  fall(cool,0,206,250,130,'#000','#000000c0','#0000')
  fall(cool,336,0,FW,FH,'#0000','#00000080','#000','#000000c0','#00000060')
  for(let i=1;i<4;i++){
    const y=i*116
    fall(body,336,y,FW,FH,'#00000014','#0000002c','#00000034','#00000028','#00000028')
    fall(warm,336,y,FW,FH,'#0000','#00000040','#00000080','#00000038','#0000')
  }
  // His fur many times as bright and in the colour of the lamp.
  const g=sheet(W,H),q=sheet(W,H)
  // Opaque first, or the ends that fade out would stay dark.
  for(let i=0;i<8;i++)q.drawImage(dark,0,0)
  q.globalCompositeOperation='difference';q.fillStyle='#18161b';q.fillRect(0,0,W,H)
  q.globalCompositeOperation='destination-in';q.drawImage(inside,0,0)
  g.globalCompositeOperation='lighter';for(let i=0;i<6;i++)g.drawImage(q.canvas,0,0)
  g.globalCompositeOperation='multiply';g.fillStyle='#ffb765';g.fillRect(0,0,W,H)
  g.globalCompositeOperation='destination-in';g.drawImage(body.canvas,0,0);g.drawImage(inside,0,0)
  // The rims lie just inside the ink. For them everything inside it, without the soft ends.
  q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H)
  for(let i=0;i<8;i++)q.drawImage(inside,0,0)
  const rim=(c:C,color:string,y:number)=>{
    c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,W,H)
    c.globalCompositeOperation='destination-in';c.drawImage(inside,0,0)
    c.globalCompositeOperation='destination-out';c.drawImage(q.canvas,0,y)
    return c.canvas
  }
  return [[g.canvas,1],[rim(warm,'#ffd091',10),.85],[rim(cool,'#86b6ff',-5),.55]]
}
let dark:HTMLCanvasElement|undefined,lights:readonly Light[]|undefined,listening=false
const lit=new Map<number,HTMLCanvasElement>()
const unlight=()=>{lights=undefined;lit.clear()}
function inLight(im:CanvasImageSource,light:number){
  if(!dark){
    dark=unlit(im)
    // A lost graphics process empties them. Then they are painted again.
    if(!listening&&'addEventListener' in dark){listening=true;guard(()=>{},()=>{dark=undefined;unlight()})}
  }
  const level=Math.round(sat(light)*12)
  if(!level)return dark
  let el=lit.get(level)
  if(!el){
    lights??=shine(im,dark)
    const c=sheet(W,H)
    c.drawImage(dark,0,0);c.globalCompositeOperation='screen'
    for(const [light,k] of lights){c.globalAlpha=k*level/12;c.drawImage(light,0,0)}
    lit.set(level,el=c.canvas)
  }
  return el
}
// Everything a gesture needs, one sheet to a step, so that none is painted while he moves.
// `most` is the brightest light he gets, `width` that of the film. Whatever is there
// already takes no step.
let dot:C|undefined
emptied(()=>{dot=undefined})
export function* lamps(image:HTMLImageElement,most:number,width:number){
  if(!image.naturalWidth)return
  const im=source(image) as HTMLImageElement
  // Safari draws from smaller copies, and makes them for the first piece that needs them.
  // The inside of a tight bend squeezes them the most.
  const small=(el:Picture)=>{
    if(!safari)return
    const c=dot??=sheet(1,1),k=width/8000
    c.setTransform(k,0,0,k,0,0);c.imageSmoothingQuality='medium'
    piece(c,el,0,0,Q,Q,0,0,1,1)
  }
  if(!dark){small(inLight(im,0));small(im);yield}
  for(let i=1;i<=Math.round(most*12);i++){
    if(lit.has(i))continue
    if(!lights){lights=shine(im,inLight(im,0));yield}
    small(inLight(im,i/12));yield
  }
  lights=undefined
}
// The gesture is over. Only the sheet without light stays, for the arm at rest.
export function dim(){
  if(!lit.size&&!lights)return
  for(const el of [...lit.values(),...lights?.map(([el])=>el)??[]])el.width=el.height=0
  unlight()
}

export function drawArm(c:C,image:HTMLImageElement,arm:Arm,light=0){
  // Only keep a sheet of what was really there, or one early frame would cost him his paw.
  if(!image.naturalWidth)return
  const im=source(image) as HTMLImageElement,paw=inLight(im,light)
  c.save()
  c.imageSmoothingQuality='medium'
  const line=spine(arm)
  lay(c,im,strips.arm,pieces(line))
  traces(c,line,arm.reach)
  // The paw comes from another sheet, and with it a graphics card ends what it has painted so
  // far. Its edge would stay on the desk or on his chest as a thin line.
  whole(c)
  // The back of the paw is one stiff piece. Its edges keep their thickness, and the
  // lower one runs into the forearm.
  const [top,low,front]=arm.hand.palm,p=strips.palm,rim=5,edge=16.6-rim,over=p.half-16.6
  c.save();c.translate(...arm.wrist);c.rotate(arm.turn)
  const back=12
  const band=(from:number,to:number,y0:number,y1:number)=>
    piece(c,paw,p.x,p.y+from*Q,p.long*Q,(to-from)*Q,-front,y0,front+back,y1-y0)
  band(-edge,edge,top+rim-.2-4.5*arm.reach,low-rim+.2)
  // The upper edge falls away a little towards the finger.
  c.save();c.transform(1,-.045*arm.reach,0,1,0,-1.4*arm.reach)
  band(-p.half,-edge,top-over,top+rim);c.restore()
  const slope=Math.min(0,16.6*line[0][3]-low)/(back+30)
  c.transform(1,slope,0,1,0,slope*30)
  band(edge,p.half,low-rim,low+over)
  c.restore()
  // On the desk the near fingers lie over the far ones. The pointing one is in front.
  const order:Name[]=arm.hand.middle[5]<62?['index','middle','ring','thumb']:['ring','middle','index','thumb']
  for(const name of order)digit(c,paw,arm,name)
  c.restore()
  whole(c)
}

// The forearm and the paw lie on the desk, or the page. Then the paw takes the corner
// of the leaf. He breathes behind both. `low` is how much further down the desk begins.
export function resting(x:number,y:number,shift=0,corner=0,low=0):Arm{
  const lift=Math.sin(Math.PI*corner),down=low*(1-corner)
  return {
    shoulder:[608+x+14*corner,368+y],
    elbow:[576+8*shift+.25*x+30*corner,416+.12*y+9*corner-7*lift+.5*down],
    wrist:[513+8*shift+46*corner,436+2*shift+20*corner-14*lift+down],
    turn:-.12*lift,reach:0,hand:posed([flat,hanging],[.5*lift,.5*lift,.5*lift,.5*lift])
  }
}
function posed(list:readonly Hand[],[index,middle,ring,thumb]:readonly number[]):Hand{
  const all=(name:keyof Hand,k:number)=>through(list.map(h=>h[name]),k)
  return {
    palm:all('palm',thumb),
    index:all('index',index),middle:all('middle',middle),ring:all('ring',ring),thumb:all('thumb',thumb)
  }
}
export function deskShadow(c:C,rest:Arm,arm:Arm){
  c.save()
  const under=(a:Point,b:Point,rx:number,ry:number,x:number,y:number,strength:number)=>{
    // The higher it is, the softer, wider and further to the side its shadow gets.
    const h=Math.max(0,a[1]-b[1]),far=1+h/45
    c.save();c.globalAlpha*=strength/(1+(h/22)**1.6)
    spot(c,b[0]+x+.25*h,a[1]+y,rx*far,ry*far,'#170805','#17080500')
    c.restore()
  }
  const lie=(k:number)=>on(spine(rest),k,0),now=(k:number)=>on(spine(arm),k,0)
  under(lie(60),now(60),86,17,-22,38,.44)
  under(lie(60),now(60),58,10,-3,23,.85)
  under(rest.elbow,arm.elbow,44,11,6,36,.75)
  under(tip(rest),tip(arm),32,6.5,14,4,.85)
  under(tip(rest,'ring'),tip(arm,'ring'),27,6,16,-2,.75)
  under(tip(rest,'thumb'),tip(arm,'thumb'),20,5,9,-2,.85)
  c.restore()
}

// The painted point, with the shoulder it was painted for.
const from:Point=[609,368]
const aim={elbow:[512,358],wrist:[421,308],turn:.55,tip:[321.5,243]} as const
const swung=([x,y]:Point,a:number):Point=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
// The arm stretched out towards `target`. `length` is how far the arm gets, 1 being as painted.
// With `touch` the fingertip ends at `end`. `lift` raises the arm, and the paw dips as much.
// The arm swings about the shoulder, and the paw makes up for the rest with a few degrees.
export function pointing(shoulder:Point,target:Point,length:number,touch=0,lift=0,end=target):Arm{
  const elbow=minus(aim.elbow as unknown as Point,from),wrist=minus(aim.wrist as unknown as Point,from)
  let finger=minus(aim.tip as unknown as Point,aim.wrist as unknown as Point)
  const to=minus(end,shoulder),d=Math.hypot(...to)
  // Touching: how long must the arm be, and which way does it go?
  // At the touch the paw hangs a touch lower than the arm, clear of the glass.
  const droop=-.07*touch
  finger=swung(finger,droop)
  const a=wrist[0]**2+wrist[1]**2,b=wrist[0]*finger[0]+wrist[1]*finger[1],e=finger[0]**2+finger[1]**2-d*d
  const near=(-b+Math.sqrt(Math.max(0,b*b-a*e)))/a
  const long=mix(length,near,touch)
  const far=plus([wrist[0]*long,wrist[1]*long],finger)
  const exact=Math.atan2(to[1],to[0])-Math.atan2(far[1],far[0])
  // Pointing: half the way from the shoulder, half from the wrist, until the finger is in line.
  const place=(both:number)=>{
    const bend=Math.max(-.12,Math.min(.12,both/2))-lift,swing=both-bend
    const w=plus(shoulder,swung([wrist[0]*long,wrist[1]*long],swing))
    return {swing,bend,at:plus(w,swung(finger,both))}
  }
  let low=-1,high=1.2
  for(let i=0;i<20;i++){
    const both=(low+high)/2,{at:[x,y]}=place(both)
    if(Math.atan2(y-target[1],x-target[0])-.4>both)low=both
    else high=both
  }
  const best=place(low),bend=mix(best.bend,0,touch)+droop,swing=mix(best.swing,exact,touch)
  const w=plus(shoulder,swung([wrist[0]*long,wrist[1]*long],swing))
  const el=plus(shoulder,swung([elbow[0]*long,elbow[1]*long+42*(1-long)],swing))
  return {shoulder,elbow:el,wrist:w,turn:aim.turn+swing+bend,reach:1,hand:pointed}
}

// From the desk to the point and home again. `k` runs from 0 to 1, each part at its own
// time: the elbow goes first, the wrist follows, and the fingers come last.
type Way={hands:readonly Hand[],elbow:readonly Point[],wrist:readonly Point[],turn:readonly number[]}
const upward:Way={hands:[flat,hanging,opening,pointed],elbow:[[566,397],[535,377]],wrist:[[507,368],[473,317]],turn:[-.12,.3]}
const homeward:Way={hands:[flat,trailing,loose,pointed],elbow:[[574,412],[548,398]],wrist:[[506,404],[468,347]],turn:[.02,.24]}
export function gesture(rest:Arm,to:Arm,k:(late:number)=>number,home:boolean):Arm{
  const way=home?homeward:upward
  const moved=(name:'elbow'|'wrist',late:number):Point=>{
    // The two painted poses in between follow the body, and the arm's aim.
    const s=minus(rest.shoulder,from),shift=minus(to[name],aim[name] as unknown as Point)
    const via=way[name].map((p,i)=>plus(p,[mix(.3*s[0],shift[0],i*.6),mix(.3*s[1],shift[1],i*.6)] as Point))
    return through([rest[name],...via,to[name]],3*k(late)) as unknown as Point
  }
  const turn=through([[rest.turn],...way.turn.map((n,i)=>[n+(to.turn-aim.turn)*i*.6]),[to.turn]],3*k(.025))[0]
  const late=home?[.09,.1,.11,.06]:[.075,.05,.04,.03]
  return {
    shoulder:rest.shoulder,elbow:moved('elbow',-.045),wrist:moved('wrist',0),turn,
    reach:ease(0,1,k(0)),hand:posed(way.hands,late.map(n=>3*k(n)))
  }
}

// He follows the terminals with his finger, held well back from the row. He reaches
// out only once, and the last one lights as the tip touches its edge.
const beats=startTimes.slice(1)
export function counting(rest:Arm,t:number,tile:(i:number)=>Point):{arm:Arm,light:number}{
  if(t<7.35||t>11.95)return {arm:rest,light:0}
  const home=t>10.42
  const way=(late:number)=>home?1-ease(10.44,11.76,t-late):ease(7.44,8.17,t-late)
  // How many of the terminals are on that light while his arm is up.
  const on=beats.reduce((n,at)=>n+ease(at-.095,at+.084,t),0),last=beats[3]
  // The aim glides along the row. A push with every beat looked like a tap on the
  // fifth each time, because that is where the finger ends.
  const touch=ease(last-.36,last-.04,t),n=1+2*ease(beats[0],last-.3,t)+touch
  // Before he reaches out he draws back a little, and at the end he lets go before he sinks.
  const back=windowed(t,last-.62,last-.38,last-.36,last-.1),off=ease(last+.2,last+.44,t)
  const to=(n:number)=>{
    const i=Math.min(3,Math.floor(n)),[x,y]=between(tile(i),tile(i+1),sat(n-i))
    // The further the terminal, the more the finger points over its middle.
    return [x,y-8-4.5*(4-n)] as Point
  }
  // His shoulder rises with the arm.
  const shoulder=plus(rest.shoulder,[0,-(13+13*(1-ease(2,4,n)))*way(-.05)])
  const length=.775-.023*(n-1)-.032*back
  const point=pointing(shoulder,to(n),length,touch,.03*(1-touch),plus(to(4),[9*off,1.5*off]))
  // Every terminal that is on lights his paw a little more, and the last one,
  // right at the fingertip, the most.
  const light=(.6+.07*on+.12*ease(3,4,on)*(1-ease(10.4,10.9,t)))*way(.05)**1.5
  return {arm:{...gesture(rest,point,way,home),shoulder},light:Math.min(1,light)}
}
