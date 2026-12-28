import {safari,type C,type Paints,type Point,paint,spot,tint,oval,sheet,keys,ease,pulse,windowed,mix,type} from './paint.ts'
import {brace,readAlong,pencil,leftGrasp,pinchCorner} from './hands.ts'
import {terminals} from './terminals.ts'
import {sat,rand} from '../stage/math.ts'
import {passing} from './shadow.ts'
import {whole} from '../stage/whole.ts'
import {type Part,emptied,gone} from './kept.ts'
import {there} from './early.ts'
import {finish} from './steps.ts'

const red='#c12829', black='#232028',gray='#514e46'
const graphite='#514338'
const underline:Point[]=[[0,1],[6,.4],[14,0],[22,.15],[30,-.22],[40,-.4],[51,0],[62,1],[69,1.6]]
const five:Point[]=[[30,1],[7,2],[4,23],[12,18],[24,18],[30,25],[30,35],[25,44],[15,50],[6,49],[0,44]]

// Trace each pencil stroke and return the actual writing point, in page coordinates.
function trace(c:C,line:Point[],x:number,y:number,k:number,t:number):Point {
  const n=line.length-1, index=sat(t)*n, path=new Path2D()
  let X=x,Y=y
  for(let i=0;i<=Math.ceil(index*10);i++){
    const at=Math.min(i/10,index),j=Math.min(Math.floor(at),n-1),u=at-j
    const f=(v:number)=>line[Math.min(n,Math.max(0,v))]
    const calc=(a:number,b:number,d:number,e:number)=>b+u*.5*(d-a+u*(2*a-5*b+4*d-e+u*(3*(b-d)+e-a)))
    const axis=(a:number)=>calc(f(j-1)[a],f(j)[a],f(j+1)[a],f(j+2)[a])
    X=x+k*axis(0);Y=y+k*axis(1)
    if(i===0)path.moveTo(X,Y);else path.lineTo(X,Y)
  }
  if(t>0) {
    paint(c,path,null,3*k,graphite)
    c.save();c.translate(.91,.84);paint(c,path,null,2.8*k,'#33241350');c.restore()
  }
  return [X,Y]
}
function grain(c:C,w:number,h:number){
  c.save()
  for(let i=0;i<440;i++){
    c.fillStyle='rgba(103,57,34,'+rand(i+98)*.19+')'
    c.fillRect(rand(i+.3)*w,rand(i+.58)*h,rand(i+12)*2,.8)
  }
  c.restore()
}


function printedTabs(c:C,x:number,y:number,width:number){
  terminals(c,x-width/2,y-width*24/340,width,12,true,true)
}

// In a few steps: the paper itself, the crest, the large type and the grain take Safari 5 to 11 ms each the first time.
function* letterpress(p:Paints,w:number,h:number,edition:'quote'|'title'|'notes'|'unfinished'):Generator<void,HTMLCanvasElement>{
  const c=sheet(w*2,h*2),m=w<550
  c.scale(2,2)
  c.drawImage(p.stock,0,0,w,h)
  c.fillStyle=tint(c,0,0,w*.35,h,'#fac6753d','#ffedb516','#e9b66e46')
  c.fillRect(0,0,w,h)
  yield
  const left=m?31:51
  if(edition==='notes'){
    type(c,'January 2, 2026',left,m?68:58,31,black,'700 Gotham')
    paint(c,'M'+left+(m?' 86 H':' 74 H')+(w-left),null,2,black)
    type(c,'Claude Code',w/2,m?135:114,m?28:27,red,'700 Gotham','center')
    type(c,'Agents running in one terminal',w/2,m?179:146,m?21:25,black,'700 Gotham','center',w-left*2)
    printedTabs(c,w/2,h*.47,m?250:304)
    for(let j=0;j<4;j++)paint(c,'M'+left+' '+h*(.612+j*.073)+'H'+(w-left),null,1,'#7869544a')
    grain(c,w,h)
    return c.canvas
  }
  if(edition==='quote'||edition==='unfinished'){
    const logo=m?52:54
    c.drawImage(p.crest,left,37,logo,logo)
    yield
    if(m){
      type(c,'AATF’s 2025',left+65,58,19,black,'700 Gotham')
      type(c,'AI Year in Review',left+65,82,19,black,'700 Gotham')
    } else type(c,'AATF’s 2025 AI Year in Review',left+68,73,23,black,'700 Gotham')
    paint(c,'M'+left+' 106 H'+(w-left),null,1.9,black)
    if(m){
      type(c,'“2026',left-5,230,86,black)
      type(c,'will be',left+7,313,83,black)
      if(edition==='quote')type(c,'faster.”',left+7,406,93,red,'900 Gotham','left',w-2*left-5)
    }else{
      type(c,'“2026 will be',left-3,234,90,black,'900 Gotham','left',w-2*left-8)
      if(edition==='quote')type(c,'faster.”',left+30,350,127,red)
    }
  }else{
    // Repeat the five terminal windows alongside the January dateline.
    c.drawImage(p.crest,left,33,61,61)
    type(c,'AI News Daily',left+74,72,m?19:22,black,'700 Gotham')
    // The company's own mark, in its colors for light paper, ends where the rule does.
    const mark=m?112:156,tall=mark*p.trendai.height/p.trendai.width
    c.drawImage(p.trendai,w-left-mark,63.5-tall/2,mark,tall)
    yield
    paint(c,'M'+left+' 111 H'+(w-left),null,2,black)
    if(m) {
      type(c,'AATF’s',left,181,54,black)
      type(c,'2026',left-5,283,113,red,'900 Gotham','left',w-left*2)
      type(c,'AI Year',left,369,83,black,'900 Gotham','left',w-left*2)
      type(c,'in Review',left,438,68,black,'900 Gotham','left',w-left*2)
    } else {
      type(c,'AATF’s',left-3,226,82,black)
      type(c,'2026',w-left,226,103,red,'900 Gotham','right')
      type(c,'AI Year in Review',left,311,76,black,'900 Gotham','left',w-left*2)
    }
    const base=h-81
    paint(c,'M'+left+' '+base+'H'+(w-left),null,1.7,black)
    type(c,'January 2, 2026',left,base+45,m?16.5:19,gray,'700 Gotham')
    const row=m?144:206
    printedTabs(c,w-left-row/2,base+39,row)
  }
  yield
  grain(c,w,h)
  return c.canvas
}

// In crease coordinates u measures distance across the curl, v runs along it.
// The loose corner moves first. The crease straightens as it reaches the spine.
// The fingertip and the paper use exactly the same cylindrical projection.
export function fold(w:number,h:number,p:number){
  const angle=.015+.595*(1-ease(.04,.74,p))
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const end=w*cs+h*sn
  const depth=end*p+w*.53*ease(.8,1,p)
  const base=end-depth
  const radius=Math.min(.102*w*Math.sin(Math.PI*p),depth*.37)
  const u0=base+Math.PI*radius/2
  const along=(u:number)=>{
    const s=Math.max(0,u-base)
    return s<Math.PI*radius?base+radius*Math.sin(s/radius):base+Math.PI*radius-s
  }
  const rise=(u:number)=>radius===0?0:radius*(1-Math.cos(Math.min(Math.PI,Math.max(0,u-base)/radius)))
  const roll=along(end),v=h*cs-w*sn-rise(end)*.29
  return {angle,cs,sn,end,base,radius,u0,along,rise,
    x:roll*cs-v*sn,y:roll*sn+v*cs}
}

// The fingers follow the corner until they open. The page then continues
// under its own momentum while the paw eases out of its path.
function grip(w:number,h:number,progress:number){
  const u=sat((progress-.43)/.15)
  return fold(w,h,Math.min(progress,.43)+.15*(u-.5*u*u))
}

export function turn(c:C,front:HTMLCanvasElement,stock:HTMLImageElement,w:number,h:number,p:number){
  if(p===1)return
  if(p===0){c.drawImage(front,0,0,w,h);return}
  const {angle,cs,sn,end,base,radius:r,u0,along,rise}=fold(w,h,p)
  const top=-w-2,bottom=h+2,extent=bottom-top
  const back=new Path2D()
  // Include the actual four corners when clipping a strip through the leaf.
  const start=Math.max(0,u0)
  const samples=[start,Math.PI*r+base,end,w*cs,h*sn]
  for(let i=1;i<16;i++)samples.push(u0+Math.PI*r*i/32)
  const points=samples.filter(u=>u>=start&&u<=end).sort((a,b)=>a-b)
  const high=(u:number)=>Math.max((u*cs-w)/sn,-u*sn/cs)-.29*rise(u)
  const low=(u:number)=>Math.min(u*cs/sn,(h-u*sn)/cs)-.29*rise(u)
  back.moveTo(along(start),high(start))
  for(const u of points)back.lineTo(along(u),high(u))
  for(let i=points.length-1;i>=0;i--)back.lineTo(along(points[i]),low(points[i]))
  back.closePath()

  c.save()
  c.rotate(angle)
  c.save()
  const z=Math.hypot(c.getTransform().a,c.getTransform().b)
  c.shadowBlur=z*r*.52;c.shadowOffsetX=z*r*.43;c.shadowOffsetY=z*r*.32
  c.shadowColor='#35180785'
  paint(c,back,'#744623')
  c.restore()
  whole(c)
  // Draw the unbent page, then the narrow curved face in foreshortened strips.
  c.save()
  c.beginPath();c.rect(-2,top,Math.max(0,base+2.8),extent);c.clip()
  c.rotate(-angle)
  c.drawImage(front,0,0,w,h)
  c.restore()
  whole(c)
  const steps=14
  for(let j=0;j<steps;j++){
    const ds=(u0-base)/steps,s=base+j*ds
    const x=along(s),next=along(s+ds)
    if(next<=x)continue
    c.save()
    c.beginPath();c.rect(x-.35,top,next-x+.75,extent);c.clip()
    c.translate(x,-.29*rise(s))
    c.transform((next-x)/ds,-.29*(rise(s+ds)-rise(s))/ds,0,1,0,0)
    c.translate(-s,0)
    c.rotate(-angle);c.drawImage(front,0,0,w,h)
    c.restore()
  }
  whole(c)
  // The back of the page rolls past the lamp, brightest over the curved edge.
  c.save();c.clip(back)
  c.fillStyle=tint(c,base-2*r,0,base+r,0,'#f1deba','#f7e8c8','#fff3d8','#fff8e6','#efd6aa','#a06e45')
  c.fillRect(-2*w,top,4*w,extent)
  c.globalAlpha=.21
  c.translate(2*base+Math.PI*r,-.58*r);c.scale(-1,1);c.rotate(-angle)
  c.drawImage(stock,-w*.25,-h*.25,w*1.5,h*1.5)
  c.restore()
  paint(c,back,null,.76,'#754524bf')
  c.restore()
  whole(c)
}

function write(c:C,w:number,h:number,at:number) {
  const k=Math.min(h*.21/50,w*.16/30)
  const a=trace(c,five,w*.5-15*k,h*.59,k,(at-12.4)/.9)
  const b=trace(c,underline,w*.41,h*.83,w*.18/69,(at-13.7)/.9)
  return {a,b}
}

export function shadeLeaf(c:C,W:number,H:number){
  c.save()
  c.globalCompositeOperation='multiply'
  c.fillStyle=tint(c,0,0,W,71,'#b87c39a6','#fffce812','#ffeed109','#c2916171')
  c.fillRect(0,0,W,H)
  c.fillStyle=tint(c,0,0,26,0,'#73432a74','#e5b35019','#e5b35000')
  c.fillRect(0,0,26,H)
  c.restore()
}

// Optional lead-in. Once the pencil leaves the frame the normal animation
// owns the page, including the one tap on the printed period.
export type Inscription={
  desk:number
  hold:number
  steady:number
  follow:number
  draw:(c:C,W:number,H:number,plate:HTMLCanvasElement)=>void
  pencil:(c:C,W:number,H:number)=>void
}

// The optional lead-in follows the same inscription through the reverse
// angle. Its first turn fits between the fifth chime and the pencil stroke.
export type NotebookTurn={cut:number,lift:number,settle:number}

export class Paper {
  private plates=new Map<string,HTMLCanvasElement>()
  private press?:{id:string,run:Generator<void,HTMLCanvasElement>}
  // `where`: the only parts of the film in which this one is seen.
  constructor(private p:Paints,readonly notebook?:NotebookTurn,...where:Part[]){emptied(me=>me.clear(),this,...where)}
  prepare(phone:boolean){while(this.print(phone));}
  // The next step of the next plate that is missing. False if there is none.
  print(phone:boolean){
    const w=phone?410:710,h=phone?560:431
    for(const name of ['quote','notes','title'] as const){
      const id=w+name
      if(this.plates.has(id))continue
      if(this.press?.id!==id)this.press={id,run:letterpress(this.p,w,h,name)}
      const {done,value}=this.press.run.next()
      if(done){this.plates.set(id,value);this.press=undefined}
      return true
    }
    // Prepaint the completed sheet once. The first frame of the turn can
    // follow the desk cut without allocating a new large canvas on that frame.
    const id=w+'written'
    if(this.plates.has(id))return false
    const mark=sheet(w*2,h*2)
    mark.drawImage(this.plates.get(w+'notes')!,0,0)
    mark.scale(2,2)
    write(mark,w,h,15)
    this.plates.set(id,mark.canvas)
    return true
  }
  clear(){gone(...this.plates.values());this.plates.clear();this.press=undefined}
  // Safari unpacks a picture beside the page if it is asked before the first drawing.
  unpack(){if(safari)for(const p of [this.p.stock,this.p.crest])p.decode?.().catch(()=>{})}
  // Whether everything printed on it is there.
  get inked(){return there(this.p.stock,this.p.crest,this.p.trendai)}
  // Project the same piece of paper into desk coordinates once. Supersampling
  // here keeps the oblique pencil marks stable even during a slow camera move.
  deskSheet(phone:boolean,written:boolean){
    const key=(phone?410:710)+(written?'written':this.notebook?'quote':'notes')
    if(!this.plates.has(key))this.prepare(phone)
    if(!this.plates.has(key+'desk')){
      const view=sheet(579*3,154*3)
      view.scale(3,3)
      view.transform(-302,-58,277,-96,302,154)
      view.drawImage(this.plates.get(key)!,0,0,1,1)
      const filtered=sheet(579*2,154*2)
      filtered.imageSmoothingQuality='high'
      filtered.drawImage(view.canvas,0,0,579*2,154*2)
      this.plates.set(key+'desk',filtered.canvas)
    }
    return this.plates.get(key+'desk')!
  }
  draw(c:C,w:number,h:number,t:number,reduced:boolean,
       nextLeaf?:(c:C,W:number,H:number,cover:HTMLCanvasElement)=>void,copy?:Inscription) {
    const aspect=w/h,m=aspect<1.01
    const intro=t<7, writing=t>=7&&t<19
    const W=m?410:710, H=m?560:431
    if(!this.plates.has(W+'written'))this.prepare(m)
    const plate=(name:'notes'|'title'|'quote'|'written')=>this.plates.get(W+name)!
    const push=reduced?0:intro?1-ease(0,2.95,t):writing?.91-.19*ease(11.8,15.6,t):1-ease(45.1,48.32,t)
    const title=!intro&&!writing
    // The camera keeps closing in, very slowly, for as long as he reads.
    const drift=reduced||!title?0:ease(46.5,49.5,t)*Math.max(0,t-46.5)/16.5
    const leaf=writing?this.notebook:undefined
    const curl=!leaf?1:reduced?+(t>=(leaf.lift+leaf.settle)*.5):ease(leaf.lift,leaf.settle,t)
    const zoom=1+(m?.071:intro?.159:writing?.135:.091)*push+(m?.02:.034)*drift
    const roll=(intro?-.064:writing?-.045:-.027)*push+.011*drift
    const cx=w*.515,cy=h*(m?.467:title?.488:.496)
    const fit=Math.min(w/(W*(m?1.16:1.25)),h/(H*(title&&!m?1.31:1.27)))
    const z=fit*zoom
    // One camera above the entire desk. The wood grain, book and
    // resting pencil must keep their positions relative to one another.
    c.save()
    c.translate(cx,cy)
    c.scale(zoom,zoom)
    c.rotate(roll)
    c.translate(-cx,-cy)
    const grain=copy?.desk??1
    if(grain>0){
      // Use the clear patch of timber in front of the CRT. The top of this
      // illustration contains a second, green lamp and a different book.
      const wood=this.p.desk
      const k=Math.max(w/(wood.width*.68),h/(wood.height*.636))
      const dw=wood.width*k,dh=wood.height*k
      c.save()
      c.globalAlpha*=grain
      c.drawImage(wood,w/2-dw*.47,h/2-dh*.645,dw,dh)
      c.restore()
    }
    c.save()
    c.translate(cx,cy)
    c.scale(fit,fit)
    c.rotate(m?-.010:-.044)
    c.translate(-W/2,-H/2)
    if(title){
      // The pencil rolled clear of the sheet in the preceding reverse angle.
      c.save();c.translate(W*.838,H*1.088);c.rotate(Math.PI+(m?.049:.019))
      const len=m?184:246
      spot(c,len*.52,-8,len*.61,16,'#2d1209ad','#29160e00')
      pencil(c,0,0,0,len)
      c.restore()
    }
    // Offset paper leaves, book board and the shadow cast by the cover.
    c.save()
    // Shadow offsets are measured in screen pixels, outside the transform.
    c.shadowOffsetX=z*(12*Math.cos(roll)-18*Math.sin(roll))
    c.shadowOffsetY=z*(12*Math.sin(roll)+18*Math.cos(roll))
    c.shadowBlur=23*z;c.shadowColor='#231306c4'
    c.fillStyle='#57231a';c.fillRect(-7,-5,W+19,H+24)
    c.restore()
    whole(c)
    for(let i=5;i>=0;i--){
      c.fillStyle=i%2===0?'#ffe7b4':'#cda97e'
      c.fillRect(i*.85,i*2.56,W+2,H+1.5)
      c.strokeStyle='#643915';c.lineWidth=.72;c.strokeRect(i*.85,i*2.56,W+2,H+1.5)
    }
    if(copy){
      const key=W+'unfinished'
      if(!this.plates.has(key))this.plates.set(key,finish(letterpress(this.p,W,H,'unfinished')))
      c.drawImage(this.plates.get(key)!,0,0,W,H)
      copy.draw(c,W,H,plate('quote'))
    }else c.drawImage(plate(intro?'quote':writing?'notes':'title'),0,0,W,H)
    // The spine shade falls on the bound paper, never on the airborne leaf.
    shadeLeaf(c,W,H)
    whole(c)
    const progress=reduced?+(t>45.82):ease(45.08,46.74,t)
    if(nextLeaf)nextLeaf(c,W,H,plate('title'))
    else if(title)turn(c,plate('written'),this.p.stock,W,H,progress)
    else if(curl<1)turn(c,plate('quote'),this.p.stock,W,H,curl)

    if(title&&!reduced)passing(c,W,H,t)

    // The right paw takes the corner and then braces the newly exposed leaf.
    const reach=leaf?(reduced?1-curl:1-ease(leaf.settle-.16,12.4,t)):0
    const support=(release:number,right:boolean,height:number)=>{
      if(release>=1)return
      const press=reduced?0:pulse(t,4.74,.19)+pulse(t,12.82,.42)+pulse(t,14.27,.43)
      const ax=(intro?-10:5)-214*release
      const ay=H*height+release*153
      c.save()
      if(right){c.translate(W,0);c.scale(-1,1)}
      if(copy)c.translate(-release*W*.75,release*H*.23)
      if(leaf&&reach)c.translate(-reach*W*.26,reach*H*.44)
      brace(c,ax,ay,m?.383:.505,-release*.27+.019*press,release)
      c.restore()
    }
    if(copy){
      // Below the unfinished line, clear of the closing quotation mark.
      support(1-copy.hold,true,.87)
      support(1-copy.steady,false,.635)
    }else support(leaf?reach:reduced?progress:ease(45.19,45.92,t),writing,intro?.635:.49)

    copy?.pencil(c,W,H)
    if(intro&&(!copy||copy.follow>0)){
      // Follow the two (three in portrait) baselines. The finger pauses on the
      // last word, lifts hesitantly, then taps the full stop once at 4.74 s.
      const at=reduced?3.46:t
      const sweep=m?
        keys(at,[[0,183],[.4,229],[.91,296],[1.22,104],[1.93,288],[2.26,85],[3.16,316]]):
        keys(at,[[0,163],[.46,212],[1.52,589],[1.97,116],[3.16,461]])
      const baseline=m?
        keys(at,[[0,445],[.43,244],[.99,240],[1.27,333],[1.91,326],[2.28,426],[3.12,422]]):
        keys(at,[[0,423],[.47,253],[1.54,246],[1.98,376],[3.07,368]])
      const leave=ease(5.98,6.86,at)
      const lift=keys(at,[[0,.65],[.46,.15],[3.1,.08],[3.86,.05],[4.49,1],[4.62,.86],[4.74,0],[4.89,.11],[5.26,.07],[5.85,.07],[6.53,.8]])
      const pressure=pulse(at,4.74,.078)
      const flex=.12+.58*lift+.25*pressure
      const x=sweep+lift*4-4*pressure+leave*W*.37+6*pulse(at,4.39,.31)
      const y=baseline-lift*14-pressure*13+leave*H*.5
      const roll=-.38+.66*sweep/W+.047*pressure+.076*lift-.34*leave-.18*pulse(at,.21,.19)
      if(copy)c.translate((1-copy.follow)*W*.14,(1-copy.follow)*H*1.18)
      readAlong(c,x,y,m?.417:.536,roll,flex,lift)
    }
    if(writing){
      const at=reduced?(t<12.84?12.3:t<14.16?13.46:14.8):t
      const {a:first,b:second}=write(c,W,H,at)
      if(!reduced){
        const u=ease(13.3,13.7,at),out=ease(14.6,15.61,at)
        // Keep the pencil clear of the moving paper, then lower its tip
        // onto the same first point as the original five.
        const clear=leaf?1-ease(leaf.settle-.27,12.4,at):0
        const rollBack=Math.sin(curl*Math.PI)*clear
        const lift=.32*Math.sin(Math.PI*u)+.32*(1-ease(12.06,12.4,at))+out+.51*clear
        const x=mix(first[0],second[0],u)-out*W*.22-W*.34*clear-14*rollBack
        const y=mix(first[1],second[1],u)-lift*48+(H*.46+39)*clear+7*rollBack
        const pressure=(1-lift)*(.7+.29*Math.sin((at-12.4)*7.82))
        // Lower the eraser over the first stroke so the label remains readable.
        const flatten=windowed(at,13.08,13.58,13.91,14.66)
        const angle=mix(-.32,-.575,ease(12.45,13.17,at))+.24*flatten+
          .15*(x/W-.5)+.045*Math.sin((at-12.4)*5.9)-lift*.065
        // Reverse angle. The hand on our right in the desk shot is his left.
        leftGrasp(c,[x,y],angle,m?.269:.351,lift,pressure)
      }
    }
    if(leaf&&!reduced&&curl<1){
      const a=(t-leaf.lift)/(leaf.settle-leaf.lift)
      const corner=grip(W,H,curl)
      const leave=ease(.50,.85,a),enter=1-ease(-.12,.09,a)
      const open=enter+ease(.44,.62,a)
      const x=corner.x+5+leave*W*.71+enter*5
      const y=corner.y-5+ease(.57,.88,a)*(H+115)-enter*12
      pinchCorner(c,x,y,m?.58:.82,.22-.47*curl+.43*leave,open,Math.sin(curl*Math.PI))
    }
    if(!reduced&&t>=44.97&&t<46.74){
      const corner=grip(W,H,progress)
      const withdraw=ease(45.94,46.58,t)
      const open=1-ease(44.97,45.22,t)+ease(45.84,46.12,t)
      const x=corner.x+10+withdraw*W*.34
      const y=corner.y-5+withdraw*(H+240)
      pinchCorner(c,x,y,m?.58:.82,.22-.47*progress+.46*withdraw,open,Math.sin(progress*Math.PI))
    }
    c.restore()
    if(copy)c.globalAlpha*=copy.desk
    c.globalCompositeOperation='screen'
    spot(c,w*.32,h*.16,w*.41,h*.52,'#ffcd6517','#ffcf6500')
    for(let j=1;j<=22;j++){
      const u=rand(j)*6.28+(reduced?0:t*.63)
      oval(c,w*(rand(j+.15)*.42+.02*Math.cos(u)),h*(rand(j+8)*.9+.06*Math.sin(u)),w*.001,w*.001,'#ffe99e4a')
    }
    c.restore()
  }
}
