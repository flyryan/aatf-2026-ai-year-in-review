import {type C,type Point,ease,mix,spot,tint,sheet,type,paint,pulse,oval} from '../overture/paint.ts'
import {sat,rand} from '../stage/math.ts'
import {lens,shot,type Frame} from '../march/camera.ts'
import {moonlight,type Night} from './bench.ts'
import {panToPaper,sketchStart} from './track.ts'
import {glassCamera,scene} from './glass.ts'
import {deskEnd} from './glassMotion.ts'
import {type Specimen} from './specimen.ts'
import {pen,penAt,gone,held,strokes,point,factors} from './nib.ts'
import {drawFlight} from './flight.ts'

function paper(stock:HTMLImageElement){
  const c=sheet(1350,1590)
  c.scale(2.8,2.8)
  c.translate(4,4)
  const page=paint(c,'M0 0Q238 3 471 -1L470 552L0 551Z','#f7ecd0',1.45,'#684831')
  c.save();c.clip(page)
  c.drawImage(stock,-2,-2,476,558)
  c.fillStyle=tint(c,29,439,427,67,'#a873423e','#fffff000','#ffffeb6b')
  c.fillRect(-2,-2,476,563)
  paint(c,'M0 0 Q45 82 100 114 Q50 69 0 0Z','#c28e5c20')
  paint(c,'M-1 237 Q186 248 481 218L476 228 Q244 241 0 242Z','#6946270e')
  paint(c,'M-1 241 L478 225 L481 229 L0 248 Z','#fffdef30')
  c.restore()
  return c.canvas
}
// The light comes from the upper left. Soften the outline of the arm once and
// lay it to the right of the arm on every frame: a shadow each for the paw, the
// forearm and the upper arm. Two neighbors fade into each other at the joint, so
// that both together are as dark there as each is alone.
type Joint={x:number,from:number,to:number}
const margin=60,{wrist,elbow}=pen
function shaded(cel:HTMLImageElement){
  const w=(pen.width+2*margin)/2,whole=pen.height+2*margin
  const part=(above?:Joint,below?:Joint)=>{
    const top=above?above.from+margin:0,bottom=below?below.to+margin:whole
    const c=sheet(w,(bottom-top)/2)
    c.scale(.5,.5);c.translate(0,-top)
    c.save()
    c.shadowColor='#3a2012';c.shadowBlur=19;c.shadowOffsetX=2000
    c.drawImage(cel,margin-4000,margin,pen.width,pen.height)
    c.restore()
    c.globalCompositeOperation='destination-in'
    const fade=({from,to}:Joint,ink:(k:number)=>number)=>{
      const g=c.createLinearGradient(0,from+margin,0,to+margin)
      for(let i=0;i<=8;i++)g.addColorStop(i/8,`rgba(0,0,0,${ink(i/8)})`)
      c.fillStyle=g;c.fillRect(0,top,2*w,bottom-top)
    }
    if(above)fade(above,k=>k/(1-.6*(1-k)))
    if(below)fade(below,k=>1-k)
    return {image:c.canvas,top:top-margin,height:bottom-top}
  }
  return {cel,paw:part(undefined,wrist),fore:part(wrist,elbow),upper:part(elbow)}
}
// What lies below a joint turns about it, a little on every row of it.
const folds=60
function fold(c:C,{x,from,to}:Joint,bend:number,first=0,last=folds){
  const row=(to-from)/folds
  for(let i=first;i<last;i++){
    const y=from+i*row
    c.translate(x,y);c.rotate(bend/folds);c.translate(-x,-y)
  }
}
export function prepareProof(writing:HTMLImageElement,stock:HTMLImageElement){
  return {arm:shaded(writing),paper:paper(stock)}
}
type Proof=ReturnType<typeof prepareProof>

function write(c:C,t:number,arm:Proof['arm']){
  for(const s of strokes){
    if(t<=s.start)break
    const p=point(s,t),length=s.length*sat((t-s.start)/(s.end-s.start))
    const path=new Path2D()
    path.moveTo(...s.points[0])
    for(let j=1;j<s.points.length&&s.lengths[j]<length;j++){
      path.lineTo(...s.points[j])
    }
    path.lineTo(...p)
    paint(c,path,null,7.6,'#293449bd')
    paint(c,path,null,5.6,'#182940ec')
    // Uneven pigment at the edge of the stroke.
    for(let i=0;i<3;i++){
      c.save();c.translate(i-1,1.82*rand(s.start+i))
      paint(c,path,null,2.1,'#9578523a')
      c.restore()
    }
  }
  if(t>=gone)return
  // He writes with his left paw. It turns about the graphite tip, the forearm about
  // the wrist and the upper arm about the elbow, back to his shoulder below the page.
  const {x,y,lift,turn,size:k,...bent}=penAt(t),alpha=c.globalAlpha
  const place=(dx:number,dy:number,ink:number)=>{
    c.globalAlpha=alpha*ink
    c.translate(x+dx,y+dy);c.rotate(turn);c.scale(k,k);c.translate(-pen.tip[0],-pen.tip[1])
  }
  // The shadow of the arm, then the darker one between the graphite and the
  // heel of the paw. Point and shadow meet on the page and part on a lift.
  c.save();place(4+12*lift,7+23*lift,.6-.26*lift)
  const shadow=({image,top,height}:Proof['arm']['paw'])=>c.drawImage(image,-margin,top,pen.width+2*margin,height)
  shadow(arm.paw);fold(c,wrist,bent.wrist);shadow(arm.fore);fold(c,elbow,bent.bend);shadow(arm.upper);c.restore()
  c.save();place(9*lift,21*lift,.9*(1-.9*lift)**2);c.translate(...pen.tip)
  paint(c,'M0 0Q-15 163 -86 343L-218 412Q-146 184 0 0Z',tint(c,0,0,-131,299,'#351d19b0','#33181170','#33181100'))
  c.restore()
  c.save();place(9*lift,21*lift,1-.6*lift);c.translate(...pen.tip)
  spot(c,-146,310,193+51*lift,134+39*lift,'#42201180','#44201500')
  c.restore()
  // From the paw down. Each strip reaches under the one above it by a few rows, and
  // what it covers there is the same drawing: no seam, and no gap where the arm opens.
  c.save();place(0,0,1)
  const strip=(from:number,to:number)=>c.drawImage(arm.cel,0,from,pen.width,to-from,0,from,pen.width,to-from)
  let from=0
  for(const [joint,bend] of [[wrist,bent.wrist],[elbow,bent.bend]] as const){
    const row=(joint.to-joint.from)/folds
    strip(Math.max(0,from-6),joint.from)
    for(let i=0;i<folds;i++){
      fold(c,joint,bend,i,i+1)
      const y=joint.from+i*row
      strip(y-6,y+row)
    }
    from=joint.to
  }
  strip(from-6,pen.height)
  c.restore()
}

function connect(c:C,t:number){
  for(const {n,at,start:[x,y],end:[u,v],color,label:[cx,cy]} of factors){
    const progress=ease(at-.608,at-.047,t)
    if(!progress)continue
    const X=mix(x,u,progress),Y=mix(y,v,progress)
    for(let j=-2;j<=2;j++){
      const l=new Path2D()
      l.moveTo(x+j*1.3,y-j*.85);l.quadraticCurveTo((x+X)*.5+j,(y+Y)*.5+j*2,X+j*1.5,Y+j*1.08)
      paint(c,l,null,j?1.95:4,color+(j?'78':'ec'))
    }
    const appear=ease(at-.195,at+.034,t),expand=pulse(t,at+.024,.116)
    if(appear<=.001)continue
    c.save();c.translate(cx,cy)
    const k=appear+.174*expand
    c.scale(k,k)
    oval(c,0,0,22,22,'#fff7df',0,3.4,color)
    type(c,String(n),0,10.1,29,color,'700 Gotham','center')
    c.restore()
  }
}

// The camera over the desk, and the same view in the units of the page.
export function proofView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12,zoom=ease(1.25,8.21,t)
  const width=small?Math.max(521,a*834):Math.max(891,a*540)
  // The taller the picture, the more of his arm it shows. There the page lies lower at
  // first, close to him while he writes the 6, and the camera follows him down to the 10.
  const near=Math.min(180,Math.max(0,width/a-500))*(1-ease(1.86,3.1,t))
  const view=(z:number)=>shot(w,h,663,259-near,width/(1+.077*z),small?.5:.68,small?.629:.466)
  return {...panToPaper(glassCamera(w,h,deskEnd),view(zoom),view(0),t),zoom}
}
export function drawProof(c:C,w:number,h:number,age:number,low:boolean,p:Proof,sky:HTMLImageElement,room:Night,s:Specimen){
  const t=low?(age<4.28?held:7.82):age
  const hole=ease(8.61,9.995,t)
  const {camera,paper,zoom}=proofView(w,h,t)
  if(t<sketchStart)scene(c,w,h,t+deskEnd,room,s,camera)
  else{
    c.save();lens(c,camera);moonlight(c,camera,room);c.restore()
  }
  c.save();lens(c,paper)
  c.translate(663,260)
  c.rotate(-.096+.039*zoom)
  c.translate(-235,-224)
  spot(c,222,382,354,382,'#301803ad','#250e05b5','#200c0600')
  for(let j=2;j>=0;j--){
    c.save();c.translate(235,291);c.rotate(.049*j);c.translate(-235,-291)
    paint(c,'M-6 2L471 -3L478 560H-7Z','#30190c63')
    c.drawImage(p.paper,-4,-4,482,567)
    c.restore()
  }
  write(c,t,p.arm)
  connect(c,t)
  // The triangle opens onto the clouds. Transform its three corners into
  // screen space, keeping the flight on its own continuous camera.
  if(hole>0){
    const m=c.getTransform()
    const world=(x:number,y:number):Point=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]
    const radius=Math.hypot(w,h)/m.a/65
    const grow=(1+radius)**(hole*hole)
    const vertices=[[235,127],[121,319],[348,319]].map(([x,y])=>world(235+(x-235)*grow,255+(y-255)*grow))
    const path=new Path2D()
    path.moveTo(...vertices[0])
    path.lineTo(...vertices[1]);path.lineTo(...vertices[2]);path.closePath()
    c.resetTransform()
    // Reveal light within the ink edges. The paper should never flash
    // to a solid fill on the frame before the sky enters the opening.
    c.globalAlpha*=ease(8.61,8.97,t)
    paint(c,path,null,7*m.a,'#fff7d9')
    c.clip(path)
    drawFlight(c,w,h,Math.max(-.82,t-10),false,sky)
  }
  c.restore()
}
