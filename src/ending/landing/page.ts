import {type C,type Paints,type Point,ease,mix,oval,paint,sheet,spot,tint,type} from '../../overture/paint.ts'
import {Paper,shadeLeaf} from '../../overture/paper.ts'
import {source} from '../../overture/plates.ts'
import {rand} from '../../stage/math.ts'
import {whole as all} from '../../stage/whole.ts'
import {upright} from '../shape.ts'
import {taps} from './times.ts'
import {shadow} from './shadow.ts'
import {flat,now} from './slice.ts'
import {broad,circle,crayon as wax,turns} from './wax.ts'
import {emptied} from '../../overture/kept.ts'

export const size=(phone:boolean):Point=>phone?[410,560]:[710,431]
// The line under the print where "faster." stood a year ago.
export const line=(phone:boolean)=>phone?{x:38,y:406,size:93}:{x:81,y:350,size:127}
// It went through to this page: the same letters in the same place.
export const pressed=line
export const dots=(phone:boolean):Point[]=>{
  const {x,y:base,size}=line(phone),k=size/127,y=base+26
  return [[x+27*k,y-12*k],[x+82*k,y-11.2*k],[x+138.5*k,y-12.4*k]]
}
export const dotSize=(phone:boolean)=>phone?10.4:12.4

const black='#232028'
// The page of the opening, printed again for the next year.
function print(p:Paints,phone:boolean){
  const [w,h]=size(phone),c=sheet(w*2,h*2),left=phone?31:51
  c.scale(2,2)
  c.drawImage(p.stock,0,0,w,h)
  c.fillStyle=tint(c,0,0,w*.35,h,'#fac6753d','#ffedb516','#e9b66e46')
  c.fillRect(0,0,w,h)
  const logo=phone?52:54
  c.drawImage(source(p.crest),left,37,logo,logo)
  if(phone){
    type(c,'AATF’s 2026',left+65,58,19,black,'700 Gotham')
    type(c,'AI Year in Review',left+65,82,19,black,'700 Gotham')
  }else type(c,'AATF’s 2026 AI Year in Review',left+68,73,23,black,'700 Gotham')
  paint(c,'M'+left+' 106 H'+(w-left),null,1.9,black)
  if(phone){
    type(c,'“2027',left-5,230,86,black)
    type(c,'will be',left+7,313,83,black)
  }else type(c,'“2027 will be',left-3,234,90,black,'900 Gotham','left',w-2*left-8)
  c.save()
  for(let i=0;i<440;i++){
    c.fillStyle='rgba(103,57,34,'+rand(i+98)*.19+')'
    c.fillRect(rand(i+.3)*w,rand(i+.58)*h,rand(i+12)*2,.8)
  }
  c.restore()
  return c.canvas
}

// The opening's view from above the book.
export function above(w:number,h:number){
  const phone=upright(w,h),[W,H]=size(phone),zoom=phone?1.071:1.159,fit=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27))
  return new DOMMatrix().translate(w*.515,h*(phone?.467:.496)).rotate((-.064+(phone?-.010:-.044))*180/Math.PI).scale(fit*zoom).translate(-W/2,-H/2)
}
// The point of the page in the middle of the frame, when the page lies there.
export const pageAt=(paper:DOMMatrix,w:number,h:number):Point=>{const {x,y}=paper.inverse().transformPoint({x:w/2,y:h/2});return [x,y]}
// What the picture of the whole pad covers: its shadow, and once it is open the leaf too.
const pressing=2.4
export const sheetBox=(phone:boolean,open:boolean)=>{const [W,H]=size(phone),left=open?W+40:64;return {x:-left,y:-64,w:W+left+76,h:H+150}}
// Clear space around the book's own sheet, and around its shadow.
const rim=12,pad=60
// The book of the opening with this year's page in it. The book, its shadow,
// the desk and the paws are the opening's own drawing code.
export class Page{
  readonly paper:Paper
  private covers=new Map<boolean,{sheet:HTMLCanvasElement,shade:HTMLCanvasElement,under:HTMLCanvasElement,night:HTMLCanvasElement}>()
  constructor(private art:Paints){this.paper=new Paper(art)}
  prepare(phone:boolean){
    const [w]=size(phone),plates=this.paper['plates']
    if(plates.has(w+'unfinished'))return
    const sheet=print(this.art,phone)
    for(const name of ['unfinished','quote','written','notes','title'])plates.set(w+name,sheet)
  }
  // The book does not change any more. Drawn once with the opening's own code,
  // it costs one picture a frame, and its shadow lies where the opening has it.
  cover(phone:boolean){
    return this.covers.get(phone)??now(this.bind(phone))
  }
  *bind(phone:boolean){
    this.prepare(phone);yield 'work' as const
    const [W,H]=size(phone),g=sheet((W+rim*2+16)*3,(H+rim*2+24)*3),[w,h]=phone?[590,1280]:[1600,900]
    g.imageSmoothingQuality='high'
    g.scale(3,3);g.translate(rim,rim)
    g.beginPath();g.rect(-7,-5,W+19,H+24);g.clip()
    const r=above(w,h).inverse();g.transform(r.a,r.b,r.c,r.d,r.e,r.f)
    this.paper.draw(g,w,h,0,false,undefined,{desk:0,hold:0,steady:0,follow:0,draw(){},pencil(){}})
    yield 'work' as const
    const s=flat((W+2*pad+20)*.5,(H+2*pad+40)*.5)
    s.scale(.5,.5);s.translate(pad,pad);s.fillStyle='#fff';s.fillRect(-7,-5,W+19,H+24)
    const n=sheet(g.canvas.width/3,g.canvas.height/3)
    n.drawImage(g.canvas,0,0,n.canvas.width,n.canvas.height)
    n.globalCompositeOperation='source-in';n.fillStyle='#31456e';n.fillRect(0,0,n.canvas.width,n.canvas.height)
    // The open leaf is only paper: its shadow is thin and close.
    const o=flat((W+2*rim)*.5,(H+2*rim)*.5);o.scale(.5,.5);o.translate(rim,rim);o.fillStyle='#fff';o.fillRect(0,0,W,H)
    const made={sheet:g.canvas,shade:yield* shadow(s,5.7,'#231306',.77),under:yield* shadow(o,1.6,'#231306',.62),night:n.canvas}
    this.covers.set(phone,made)
    yield 'work' as const
    return made
  }
  // Everything that lies there, as one picture in the page's own units: with last
  // year's leaf still on it, or open as he leaves it. `draw` adds what lies on it then.
  whole(phone:boolean,last:boolean,draw:(c:C)=>void){
    const {x,y,w,h}=sheetBox(phone,!last),c=sheet(Math.round(w*pressing),Math.round(h*pressing)),r=above(...(phone?[590,1280]:[1600,900]) as [number,number])
    c.imageSmoothingQuality='high';c.scale(pressing,pressing);c.translate(-x,-y)
    this.lie(c,phone,Math.atan2(r.b,r.a),!last)
    if(last)this.leaf(c,phone);else draw(c)
    return c
  }
  // Last year's leaf as the opening wrote it, “faster.” in red pencil and all, while it
  // lies there. How it turns over is in leaf.ts.
  private old=new Map<boolean,HTMLCanvasElement>()
  private backs=new Map<boolean,HTMLCanvasElement>()
  leaf(c:C,phone:boolean){const [W,H]=size(phone);c.drawImage(this.before(phone),0,0,W,H)}
  // Its back: the same paper, nothing on it. The fold is at the right.
  blank(phone:boolean){
    const was=this.backs.get(phone)
    if(was)return was
    const [W,H]=size(phone),c=sheet(W*2,H*2)
    c.scale(2,2);c.save();c.translate(W,0);c.scale(-1,1);c.drawImage(this.art.stock,0,0,W,H)
    shadeLeaf(c,W,H);c.restore()
    c.save();c.globalCompositeOperation='multiply';c.fillStyle=tint(c,0,0,W,0,'#f6e2c0','#fdf0d6','#fff7e6');c.fillRect(0,0,W,H);c.restore()
    for(let i=0;i<300;i++){c.fillStyle='rgba(103,57,34,'+rand(i+41)*.17+')';c.fillRect(rand(i+.7)*W,rand(i+.12)*H,rand(i+7)*2,.8)}
    // It comes up from the desk to the fold.
    c.fillStyle=tint(c,W-46,0,W,0,'#5a2f1200','#5a2f1226','#4a240c70');c.fillRect(W-46,0,46,H)
    paint(c,'M0 0 H'+W+' M0 0 V'+H+' H'+W,null,1.1,'#59321a9c')
    this.backs.set(phone,c.canvas);return c.canvas
  }
  before(phone:boolean){
    const was=this.old.get(phone)
    if(was)return was
    // Of the opening's pages only the one with the quote is printed.
    const paper=new Paper(this.art),[W,H]=size(phone),plates=paper['plates'],none=sheet(1,1).canvas
    for(const page of ['notes','title','written'])plates.set(W+page,none)
    paper.prepare(phone)
    const plate=plates.get(W+'quote')!,c=sheet(plate.width,plate.height)
    c.drawImage(plate,0,0);c.scale(plate.width/W,plate.height/H);shadeLeaf(c,W,H)
    this.old.set(phone,c.canvas);return c.canvas
  }
  // Before the lamp is on, the page is as dark as the room around it.
  dim(c:C,phone:boolean,dark:number){
    if(dark<=0)return
    const {sheet:book,night}=this.cover(phone)
    c.save();c.globalCompositeOperation='multiply';c.globalAlpha=dark
    c.drawImage(night,-rim,-rim,book.width/3,book.height/3)
    c.restore();all(c)
  }
  // In the page's own units. `lean` is how the page is turned in the picture:
  // its shadow falls down and to the right all the same. `open`: last year's leaf lies
  // turned over at its left. `near`: how close it is to that, for the thin shadow under it.
  lie(c:C,phone:boolean,lean:number,open=false,near=open?1:0){
    const {sheet:book,shade,under}=this.cover(phone),x=12*Math.cos(lean)+18*Math.sin(lean),y=18*Math.cos(lean)-12*Math.sin(lean)
    c.drawImage(shade,x-pad,y-pad,shade.width*2,shade.height*2);all(c)
    c.drawImage(book,-rim,-rim,book.width/3,book.height/3);all(c)
    const [W,H]=size(phone)
    if(near>0){c.save();c.globalAlpha*=near;c.drawImage(under,-W-rim+x*.28,-rim+y*.28,under.width*2,under.height*2);c.restore();all(c)}
    if(!open)return
    c.drawImage(this.blank(phone),-W,0,W,H);all(c)
  }
}

// One dot of red pencil, as wax.ts draws it. q: pixels for one unit of the page.
export const crayon=(r:number,i:number,q:number,phone:boolean)=>wax(r,i,q,...dots(phone)[i])
const made=new Map<string,{canvas:HTMLCanvasElement,n:number}>()
const at=(i:number,phone:boolean)=>i+(phone?'tall':'wide'),fine=6
// The last picture has the dots too, for somebody who never saw the desk.
emptied(()=>{made.clear();under=undefined})
export function *prepareDots(phone:boolean){
  for(const i of [0,1,2])if(!made.has(at(i,phone))){made.set(at(i,phone),yield* crayon(dotSize(phone),i,fine,phone));yield 'work' as const}
}
// Under the point the wax comes as far as its circles have gone, the ring first.
let under:C|undefined
export function dot(c:C,x:number,y:number,r:number,i:number,drawn:number){
  if(drawn<=0)return
  const phone=r===dotSize(true),w=made.get(at(i,phone))??now(crayon(r,i,fine,phone))
  made.set(at(i,phone),w)
  if(drawn>=1){c.drawImage(w.canvas,x-w.n,y-w.n,2*w.n,2*w.n);return}
  const W=w.canvas.width,g=under??=sheet(W,W)
  if(g.canvas.width!==W)g.canvas.width=g.canvas.height=W
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,W,W)
  g.setTransform(r*fine,0,0,r*fine,W/2,W/2);g.lineCap=g.lineJoin='round';g.lineWidth=broad*2;g.beginPath()
  const steps=Math.ceil(drawn*turns(i)*30)
  for(let s=0;s<=steps;s++)g.lineTo(...circle(i,1-drawn*s/Math.max(1,steps)))
  g.stroke()
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.drawImage(w.canvas,0,0)
  c.drawImage(g.canvas,x-w.n,y-w.n,2*w.n,2*w.n)
}

// Where the pencil taps the wood beside the page.
export const spotOnWood=(phone:boolean):Point=>phone?[470,330]:[737,303]
// Each tap lands a little beside the last one.
export function landing(i:number,phone:boolean):Point{
  const [x,y]=spotOnWood(phone)
  return [x+9*(rand(i*3.7+.4)-.5)+3*Math.sin(i*.9),y+8*(rand(i*5.3+.8)-.5)+4*Math.cos(i*.7)]
}
// Crumbs of red lead. They stay where they fell.
export function specks(c:C,t:number,phone:boolean,heard:number){
  c.save()
  for(let i=0;i<taps.length;i++){
    const at=taps[i]
    // None from the part of the desk he comes from.
    if(at<heard-1e-6)continue
    if(at>t)break
    const [x,y]=landing(i,phone),n=2+Math.floor(3*rand(i*9.1))
    // A small dull mark where the point struck.
    c.globalAlpha=.34;oval(c,x,y,1.15,.9,'#8e2320',i)
    for(let j=0;j<n;j++){
      const s=i*17+j*5.3,a=rand(s)*6.28,d=3+20*rand(s+1)**1.7
      const u=ease(0,.13,t-at),r=.45+1.25*rand(s+2)**2
      const X=x+d*Math.cos(a)*u,Y=y+d*Math.sin(a)*u-5*Math.sin(Math.PI*u)*rand(s+3)
      c.globalAlpha=.3;oval(c,X+.7,Y+.9,r*1.1,r*.8,'#2a120b',a)
      c.globalAlpha=.75+.25*rand(s+4);oval(c,X,Y,r,r*(.5+.4*rand(s+6)),rand(s+5)>.35?'#c8332c':'#8d1d1e',a)
    }
  }
  c.restore()
}
export {mix,spot}

