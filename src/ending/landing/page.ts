import {type C,type Paints,type Point,ease,mix,oval,paint,sheet,spot,tint,type} from '../../overture/paint.ts'
import {Paper} from '../../overture/paper.ts'
import {rand} from '../../stage/math.ts'
import {cues,taps} from './times.ts'
import {shadow} from './shadow.ts'
import {flat,now} from './slice.ts'
const rubber=(at:number)=>cues.eraser.includes(at)

export const size=(phone:boolean):Point=>phone?[410,560]:[710,431]
// The line under the print where "faster." stood a year ago.
export const line=(phone:boolean)=>phone?{x:38,y:406,size:93}:{x:81,y:350,size:127}
// The word that went through to this page. It stands a little higher than the
// place where he points now: his three dots come to lie under its letters.
export const pressed=(phone:boolean)=>phone?{x:38,y:382,size:91}:{x:84,y:322,size:116}
export const dots=(phone:boolean):Point[]=>{
  const {x,y,size}=line(phone),k=size/127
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
  c.drawImage(p.crest,left,37,logo,logo)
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
  const phone=w/h<1.01,[W,H]=size(phone),zoom=phone?1.071:1.159,fit=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27))
  return new DOMMatrix().translate(w*.515,h*(phone?.467:.496)).rotate((-.064+(phone?-.010:-.044))*180/Math.PI).scale(fit*zoom).translate(-W/2,-H/2)
}
// Clear space around the book's own sheet, and around its shadow.
const rim=12,pad=60
// The book of the opening with this year's page in it. The book, its shadow,
// the desk and the paws are the opening's own drawing code.
export class Page{
  readonly paper:Paper
  private covers=new Map<boolean,{sheet:HTMLCanvasElement,shade:HTMLCanvasElement,night:HTMLCanvasElement}>()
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
    const made={sheet:g.canvas,shade:yield* shadow(s,5.7,'#231306',.77),night:n.canvas}
    this.covers.set(phone,made)
    return made
  }
  // Before the lamp is on, the page is as dark as the room around it.
  dim(c:C,phone:boolean,dark:number){
    if(dark<=0)return
    const {sheet:book,night}=this.cover(phone)
    c.save();c.globalCompositeOperation='multiply';c.globalAlpha=dark
    c.drawImage(night,-rim,-rim,book.width/3,book.height/3)
    c.restore()
  }
  // In the page's own units. `lean` is how the page is turned in the picture:
  // its shadow falls down and to the right all the same.
  lie(c:C,phone:boolean,lean:number){
    const {sheet:book,shade}=this.cover(phone),x=12*Math.cos(lean)+18*Math.sin(lean),y=18*Math.cos(lean)-12*Math.sin(lean)
    c.drawImage(shade,x-pad,y-pad,shade.width*2,shade.height*2)
    c.drawImage(book,-rim,-rim,book.width/3,book.height/3)
  }
}

// One dot of red pencil. The tip lands, gives, turns a little and leaves.
// Wax lies on the tops of the paper's grain, so the edge is never a circle.
// q: pixels for one unit of the page. Close up there is more to see in it.
export function crayon(r:number,seed:number,q=4){
  const n=Math.ceil(r*(q>8?1.3:2.9)),c=sheet(n*2*q,n*2*q),fine=q>8
  c.scale(q,q);c.translate(n,n)
  const edge=(a:number,k:number)=>r*k*(1+.055*Math.sin(3*a+seed)+.04*Math.sin(5*a+seed*2.3)+.02*Math.sin(11*a+seed*5))
  const blob=(k:number)=>{
    const p=new Path2D()
    for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,d=edge(a,k);p.lineTo(d*Math.cos(a)*1.03,d*Math.sin(a)*.97)}
    return p
  }
  c.fillStyle='#c12829';c.fill(blob(.93))
  c.save();c.clip(blob(1.02))
  // Turns of the tip.
  for(let i=0;i<34;i++){
    const q=rand(i*3.1+seed),a=rand(i*7.7+seed)*6.28
    c.strokeStyle=i%3?'#a51d22':'#d8403a';c.globalAlpha=.16+.3*rand(i+seed*9);c.lineWidth=.35+.8*rand(i*2.2+seed)
    c.beginPath();c.ellipse(.12*r*Math.cos(a),.12*r*Math.sin(a),r*(.16+.84*q),r*(.14+.8*q),seed,a,a+1.4+2.6*rand(i*5+seed));c.stroke()
  }
  if(fine)for(let i=0;i<420;i++){
    // Ridges of wax: each has a lit side and a dark one.
    const q=Math.sqrt(rand(i*2.3+seed*3)),a=rand(i*9.1+seed)*6.28,turn=.25+1.5*rand(i*4.7+seed),ox=.10*r*Math.cos(a*3),oy=.10*r*Math.sin(a*3)
    for(const [d,color,alpha] of [[.11,'#7d1016',.42],[-.05,'#f0776a',.34]] as const){
      c.strokeStyle=color;c.globalAlpha=alpha*(.3+.7*rand(i+seed*7));c.lineWidth=.10+.20*rand(i*6.1)
      c.beginPath();c.ellipse(ox+d,oy+d,r*q,r*q*.95,seed,a,a+turn);c.stroke()
    }
  }
  c.globalAlpha=1
  c.restore()
  if(fine)for(let i=0;i<90;i++){
    // Crumbs beside it.
    const a=rand(i*3.3+seed)*6.28,d=r*(.96+.16*rand(i*5.9+seed)**2),k=.08+.28*rand(i*7.7)**2
    c.globalAlpha=.5+.5*rand(i);oval(c,d*Math.cos(a)*1.03,d*Math.sin(a)*.97,k,k*.7,rand(i+3)>.4?'#c12829':'#8f1b20',a)
  }
  c.globalAlpha=1
  // The paper's grain stays bare here and there, most of all at the edge.
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<260;i++){
    const a=rand(i*1.9+seed)*6.28,d=r*Math.sqrt(rand(i*4.3+seed))*1.05
    c.globalAlpha=(.1+.6*rand(i+seed))*ease(.35,1,d/r)
    c.beginPath();c.ellipse(d*Math.cos(a),d*Math.sin(a),.3+.7*rand(i*8+seed),.18+.3*rand(i*6+seed),rand(i)*3,0,7);c.fill()
  }
  if(fine)for(let i=0;i<2600;i++){
    const a=rand(i*1.3+seed*2)*6.28,d=r*Math.sqrt(rand(i*3.9+seed*2))*1.05
    c.globalAlpha=(.10+.75*rand(i*2+seed))*(.16+.84*ease(.55,1,d/r))
    c.beginPath();c.ellipse(d*Math.cos(a),d*Math.sin(a),.07+.26*rand(i*8+seed*2),.05+.12*rand(i*6+seed*2),rand(i*4)*3,0,7);c.fill()
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  return {canvas:c.canvas,n}
}
const wax=new Map<string,ReturnType<typeof crayon>>()
export const forgetDots=()=>wax.clear()
export function *prepareDots(phone:boolean){
  const r=dotSize(phone)
  for(const i of [0,1,2])if(!wax.has(i+':'+r)){wax.set(i+':'+r,crayon(r,i*2.7+1.3));yield 'work' as const}
}
export function dot(c:C,x:number,y:number,r:number,i:number,grown:number){
  if(grown<=0)return
  const key=i+':'+r
  let w=wax.get(key)
  if(!w)wax.set(key,w=crayon(r,i*2.7+1.3))
  c.save();c.translate(x,y)
  c.globalAlpha*=Math.min(1,grown*1.6);const k=.5+.5*grown
  c.scale(k,k)
  c.drawImage(w.canvas,-w.n,-w.n,2*w.n,2*w.n)
  c.restore()
}

// Where the pencil taps the wood beside the page.
export const spotOnWood=(phone:boolean):Point=>phone?[74,640]:[-50,270]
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
    if(at<heard-1e-6||at<10.7||rubber(at))continue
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
