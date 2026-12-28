// The little game on the television is the actual course the camera
// enters. Use one world space for the ball, putter, rails, rim and flag.
import {type C,type Point,type Art,line,tint,oval,pen,brass,spot,dissolve,sheet,
  mix,track,TAU,rand,mod,halo,sparkle,foley,ease,pulse,sat,paint} from './stage.ts'
import {emptied} from '../../overture/kept.ts'

const startX=-.27,bankZ=4.16,cupZ=8.88,r=.112,edge=1.5
const slope=(edge-r-startX)/bankZ
const cupX=edge-r-slope*(cupZ-bankZ),cupR=.186

// Constant rolling resistance on both sides of the collision. The rail
// reverses the normal component of velocity at one ball radius from it.
// Solve the two distance constraints rather than easing into the rail.
export function roll(t:number){
  const a=foley.bank-foley.strike,b=foley.cup-foley.strike
  const drag=2*(bankZ/a-cupZ/b)/(b-a)
  const speed=bankZ/a+.5*drag*a
  const dt=Math.max(0,Math.min(t-foley.strike,b))
  const z=dt*(speed-.5*drag*dt)
  const forward=z<=bankZ
  const x=forward?startX+slope*z:edge-r-slope*(z-bankZ)
  const drop=Math.max(0,t-foley.cup+.099)
  return {x,z,y:r-8.7*drop*drop,r,forward,edge,bankZ,cupX,cupZ,cupR,
    rolling:z*Math.hypot(1,slope)/r,after:Math.max(0,z-bankZ)*Math.hypot(1,slope)/r}
}

export function viewOfCourse(t:number){
  const b=roll(t)
  const x=track(t,[[314,.08],[318.5,.034,-.012],[319.4,.047,.29],
    [320.54,.812,.04],[321.53,.53,-.589],[322.93,cupX+.061,-.32],[323.54,cupX]])
  const height=track(t,[[314,2.895],[318.56,2.77,-.067],[319.62,1.53,-.2],
    [320.74,1.74,.36],[321.75,1.98,-.21],[323.06,1.13,-.52],[323.91,.908]])
  const setback=track(t,[[314,5.12],[318.56,4.823,-.148],[319.49,3.08,-.53],
    [320.72,2.71,-.3],[321.93,2.151,-.54],[323.49,.612,-2.22],[324.04,.004]])
  const z=b.z-setback
  const pitch=track(t,[[314,.208],[318.44,.207],[319.33,.226,.054],[320.6,.306,.113],
    [321.89,.477,.29],[322.91,.727,.37],[323.41,.988,1.07],[324.07,Math.PI/2]])
  const f=track(t,[[314,537],[318.6,548],[319.52,714,15],[321.86,709],[324.02,558]])
  const co=Math.cos(pitch),si=Math.sin(pitch)
  function project(u:number,v:number,d:number){
    const near=height-v,away=d-z
    const s=f/Math.max(.116,away*co+near*si)
    const p:Point=[(u-x)*s,(near*co-away*si)*s]
    return {p,s}
  }
  // The same without the scale. Thousands of corners a picture ask for nothing else.
  function pt(u:number,v:number,d:number):Point{
    const near=height-v,away=d-z
    const s=f/Math.max(.116,away*co+near*si)
    return [(u-x)*s,(near*co-away*si)*s]
  }
  return {x,height,z,pt,project,b,f,pitch}
}
type View=ReturnType<typeof viewOfCourse>

// World-space circle. Its apparent shape changes with elevation, rather
// than remaining an oval as the camera dives nearly straight down.
function circle(v:View,x:number,h:number,z:number,r:number){
  const points:Point[]=[]
  for(let i=0;i<56;i++){
    const a=TAU*i/56
    points.push(v.pt(x+Math.sin(a)*r,h,z+Math.cos(a)*r))
  }
  return points
}

// The sea lies this far under the green. The far coast is painted. All of
// the water and land in front of it is laid out in the ball's own world, so
// one camera moves the lot.
export const sea=-2.69,millZ=11.114,millX=1.54
// The headland was painted 1600 units wide. The mill's sill is at 965,393.
const grain=4.46*2.59/1600,sillX=965,sillY=393
export const shoreX=(x:number)=>millX+(x-sillX)*grain
export const shoreY=(y:number)=>(sillY-y)*grain
// Where its rocks stop, left to right.
export const foot:Point[]=[[64,678],[132,686],[176,681],[192,700],[264,700],[292,707],[316,700],[328,731],
  [396,739],[452,738],[500,728],[504,750],[552,758],[596,754],[612,763],[648,765],[692,756],[728,760],
  [756,753],[768,740],[812,736],[856,746],[888,744],[908,753],[968,763],[1008,753],[1092,760],[1112,751],
  [1144,742],[1204,738],[1212,714],[1276,714],[1316,708],[1328,690],[1404,696],[1460,689],[1468,674],[1536,667]]
function footAt(x:number){
  for(let i=1;i<foot.length;i++)if(x<=foot[i][0]){
    const [a,b]=foot[i-1],[u,v]=foot[i]
    return mix(b,v,sat((x-a)/(u-a)))
  }
  return foot[foot.length-1][1]
}
const trace=(c:C,points:Point[],k:number,dy=0)=>{
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x*k,(y+dy)*k):c.moveTo(x*k,(y+dy)*k))
}
type Shore={key:unknown,wet:HTMLCanvasElement,mirror:HTMLCanvasElement,vista:HTMLCanvasElement,turf:HTMLCanvasElement}
let shore:Shore|undefined
emptied(()=>{shore=undefined})
const px=.72,vp=1.28
// Prints made once from the two paintings, during the scene before.
const printed=(a:Art)=>!!shore&&shore.key===a.headland
export function* prepareCourse(a:Art){
  if(printed(a))return
  // The grass and the edge of the neck are drawn from numbers that are always the same.
  turf();yield
  for(const d of [-1,1]){
    for(let i=Math.floor((nearby-2)/.09);.09*i<distant+.1;i++)if(!brinks[d].has(i))brinks[d].set(i,brink(.09*i,d))
    yield
  }
  const made=yield* printing(a)
  if(!printed(a))shore=made
}
function prints(a:Art){
  for(const _ of prepareCourse(a));
  return shore!
}
function* printing(a:Art):Generator<void,Shore>{
  // The rock is dark and slick as high as the swell climbs it.
  const wet=sheet(1600*px,900*px)
  wet.drawImage(a.headland,0,0,1600*px,900*px)
  wet.globalCompositeOperation='source-atop'
  wet.lineJoin='round'
  for(const [w,ink] of [[92,'#12323c24'],[64,'#12323c30'],[42,'#0c2a3548'],[22,'#08222c5c']] as const){
    trace(wet,foot,px);wet.lineWidth=w*px;wet.strokeStyle=ink;wet.stroke()
  }
  yield
  // Its reflection hangs from the same edge, column by column.
  const mirror=sheet(1600*px,1010*px)
  mirror.lineJoin='round'
  for(let x=60;x<1540;x+=2){
    if(x%370===0)yield
    const y=footAt(x),h=176
    mirror.save()
    mirror.translate(0,2*y*px);mirror.scale(1,-1)
    mirror.drawImage(wet.canvas,x*px,(y-h)*px,2*px+.5,h*px,x*px,(y-h)*px,2*px+.5,h*px)
    mirror.restore()
    mirror.globalCompositeOperation='destination-out'
    mirror.fillStyle=tint(mirror,0,y*px,0,(y+h)*px,'#00000000','#0000001c','#00000070','#000000ff')
    mirror.fillRect(x*px,y*px,2*px+.5,h*px+1)
    mirror.globalCompositeOperation='source-over'
  }
  mirror.globalCompositeOperation='source-atop'
  mirror.fillStyle='#17485640';mirror.fillRect(0,0,1600*px,1010*px)
  mirror.globalCompositeOperation='destination-over'
  for(const [w,ink] of [[118,'#0a313d1a'],[84,'#0a313d26'],[54,'#0a313d3a'],[28,'#06283468']] as const){
    trace(mirror,foot,px,6);mirror.lineWidth=w*px;mirror.strokeStyle=ink;mirror.stroke()
  }
  yield
  // Everything beyond the course: the sky, islands, and both arms of the
  // bay. Below the far shoreline the painting stops and the water begins.
  const vista=sheet(1600*vp,560*vp)
  vista.scale(vp,vp)
  vista.drawImage(a.links,0,0,1600,900)
  // Carry the bay's own cliffs along the foot of the right-hand hill.
  const cliff=sheet(290*vp,90*vp)
  cliff.scale(vp,vp)
  cliff.translate(290,0);cliff.scale(-1,1);cliff.drawImage(a.links,-132,-452,1600,900)
  cliff.setTransform(1,0,0,1,0,0);cliff.globalCompositeOperation='destination-in'
  cliff.fillStyle=tint(cliff,0,0,0,26*vp,'#0000','#000');cliff.fillRect(0,0,290*vp,90*vp)
  cliff.fillStyle=tint(cliff,9*vp,0,58*vp,0,'#0000','#000');cliff.fillRect(0,0,290*vp,90*vp)
  vista.drawImage(cliff.canvas,1168,450,290,90)
  vista.globalCompositeOperation='destination-out'
  vista.lineJoin='round'
  const coast:Point[]=[[-9,552],[130,538],[200,536],[300,512],[420,503],[600,493],[1094,491],[1158,494],[1192,502],[1290,510],[1390,533],[1460,537],[1610,545]]
  vista.beginPath();coast.forEach(p=>vista.lineTo(...p));vista.lineTo(1610,570);vista.lineTo(-9,570);vista.fill()
  // The open water has no edge. It passes into the painting by degrees.
  vista.fillStyle=tint(vista,0,453,0,491,'#0000','#000000b8','#000')
  vista.beginPath();for(const p of [[430,453],[1121,453],[1094,492],[430,506]])vista.lineTo(p[0],p[1])
  vista.fill()
  vista.globalCompositeOperation='source-over'
  const strand=coast.filter(([x])=>x>1090)
  for(let i=1;i<=9;i++){
    trace(vista,strand,1,i*.62);vista.lineWidth=i*1.5;vista.strokeStyle='#1d4e5c12';vista.stroke()
  }
  for(let i=0;i<120;i++){
    const x=1092+rand(i*7)*500,n=strand.findIndex(p=>p[0]>x),[a,b]=[strand[Math.max(0,n-1)],strand[Math.max(1,n)]]
    const y=mix(a[1],b[1],sat((x-a[0])/(b[0]-a[0])))+.6+rand(i*3)**4*8
    oval(vista,x,y,3+13*rand(i*5)**2,.3+.45*rand(i*11),i%3?'#fbf7e88c':'#fffdf3d8',.06)
  }
  yield
  // Four mirrored panes of the painted meadow repeat without a seam.
  const [tw,th]=[700*vp,124*vp],turf=sheet(2*tw,2*th)
  for(const i of [0,1])for(const j of [0,1]){
    turf.save();turf.translate(i*2*tw,j*2*th);turf.scale(i?-1:1,j?-1:1)
    turf.beginPath();turf.rect(0,0,tw,th);turf.clip()
    turf.drawImage(a.links,-484*vp,-744*vp,1600*vp,900*vp)
    turf.restore()
  }
  turf.globalCompositeOperation='soft-light'
  turf.fillStyle='#f4e08cb0';turf.fillRect(0,0,2*tw,2*th)
  return {key:a.headland,wet:wet.canvas,mirror:mirror.canvas,vista:vista.canvas,turf:turf.canvas}
}

type Frame={l:number,top:number,r:number,base:number}
export const horizonOf=(v:View)=>-v.f*Math.tan(Math.min(1.4,v.pitch))
function distance(c:C,v:View,b:Frame,t:number,p:Shore){
  const y=horizonOf(v)
  // Water darkens as you look more steeply into it. The stops are angles
  // below the horizon, so the color stays put on the water in any view.
  const depth=c.createLinearGradient(0,y,0,y+v.f*3.2)
  for(const [down,ink] of [[0,'#c9b99d'],[.024,'#a9b0a6'],[.06,'#8fa9a9'],[.12,'#75a0a8'],[.21,'#5b909a'],
    [.36,'#478089'],[.6,'#376f7a'],[1.1,'#2b5c69'],[2.4,'#234d5b'],[9,'#1f4552']] as const){
    const row=v.f*Math.tan(Math.min(1.5,Math.atan(down))-v.pitch)
    depth.addColorStop(sat((row-y)/(v.f*3.2)),ink)
  }
  c.fillStyle=depth;c.fillRect(b.l-2,Math.max(b.top-2,y-2),b.r-b.l+4,b.base-Math.max(b.top-2,y-2)+4)
  water(c,v,b,t)
  if(y<b.top-40)return
  // The painting is too far away to answer to a step. It only turns and
  // zooms with the lens. Extreme windows get a wider print of it.
  const wide=Math.max(1,-b.l/(2.03*v.f),b.r/(1.33*v.f))
  const span=3.4*v.f*wide,x=-.35*v.f*wide-v.x*v.f/66
  const h=span*9/16,upper=y-h/2
  if(upper>b.top){c.fillStyle='#4d86ad';c.fillRect(b.l-2,b.top-2,b.r-b.l+4,upper-b.top+4)}
  c.drawImage(p.vista,x-span/2,upper,span,span*560/1600)
}
// Brush marks lie flat on the water at fixed places. A mark is as deep as
// it is wide, and perspective does the rest.
const marks=Array.from({length:1500},(_,i)=>{
  const z=-3.4+3.6*(Math.exp(rand(i*3+1)*4.3)-1),far=z+7.4
  const sun=i%4===0
  const x=sun?-.075*far+(rand(i*7+2)-.5)*(.17*far+.6):(rand(i*7+2)-.5)*2*(2+1.95*far)
  return {x,z,w:Math.min((.026+.125*rand(i*5)**2.4)*far,.62+.02*far)*(sun?.36:1),kind:sun?3:rand(i*11)>.62?0:rand(i*13)>.5?1:2,beat:rand(i*17)*TAU}
})
function water(c:C,v:View,b:Frame,t:number){
  const inks=['#dcf0e6','#0f4757','#7dbdba','#fff0c6'],weight=[.52,.34,.42,.8]
  c.save()
  const base=c.globalAlpha
  for(const m of marks){
    const near=m.z-v.z
    if(near<.7)continue
    const x=m.x+.05*Math.sin(t*.7+m.beat)*Math.min(3,m.w*4),q=v.project(x,sea,m.z)
    const [u,y]=q.p,half=m.w*q.s*.5
    if(u+half<b.l||u-half>b.r||y>b.base+9)continue
    const lens=Math.min(half*.2,Math.abs(v.pt(x,sea,m.z-m.w*.16)[1]-y)+.25)
    c.globalAlpha=base*weight[m.kind]*(.62+.38*Math.sin(t*1.15+m.beat*3))
    c.fillStyle=inks[m.kind]
    c.beginPath();c.moveTo(u-half,y)
    c.quadraticCurveTo(u-half*.2,y-lens,u+half,y);c.quadraticCurveTo(u+half*.1,y+lens*.7,u-half,y)
    c.fill()
  }
  c.restore()
}
// The painted headland is a cliff standing in the sea. From the sill down
// each course of rock is placed by the camera, so its foot meets the water
// at sea level from every height.
function onRock(v:View,x:number,y:number):Point{
  if(y<=sillY){
    const {p:[u,h],s}=v.project(millX,0,millZ)
    return [u+(x-sillX)*grain*s,h+(y-sillY)*grain*s]
  }
  return v.pt(shoreX(x),shoreY(y),millZ)
}
function rockface(c:C,v:View,art:HTMLCanvasElement,from:number,to:number,sway=(_y:number)=>0){
  const rows=6
  for(let y=from*px;y<to*px;y+=rows){
    const [x0,y0]=onRock(v,0,y/px),[x1]=onRock(v,1600,y/px)
    const [,y1]=onRock(v,0,Math.min(to,(y+rows)/px))
    if(y1-y0>.02)c.drawImage(art,0,y,art.width,rows,x0+sway(y/px)*(x1-x0)/1600,y0,x1-x0,(y1-y0)*(to<800?1.12:1)+.05)
  }
}
function lapping(c:C,v:View,t:number){
  const near=v.project(shoreX(sillX),sea,millZ).s*grain
  // One wash climbs and drains around the whole foot of the cliff. It is
  // never the same thickness twice along the rock.
  const swell=(x:number)=>.5+.5*Math.sin(t*1.36-x*.0061)
  const taper=(x:number)=>ease(62,150,x)*(1-ease(1400,1538,x))
  const crest=(x:number,off:number)=>footAt(x)+off*(.4+.9*swell(x))+2.4*Math.sin(x*.094)
  for(const [off,w,a] of [[15,30,.11],[7,15,.26]] as const){
    const q=new Path2D(),half=(x:number)=>w*.5*taper(x)*(.8+.35*Math.sin(x*.043+t*.4))
    for(let x=62;x<=1540;x+=9)q.lineTo(...onRock(v,x,crest(x,off*taper(x))-half(x)))
    for(let x=1538;x>=62;x-=9)q.lineTo(...onRock(v,x,crest(x,off*taper(x))+half(x)))
    q.closePath();c.fillStyle='rgba(239,250,241,'+a+')';c.fill(q)
  }
  c.save();c.lineCap='round';c.strokeStyle='rgba(239,250,241,.9)'
  let prior:Point|undefined
  for(let x=62;x<=1540;x+=6){
    const p=onRock(v,x,crest(x,1)+1.8*Math.sin(x*.23+t*.8)-1),body=.5+.5*Math.sin(x*.051+1.7*Math.sin(x*.017)+t*.55)
    if(prior){
      c.beginPath();c.moveTo(...prior);c.lineTo(...p)
      c.lineWidth=near*6.4*(.12+.88*taper(x))*(.22+1.15*body*(.55+.45*swell(x)))
      c.stroke()
    }
    prior=p
  }
  c.restore()
  // Broken lines of foam leave the rocks and thin out.
  for(let i=0;i<190;i++){
    const life=mod(t*.19+rand(i*3.7),1),x=52+rand(i*9.1)*1500,y=footAt(Math.max(64,Math.min(1536,x)))
    const long=(13+44*rand(i*5.3))*(.7+.5*life),off=9+74*life*(.4+rand(i*2.9))
    const [u,h]=onRock(v,x,y+off),bow=2.6*Math.sin(i*2.3)
    dissolve(c,Math.sin(Math.PI*life)*(.78-.4*life),()=>{
      c.fillStyle='#f1fbf3';c.beginPath()
      c.moveTo(u-long*near*.5,h+bow*near)
      c.quadraticCurveTo(u,h-3.1*near,u+long*near*.5,h-bow*near)
      c.quadraticCurveTo(u,h+1.2*near,u-long*near*.5,h+bow*near)
      c.fill()
    })
  }
}
function islet(c:C,v:View,t:number,p:Shore){
  // A torn reflection first, then the rock, then foam over the join.
  rockface(c,v,p.mirror,664,1000,y=>(y-660)*.034*Math.sin(y*.41+t*2.1)+2.4*Math.sin(y*.97-t*1.3))
  const {p:[u,h],s}=v.project(millX,0,millZ),k=grain*s
  c.drawImage(p.wet,0,0,1600*px,sillY*px+1,u-sillX*k,h-sillY*k,1600*k,(sillY+1/px)*k)
  rockface(c,v,p.wet,sillY,775)
  lapping(c,v,t)
}
// The course runs out to the mill along a neck of the same headland.
export function neck(z:number,side:number){
  const rough=.15*Math.sin(z*1.9+side*1.7)+.08*Math.sin(z*4.7+side*2.9)+.045*Math.sin(z*10.3-side)
  return side*(2.27+3.3*(1-ease(-1.4,2.7,z))+rough)
}
// Grass, stones and the edge of the neck stay the same all through the shot. Only the camera
// moves, and the wind. So whatever comes from `rand` or `neck` is worked out once.
type Tuft={x:number,z:number,h:number,seed:number,blades:{bend:number,high:number,low:number,ink:string}[]}
const tuft=(z:number,x:number,h:number,seed:number,lean:number):Tuft=>({x,z,h,seed,blades:Array.from({length:5},(_,j)=>({
  bend:(j-2)*.4+(rand(seed+j)-.5)*.5+lean,high:.62+.5*rand(seed*3+j),low:.02+.12*rand(seed*5+j),
  ink:['#2f4a24','#56712f','#7f9438','#a9ad4c','#4a6429'][(j+Math.floor(rand(seed)*5))%5]}))})
function blades(c:C,v:View,{x,z,h,blades}:Tuft,t:number){
  const {p:[u,y],s}=v.project(x,0,z)
  if(h*s<1.2)return
  const top=v.pt(x,h,z)[1]-y,r=h*s
  for(let j=0;j<5;j++){
    const {bend,high:g,low:foot,ink}=blades[j],a=bend+.09*Math.sin(t*1.7+x*2+z+j),low=y+r*foot
    c.beginPath();c.moveTo(u+(j-2)*r*.1-r*.045,low)
    c.quadraticCurveTo(u+(j-2)*r*.12+a*r*.2,y+top*g*.6,u+(j-2)*r*.12+a*r*.72,y+top*g)
    c.quadraticCurveTo(u+(j-2)*r*.12+a*r*.3+r*.06,y+top*g*.5,u+(j-2)*r*.1+r*.05,low)
    c.fillStyle=ink
    c.fill()
  }
}
// The edge of the neck at one place: how far out, and how its shadow wavers there.
const brink=(z:number,d:number)=>({z,x:neck(z,d),out:1+.17*Math.sin(z*3.7+d),low:1+.25*Math.sin(z*7.9)})
type Brink=ReturnType<typeof brink>
const brinks:Record<number,Map<number,Brink>>={[-1]:new Map(),1:new Map()}
function outline(v:View,near:number,last:number,left=0,right=0,y=0,ahead=0){
  const side=(d:number,out:number)=>{
    const p:Point[]=[],known=brinks[d]
    // Keep every bend on the same ground as the near end moves up.
    let e=brink(near-ahead,d)
    for(let i=Math.floor(e.z/.09)+1;e.z<last;i++){
      p.push(v.pt(e.x+d*out*e.out,y*e.low,e.z+ahead))
      let next=known.get(i)
      if(!next)known.set(i,next=brink(.09*i,d))
      e=next
    }
    return p
  }
  return [...side(-1,left),...side(1,right).reverse()]
}
const ends=(v:View)=>{
  const near=Math.max(nearby,v.z-(v.height*Math.sin(v.pitch)-.13)/Math.max(.002,Math.cos(v.pitch)))
  // The line where the neck climbs on to the painted top.
  const rim=v.z+(millZ-v.z)*v.height/(v.height+.86)
  return {near,rim,last:distant}
}
function shade(c:C,v:View){
  // The land darkens the water beside it, furthest away from the sun.
  const {near}=ends(v)
  for(let i=1;i<=44;i++){
    const k=i/44,wide=k**1.35
    dissolve(c,.0145,()=>pen(c,outline(v,near,9.6,.3+wide*.7,.3+wide*1.6,-.34,wide*1.5),'#05232f'))
  }
}
// An empty sheet as large as the picture, with the same view of the world.
export function layer(old:C|undefined,c:C){
  const {width,height}=c.canvas
  const s=old&&old.canvas.width===width&&old.canvas.height===height?old:sheet(width,height)
  s.clearRect(0,0,width,height)
  s.save();s.setTransform(c.getTransform())
  return s
}
// Kept from frame to frame, and only while the course is on the screen.
export const sheets:{meadow?:C,tube?:C}={}
const step=.11,stones=new Map<number,ReturnType<typeof carved>>()
function carved(i:number,d:number,j:number){
  const n=Math.floor(i/3)*7+j*5+d,u=(i%3+3)%3/3,m=i*5+j*3+d
  const jut=mix(rand(n),rand(n+7),u*u),drop=mix(rand(n+2),rand(n+9),u)
  return {x:neck(i*step,d)+d*j*(.09+.09*jut),y:-j*(.08+.07*drop),z:i*step,crack:rand(m)>.52,lit:rand(m+2)>.4}
}
function stone(i:number,d:number,j:number){
  const key=i*6+j*2+(d>0?1:0)
  let s=stones.get(key)
  if(!s)stones.set(key,s=carved(i,d,j))
  return s
}
// Turf overhangs the edge, and creeps up to the foot of the boards. The furthest comes first.
const tufts:{i:number,tuft:Tuft}[]=[],nearby=-3.2,distant=11
function turf(){
  if(tufts.length)return tufts
  for(const d of [-1,1])for(let i=Math.ceil(nearby/.085);i*.085<distant-.3;i++){
    const z=i*.085,seed=i*7+d*3
    tufts.push({i,tuft:tuft(z,neck(z,d)-d*(.02+.1*rand(seed)),.11+.12*rand(seed+1),seed,d*.45)})
    if(i%2===0){
      const w=Math.abs(neck(z,d))
      tufts.push({i,tuft:tuft(z,d*mix(1.75,w,rand(seed+4)**1.3),.085+.09*rand(seed+2),seed+5,0)})
    }
  }
  return tufts.sort((a,b)=>b.tuft.z-a.tuft.z)
}
function land(c:C,v:View,b:Frame,t:number,p:Shore){
  const {near,rim,last}=ends(v)
  // One meadow becomes the other beyond the rim.
  const fade=(z:number)=>1-ease(Math.min(rim+.05,last-.5),last,z)
  const top=outline(v,near,last)
  // Broken ledges of the same stone show under the turf.
  const first=Math.floor(near/step)-2,stop=Math.min(rim,last)
  const ledge=(i:number,d:number,j:number):Point=>{const l=stone(i,d,j);return v.pt(l.x,l.y,l.z)}
  for(const d of [-1,1])for(const j of [1,0]){
    const inner:Point[]=[],outer:Point[]=[]
    for(let i=first;i*step<stop;i++){inner.push(ledge(i,d,j));outer.push(ledge(i,d,j+1))}
    const q=[...inner,...outer.slice().reverse()],ys=q.map(p=>p[1])
    pen(c,q,tint(c,0,Math.min(...ys),0,Math.min(b.base,Math.max(...ys)),
      ...d<0?['#9c866c','#b39a78','#8f7b66']:['#746a66',['#8b7b6b','#6f625a'][j],'#5d5250']),1.8,'#2b2321')
    for(let k=0;k<inner.length;k++){
      const {crack,lit}=stone(first+k,d,j),s=v.project(0,0,(first+k)*step).s
      if(crack)line(c,inner[k],outer[Math.min(k+1,outer.length-1)],Math.min(1.8,s*.006),'#2b232199')
      if(lit&&k)line(c,outer[k-1],outer[k],Math.min(2.4,s*.008),d<0?'#ecd6aab0':'#cdbba590')
    }
  }
  const shape=new Path2D()
  top.forEach(q=>shape.lineTo(...q));shape.closePath()
  // Each row of the picture is one line across the ground. Lay them out on a
  // sheet of their own: cut to the outline one by one they are dear in Safari.
  const g=sheets.meadow=layer(sheets.meadow,c)
  const co=Math.cos(v.pitch),si=Math.sin(v.pitch)
  const zAt=(y:number)=>v.z+v.height*(v.f*co-y*si)/(y*co+v.f*si)
  const high=v.pt(0,0,last)[1],low=Math.min(b.base,v.pt(0,0,near)[1]),row=2
  const tw=p.turf.width,th=p.turf.height,wide=7,long=2.8
  for(let y=high;y<low;y+=row){
    const z=zAt(y+row/2)
    if(z>last||z<near-.4)continue
    const s=v.f/((z-v.z)*co+v.height*si),deep=Math.abs(zAt(y)-zAt(y+row))
    const h=Math.max(1.4,Math.min(th*.45,deep/long*th)),sy=Math.min(th-h,mod(z/long,1)*(th-h))
    const left=(b.l/s+v.x),first=Math.floor(Math.max(left,-6.6)/wide)
    dissolve(g,fade(z),()=>{
      for(let n=first;n*wide<Math.min(6.6,b.r/s+v.x);n++)
        g.drawImage(p.turf,0,sy,tw,h,(n*wide-v.x)*s,y,wide*s+.6,row+.7)
    })
  }
  g.restore()
  c.save();c.clip(shape)
  c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(g.canvas,0,0);c.restore()
  // The rails keep the light off a strip of grass at either side.
  for(const d of [-1,1])for(let w=.12;w<.62;w+=.04)
    dissolve(c,.055,()=>pen(c,[v.pt(d*1.6,0,10.4),v.pt(d*(1.647+w),0,10.4),v.pt(d*(1.647+w),0,near),v.pt(d*1.6,0,near)],'#12301f'))
  c.restore()
  const nearest=Math.ceil(near/.085)
  for(const {i,tuft} of turf())if(i>=nearest)dissolve(c,fade(tuft.z),()=>{
    const {x,z,h,seed}=tuft
    blades(c,v,tuft,t)
    if(seed%9===0&&Math.abs(x)>1.85){
      const {p:[u,y],s}=v.project(x,h*.95,z),r=Math.min(9,.026*s)
      if(r>.6)for(let j=0;j<5;j++)oval(c,u+Math.cos(j*1.257)*r*.8,y+Math.sin(j*1.257)*r*.62,r*.55,r*.48,seed%2?'#fff4e2':'#f6b48f',0,.5,'#6a4a3e')
    }
  })
}

// The pin lifts out as the ball comes in, and is over the top of every
// picture before the camera reaches it.
const pulled=[321.45,322.26]
function flags(c:C,v:View,t:number){
  const up=track(t,[[pulled[0],0],[322.35,5.2,9]])
  const at=(y:number)=>v.project(cupX-.267,up+y,cupZ+.18)
  const foot=at(0),tip=at(1.114)
  const [x,y]=tip.p,s=tip.s
  if(up<1)dissolve(c,1-up,()=>{
    const {p,s}=v.project(cupX-.267+.68*up,0,cupZ+.18-.09*up)
    line(c,p,v.pt(cupX+.487+.68*up,0,cupZ+.082-.09*up),s*.027,'#09293047')
  })
  line(c,foot.p,tip.p,.025*s,'#523c29')
  for(let i=0;i<=5;i++)line(c,at(i*.199).p,at(i*.199+.097).p,.019*s,'#fff0c4')
  const f=new Path2D()
  f.moveTo(x,y)
  for(let i=0;i<=40;i++){
    const q=i>20?(40-i)/20:i/20
    const b=(i>20?.264*(1-q):0)+.13*q+.036*Math.sin(7*q+t*5.37)*q
    f.lineTo(x+.42*s*q,y+b*s)
  }
  paint(c,f,tint(c,x,y,x+.4*s,y,'#ad2024','#ff6443','#c72e1a','#ff8844'),.012*s,'#4c2219')
  oval(c,x,y-.019*s,.027*s,.027*s,'#ffd778',0,.008*s,'#331f19')
}

function sail(c:C){
  const timber=tint(c,-.042,0,.274,0,'#6d2919','#e08841','#99501b','#71341d')
  pen(c,[[-.021,-.323],[.221,-.38],[.283,-1.09],[.021,-1.063]],'#f2cb83',.024,'#552e22')
  for(let i=0;i<=6;i++){
    const y=.324+.122*i
    line(c,[-.041,-y],[.239+.011*i,-y-.037],.025,timber)
  }
  line(c,[.22,-.35],[.283,-1.106],.033,'#8c3922')
  line(c,[0,0],[0,-1.106],.076,'#622619')
  line(c,[.009,0],[.009,-1.099],.036,'#f28c49')
}
function tower(c:C,v:View,t:number,a:Art){
  const base=v.project(millX,0,millZ)
  const [x,y]=base.p,s=base.s*4.46
  spot(c,x,y,s*.427,s*.063,'#0e3019df','#301b1c00')
  c.drawImage(a['mill-house'],x-.5*s,y-.918*s,s,s)
  c.save();c.translate(x,y-(.918-.29)*s)
  c.scale(s*.206,s*.206)
  c.rotate(.954*t)
  for(let i=0;i<4;i++){
    c.rotate(TAU/4)
    sail(c)
  }
  oval(c,0,0,.128,.128,brass(c,-.126,.126),0,.027,'#481a0c')
  oval(c,0,0,.058,.058,'#57231c')
  c.restore()
}

function border(c:C,v:View,side:number,d:number,n:number,color:string){
  const p=(x:number,y:number,z:number)=>v.pt(x*side,y,z)
  const inner=[p(edge,0,d),p(edge,0,n),p(edge,.184,n),p(edge,.184,d)]
  const cap=[inner[3],inner[2],p(1.647,.184,n),p(1.647,.184,d)]
  pen(c,[p(1.647,0,d),p(1.647,0,n),cap[2],cap[3]],'#834c28')
  pen(c,inner,'#7d3921',1.27,'#60381e')
  pen(c,cap,color,1.14,'#643023')
  line(c,inner[2],inner[3],1.78,'#ffe397')
  if(side===-1)pen(c,[inner[0],inner[1],p(1.21,0,n),p(1.21,0,d)],'#082e2d55')
}
const flecks:{x:number,z:number,wide:number}[]=[]
function green(c:C,v:View){
  // Once the camera looks down, the bottom of frame is *behind* it.
  const clipped=v.z-(v.height*Math.sin(v.pitch)-.13)/Math.max(.002,Math.cos(v.pitch))
  const far=10.32,near=Math.max(clipped,-1.97)
  const map=(x:number,z:number)=>v.pt(x,0,z)
  const block=(left:number,z:number,right:number,d:number)=>[map(left,z),map(right,z),map(right,d),map(left,d)]
  const ink=tint(c,0,map(0,far)[1],0,map(0,Math.max(v.z+1.4,-1))[1],'#6ca663','#3b935c','#2a794c','#1e6142')
  pen(c,block(-1.65,near,1.65,far),ink)
  for(let i=0;i<9;i++){
    const a=far-i*1.56
    if(a<=near)break
    pen(c,block(-edge,a,edge,Math.max(near,a-.78)),'#b2df7445')
  }
  // Flecks, chalk and boards all use the same perspective, so the grass
  // under the ball supplies a fixed visual reference as we travel.
  for(const s of [-1,1])pen(c,block(s*1.354,near,s*1.367,far),'#ddf2919c')
  if(!flecks.length)for(let i=0;i<3851;i++)flecks.push({x:(rand(i*32)-.5)*2.99,z:rand(i*41)*12.22-1.91,wide:.002+.003*rand(i*11)})
  for(let i=1;i<3851;i++){
    const {x,z,wide}=flecks[i]
    if(z<near)continue
    const {s,p:[a,b]}=v.project(x,0,z)
    const r=Math.max(.42,Math.min(6,s*wide))
    c.fillStyle=i%2?'#00282536':'#fffdb538'
    c.fillRect(a,b,r*1.41,r)
  }
  for(let i=0;i<11;i++){
    const z=far-i*1.19
    if(z<=near)break
    const next=Math.max(near,z-1.19)
    for(const side of [-1,1])border(c,v,side,z,next,i%2?'#da7343':'#f4ce83')
  }
  const p=(x:number,y:number)=>v.pt(x,y,far)
  pen(c,[p(-1.64,0),p(1.64,0),p(1.64,.18),p(-1.64,.18)],'#96482c',1.11,'#582918')
  line(c,p(-1.64,.18),p(1.64,.18),2.95,'#f1c57c')
}

// A seam-free golf ball. A spherical Fibonacci lattice keeps the
// spacing nearly constant at the poles as well as around the equator.
export const dimples=Array.from({length:302},(_,i)=>{
  const h=1-(i+.5)*2/302,r=Math.sqrt(1-h*h),a=2.399963229728653*i
  return [r*Math.cos(a),h,r*Math.sin(a)] as const
})
function ball(c:C,v:View,t:number){
  const b=v.b,p=v.project(b.x,b.y,b.z)
  const [x,y]=p.p,rad=b.r*p.s
  const now=t-foley.cup
  if(now>.286)return
  // The dimples rotate with the ball. The light stays in the world.
  dissolve(c,1-ease(-.296,-.098,now),()=>{
    pen(c,circle(v,b.x+.034,.001,b.z,b.r*.94),'#07312682')
    pen(c,circle(v,b.x,.002,b.z,b.r*.582),'#071e1975')
  })
  c.save()
  if(now>-.12){
    const clip=new Path2D()
    const [cx,cy]=v.pt(cupX,0,cupZ)
    clip.rect(cx-324,cy-455,648,455)
    for(const [i,q] of circle(v,cupX,0,cupZ,cupR).entries()){
      if(!i)clip.moveTo(...q);else clip.lineTo(...q)
    }
    clip.closePath()
    c.clip(clip)
  }
  c.translate(x,y);c.scale(rad,rad)
  const pearl=c.createRadialGradient(-.41,-.6,.07,-.08,-.13,1.08)
  pearl.addColorStop(0,'#ffffff');pearl.addColorStop(.52,'#fffef6')
  pearl.addColorStop(.83,'#dae0e1');pearl.addColorStop(.974,'#91a6b1')
  pearl.addColorStop(1,'#b1ccd0')
  c.clip(oval(c,0,0,1,1,pearl,0,.029,'#374a49'))
  const a=(b.rolling-b.after)%(Math.PI*2)
  // Rotate first around the outgoing rolling axis, then the reflected
  // one. Dot products project both axes onto the camera's view.
  function spin(x:number,y:number,z:number,dist:number,side:number){
    const si=Math.sin(dist),co=Math.cos(dist)
    const u=1/Math.hypot(1,slope),q=side*slope*u
    const forward=x*q+z*u,right=x*u-z*q
    return [right*u+(forward*co+y*si)*q,y*co-forward*si,(forward*co+y*si)*u-right*q] as const
  }
  // Incuse, rather than painted, detail. The wall facing away from
  // the sun is dark. The opposite edge catches a soft crescent of light.
  const cos=Math.cos(v.pitch),sin=Math.sin(v.pitch)
  const dim=1-ease(0,.181,now)
  c.save()
  c.globalAlpha*=dim*.83
  for(const d of dimples){
    const world=spin(...d,a,1)
    const [xx,yy,zz]=spin(...world,b.after,-1)
    const py=-yy*cos-zz*sin,depth=yy*sin-zz*cos
    if(depth<.073)continue
    const rot=Math.atan2(py,xx)
    const shade=.012+.01*depth
    const dx=.62*shade,dy=.93*shade
    oval(c,xx,py,.082*depth,.082,'#6176887d',rot)
    oval(c,xx+dx,py+dy,.077*depth,.077,'#a9baca67',rot)
    oval(c,xx+1.4*dx,py+1.4*dy,.066*depth,.066,'#fffff0a1',rot)
  }
  c.restore()
  spot(c,-.47,-.55,.36,.32,'#fffffbde','#fffde100')
  dissolve(c,ease(0,.189,now),()=>oval(c,0,0,1,1,'#162522ea'))
  c.restore()
}
// The head stops low behind the ball and lets it run. The player then
// takes the club back to his side, out past the left edge, before the
// camera gets there.
const putAway=.62
function club(c:C,v:View,t:number){
  const dt=t-foley.strike
  const dz=track(dt,[[-.76,-.12],[-.226,-.65],[0,-r,4.05],[.22,.16],[.6,.1]])
  const aside=2.9*ease(.1,.75,dt)
  const height=.084+ease(.03,.3,dt)*.05+ease(.15,.7,dt)*.5+Math.max(0,-dz-.206)*.362
  const point=(x:number,y:number,z:number)=>v.pt(startX+x+slope*z-aside,height+y,z-slope*x)
  dissolve(c,ease(318.17,318.74,t),()=>{
    line(c,point(-.246,.077,dz),point(-1.58,4.61,dz),6.1,'#243337')
    line(c,point(-.237,.077,dz),point(-1.571,4.61,dz),2.91,'#ffdfae')
    const A=point(-.28,0,dz),B=point(.27,0,dz)
    const U=point(-.28,.116,dz),V=point(.27,.116,dz)
    pen(c,[A,B,V,U],tint(c,...A,...B,'#282734','#d78534','#ffeec5','#935121'),2.2,'#281c26')
    pen(c,[U,V,point(.27,.116,dz-.094),point(-.28,.116,dz-.094)],'#fbdc99',2.6,'#3b2521')
    line(c,point(0,.118,dz),point(0,.118,dz-.095),3.43,'#ca3427')
    const hit=pulse(t,foley.strike,.071),[x,y]=point(0,.155,dz)
    if(hit>.001){halo(c,x,y,67*hit,67*hit);sparkle(c,x,y,41*hit,-.1)}
  })
}

export function controls(t:number){
  const aim=foley.aim
  const choose=foley.select,power=foley.strength
  const scan=aim.reduce((n,a)=>n+ease(a-.024,a+.159,t),0)
  const hits=(events:number[])=>events.reduce((s,at)=>s+pulse(t,at,.097),0)
  return {scan,left:hits(aim),right:hits([choose,power]),locked:ease(choose,choose+.18,t),
    level:ease(choose+.19,power,t)}
}
function preview(c:C,v:View,t:number){
  const {scan,locked,level}=controls(t)
  const dx=slope+(scan-4)*.176
  const power=mix(.08,1,level)
  const color=locked>.65?'#befff1':'#fff19a'
  dissolve(c,1-ease(318.62,319.33,t),()=>{
    for(let j=1;j<=14;j++){
      const z=j*bankZ/14
      const {p:[x,y],s}=v.project(startX+dx*z,.038,z)
      const size=(.055+.016*Math.sin(10*t-j*.44))*s
      if(j===14){
        halo(c,x,y,size*5,size*5,locked>.5?'cyan':'gold')
        sparkle(c,x,y,4.56*size,-.1)
      }else{
        oval(c,x,y,size,size,color,0,1.34,'#514b36')
      }
    }
    const {p:[x,y]}=v.project(startX,.147,0)
    if(locked>.001)dissolve(c,locked,()=>{
      c.lineCap='round'
      line(c,[x-95,y+31],[x+95,y+31],20,'#1b2f38')
      line(c,[x-95,y+31],[x-95+190*power,y+31],11,'#82f8dc')
    })
  })
}
function sink(c:C,v:View,t:number){
  const scale=v.project(cupX,0,cupZ).s
  const [x,y]=v.pt(cupX,0,cupZ)
  const boundary=(r:number)=>circle(v,cupX,0,cupZ,r)
  pen(c,boundary(cupR+.029),'#437641')
  pen(c,boundary(cupR+.019),'#f6f0bf')
  const hole=pen(c,boundary(cupR),'#090f16')
  c.save();c.clip(hole)
  const inner=scale*cupR
  spot(c,x,y+inner*1.18,inner*1.78,inner*.667,'#042f3fbb','#01192700')
  c.restore()
  const dt=t-foley.cup
  if(dt>.004&&dt<.8){
    dissolve(c,1-ease(.29,.69,dt),()=>{
      for(let i=0;i<17;i++){
        const u=i*2.39996
        const r=.234+(.37+rand(i)*.397)*dt
        const [x,y]=v.pt(cupX+Math.cos(u)*r,.52*dt-dt**2,cupZ+Math.sin(u)*r)
        halo(c,x,y,24,24)
        sparkle(c,x,y,(7+rand(i*2.4)*14)*ease(0,.2,dt),i-dt)
      }
    })
  }
}

export function course(c:C,t:number,a:Art,l:number,top:number,width:number,height:number){
  const v=viewOfCourse(t)
  const b={l,top,r:l+width,base:top+height},p=prints(a)
  distance(c,v,b,t,p)
  shade(c,v)
  islet(c,v,t,p)
  land(c,v,b,t,p)
  if(t<323.74)tower(c,v,t,a)
  green(c,v)
  if(t<pulled[1])flags(c,v,t)
  sink(c,v,t)
  if(t<319.34)preview(c,v,t)
  ball(c,v,t)
  if(t<foley.strike+putAway)club(c,v,t)
  const impact=pulse(t,foley.bank,.065)
  if(impact>.001){
    const [x,y]=v.pt(edge,.114,bankZ)
    halo(c,x,y,62*impact,62*impact);sparkle(c,x,y,21*impact,.15)
  }
}
