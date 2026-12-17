import {type C,type Point,ease,mix,spot,tint,sheet,type,paint,pulse,oval} from '../overture/paint.ts'
import {sat,rand} from '../stage/math.ts'
import {lens,shot,plate,type Frame} from '../march/camera.ts'
import {drawHarbor,harborCamera} from '../march/harbor.ts'
import {scripted} from '../march/route.ts'
import {pencilAt,strokes,point,factors} from './nib.ts'
import {drawFlight} from './flight.ts'

// Extend the cel along the forearm in the same ink, so its crop is always
// below the frame. The drawing coordinates here match the 410-unit study.
function arm(cel:HTMLImageElement){
  const c=sheet(2100,2100)
  c.scale(2,2)
  c.drawImage(cel,0,0,410,410)
  c.globalCompositeOperation='destination-in'
  c.fillStyle=tint(c,0,319,0,353,'#000','#0000')
  c.fillRect(0,0,430,430)
  c.globalCompositeOperation='destination-over'
  const skin=tint(c,260,351,375,288,'#191823','#2d2a2f','#403635','#4e4037','#5f5047')
  paint(c,'M244 308 C292 432 444 626 792 1080 L921 1000 C556 540 472 431 351 292 L295 274Z',skin,3.6,'#1a141b')
  paint(c,'M263 347 C313 460 473 668 801 1084 L826 1060 C494 670 332 474 282 351Z','#0f132038')
  paint(c,'M364 316 Q472 458 691 652 L596 553 Q465 393 364 316Z','#f0c79739')
  c.globalCompositeOperation='source-over'
  for(const [i,x] of [305,325,346].entries()){
    paint(c,'M'+(x+15)+' '+(341-6*i)+' l-4 26 56 80 9 34 433 562',null,3.15-i*.1,'#beb6b39f')
  }
  return c.canvas
}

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
export function prepareProof(quill:HTMLImageElement,stock:HTMLImageElement){
  return {nib:arm(quill),paper:paper(stock),edge:undefined as ReturnType<typeof join>|undefined}
}
type Proof=ReturnType<typeof prepareProof>

function write(c:C,t:number,pen:HTMLCanvasElement){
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
  if(t>=5.3)return
  const {tip:[x,y],lift}=pencilAt(t)
  c.save();c.translate(x,y)
  c.rotate(.14+.00108*(x-242)-.21*lift+.009*Math.sin(9*t))
  const k=.56+.024*lift
  c.scale(k,k);c.translate(-93.6,-129.3)
  spot(c,234,266+27*lift,182,85,'#30190ba0','#421c0859','#30190b00')
  spot(c,133,153+19*lift,59,15,'#371c0b76','#55361500')
  c.drawImage(pen,0,0,1050,1050)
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

type Playset={board:HTMLImageElement,plaster:HTMLImageElement}

// Both drawings move with the camera. Put the join in the bare wood
// under the board, beyond the shadow of its lower brass corner.
function grain(c:C,f:Frame,wood:HTMLImageElement){
  const wide=f.w/f.h>=1.12
  const base=wide?Math.max(891,540*f.w/f.h):Math.max(521,834*f.w/f.h)
  const extent=Math.max(562.5,base*f.h/f.w)
  const width=Math.max(base*1.035,extent*1.78)
  c.drawImage(wood,663-width*(wide?.68:.5),259-extent*(wide?.466:.629)-.8,width,extent+2)
}
function join(w:number,h:number,g:Playset,f:Frame,wood:HTMLImageElement){
  const before=harborCamera(w,h,scripted(11))
  const bottom=Math.min(h,Math.ceil((558-before.top)*w/before.width))
  const span=Math.ceil(h*.16)
  const shift=Math.max(bottom+span,Math.ceil(h*.94))
  const n=shift-bottom
  const band=sheet(w,n+2)
  // Mirror the top of the new desk so the grain is continuous at y=0.
  band.save();band.translate(0,n+1);band.scale(1,-1)
  lens(band,f);grain(band,f,wood);band.restore()
  band.globalCompositeOperation='destination-in'
  band.fillStyle=tint(band,0,1,0,n,'#0000','#0002','#000a','#000e','#000')
  band.fillRect(0,0,w,n+2)
  // Sample the previous tabletop right at the join. Extend just this row
  // into the strip so neither the windmill nor its box is ever mirrored.
  const row=sheet(w,2)
  row.translate(0,1-bottom);lens(row,before)
  plate(row,g.board,before)
  band.globalCompositeOperation='destination-over'
  band.drawImage(row.canvas,0,0,w,n+2)
  return {w,h,bottom,shift,band:band.canvas}
}

function travel(c:C,w:number,h:number,t:number,k:number,g:Playset,wood:HTMLImageElement,p:Proof,f:Frame){
  if(p.edge?.w!==w||p.edge.h!==h)p.edge=join(w,h,g,f,wood)
  const {bottom,shift,band}=p.edge,y=-shift*k
  c.save()
  c.translate(0,y)
  if(y> -bottom-1)drawHarbor(c,w,h,t+11,false,g.plaster,g.board)
  c.drawImage(band,0,bottom-1)
  c.restore()
  return y+shift
}

export function drawProof(c:C,w:number,h:number,age:number,low:boolean,p:Proof,wood:HTMLImageElement,sky:HTMLImageElement,g:Playset){
  const t=low?(age<4.28?4.2:7.82):age
  const a=w/h,small=a<1.12
  const zoom=ease(1.25,8.21,t),settle=ease(0,1.006,t)
  const hole=ease(8.61,9.995,t)
  const width=(small?Math.max(521,a*834):Math.max(891,a*540))/(1+.077*zoom)
  const frame=shot(w,h,663,259,width,small?.5:.68,small?.629:.466)
  const rise=settle<1?travel(c,w,h,t,settle,g,wood,p,frame):0
  if(rise>=h)return
  c.save()
  c.translate(0,rise)
  c.clip(new Path2D('M0 0H'+w+'V'+h+'H0Z'))
  lens(c,frame)
  grain(c,frame,wood)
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
  write(c,t,p.nib)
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
