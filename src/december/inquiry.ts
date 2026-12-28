import {type Set,type C,TAU,edge,brass,pearl,cyan,gold,paint,line,text,tint,oval,rect,dissolve,
  halo,sparkle,specks,enamel,spot,bench,camera,locate,bolt,pulse,ease,mix,rand,track} from './stage.ts'
import {sky,figure,label,berths,progress,flare,names} from './genome.ts'
import {study,descend,down} from './oversight.ts'
import {at} from './timing.ts'

function glass(c:C,t:number){
  const g=tint(c,-194,0,194,0,'#93edf6c7','#e9f9efe9','#50bdca82','#b9e6e947','#3dabbb90','#91deeeb7','#f7edd49f')
  const ink='#233440'
  // Keep the back wall visible through the bottom, then lay in the
  // front lip and the long moving reflections after the base.
  spot(c,6,64,271,67,'#111727ef','#21213100')
  oval(c,0,60,194,51,'#172a39ad',0,5,ink)
  oval(c,0,53,192,50,g,0,3,'#98e4ea')
  oval(c,0,53,177,45,'#13333e44',0,2,'#eff7de9b')
  paint(c,'M-194 0A194 51 0 0 1 194 0L194 54A194 51 0 0 0 -194 54Z',g,3,ink)
  oval(c,0,0,194,51,'#a9eeff21',0,5,ink)
  paint(c,'M-194 0A194 51 0 0 0 194 0L194 56A194 51 0 0 1 -194 56Z',g,4,ink)
  oval(c,0,0,194,51,'#a0eeff15',0,3.5,'#e2fff6')
  oval(c,0,0,186,47,'#a4ffee0e',0,2.3,'#2b4d5f')
  paint(c,'M-181 25Q-116 56 -9 55M158 41Q125 54 92 57',null,5,'#fcf9d3ad')
  paint(c,'M-180 67Q-129 92 -17 96M105 91Q156 82 173 69',null,4,'#90f5ed')
  for(let i=0;i<6;i++){
    const angle=TAU*i/6-.72+t*.17
    const x=188*Math.cos(angle),y=53*Math.sin(angle),r=(.63+.34*Math.sin(t*3.7+i*7))*23
    halo(c,x,y,r*2,r*2,'cyan')
    sparkle(c,x,y,r,.19)
  }
}

// Three finds leave the sky as cards. Hundreds more are already filed behind.
export const order=[0,1,2]
export const arrival=(i:number)=>4.92+i*.24
export const landing=.86,drop=7.4
// The scissors hang below the drawer. Their card comes up on our side of it,
// clear of the front edge and of the card next to it, and then drops in.
export const over=.57,lip=-36
export function flight(i:number,t:number,z:number){
  const [bx,by,k]=berths[i],from=arrival(i),knock=5*pulse(t,from+landing+.04,.06)
  const u=ease(from,from+(i===2?over:landing),t)
  const angle=(1-u)*u*(i-1)*.7+(i-1)*.03*u,rest=-246+246*i
  const common={u,angle,m:mix(k,.68,u),grow:mix(1.5,1,u)}
  if(i===2)return {...common,ahead:t<from+over,
    X:track(t,[[from,bx/z],[from+.46,rest+36],[from+over+.03,rest+36],[from+landing,rest]]),
    Y:track(t,[[from,by/z],[from+over,-200],[from+landing,-146,260]])+knock}
  return {...common,ahead:false,X:mix(bx/z,rest,u),Y:mix(by/z,-146,u)-120*Math.sin(Math.PI*u)*(1-.4*i)+knock}
}
function card(c:C,i:number,t:number,face=1){
  const w=262,h=236
  rect(c,-w/2,-h/2,w,h,12,tint(c,0,-h/2,0,h/2,'#12324c','#0b2136','#081829'),3.4,'#e9b765')
  rect(c,-w/2+8,-h/2+8,w-16,h-16,7,null,1.4,'#8fd8dd88')
  // The card to its left covers 16 units of each of the other two.
  const open=i?8:0,size=i===1?.64:.68
  c.save();c.beginPath();c.rect(-w/2+9,-h/2+9,w-18,h-18);c.clip()
  c.translate(i===2?-14:i===1?6:0,-22);c.scale(size,size);figure(c,i,t,face,false);c.restore()
  text(c,names[i],open,h/2-28,16.6,pearl,'600 Jet','center',w-26)
}
function filed(c:C,t:number){
  // The back of the drawer fills from front to back.
  for(let i=43;i>=0;i--){
    const v=ease(5.5+i*.034,5.72+i*.034,t)
    if(!v)continue
    const x=-300+((i*137)%600)*.985,y=-262-i*1.35+rand(i*9)*20+90*(1-v),w=96+rand(i*3)*44
    dissolve(c,v,()=>{
      rect(c,x-w/2,y,w,214,6,i%3?'#dcb57c':'#f3d79e',2,'#5b3323')
      rect(c,x-w/2+7,y+7,w*.42,11,3,['#357f8b','#b5472a','#5f77a8','#c98b34'][i%4])
      line(c,[x-w/2+8,y+27],[x+w/2-12,y+27],2.4,'#7a4f35aa')
    })
  }
}
function drawer(c:C,t:number){
  spot(c,0,92,452,50,'#0a1018d9','#0d151f7a','#10192400')
  // Dark right along the lower edge, or the box would hover.
  for(const x of [-250,0,250])spot(c,x,77,x?166:300,21,'#0a0d14c8','#0a0d1478','#0a0d1400')
  rect(c,-372,-92,744,170,15,enamel(c,-88,74),4,edge)
  filed(c,t)
}
function front(c:C){
  rect(c,-378,-14,756,92,8,tint(c,0,-24,0,82,'#cb844b','#a05123','#613220'),3,edge)
  rect(c,-386,-26,772,18,4,brass(c,-26,-8),3,edge)
  for(const dir of [-1,1])bolt(c,348*dir,34,8,dir*.4)
  rect(c,-262,4,524,62,7,brass(c,-6,74),2.4,edge)
  text(c,'Claude Conjectures',0,48,45,edge,'900 Gotham','center',500)
}
// The pipette sits on the end of a long steel tube that reaches in from
// beyond the top right corner, past the words on the card. `far` is how much
// of a way that is: to the top of the frame or to its side, whichever is less.
export const lean=.46
export const beyond=({w,x,y,k}:{w:number,x:number,y:number,k:number})=>40+Math.min(
  ((y/k/.9+196)/.94-60)/Math.cos(lean),(((w-x)/k/.9-206)/.94-54)/Math.sin(lean))
export const pipette=(t:number,far:number)=>t<7.3?
  track(t,[[6.04,far],[6.58,235,-620],[6.95,0]]):
  track(t,[[7.72,0],[8.2,235,820],[8.8,far,2600]])
function assay(c:C,t:number,far:number){
  // One drop, one answer. This is the experiment the grants pay for.
  const fall=ease(7.02,drop,t),lit=ease(drop-.02,drop+.4,t)
  c.save();c.translate(0,0);glass(c,t)
  dissolve(c,lit,()=>{
    c.save();c.globalCompositeOperation='screen'
    spot(c,54*(1-lit),26,60+124*lit,58,'#6dffb0c6','#1f9f6200');c.restore()
    for(let i=0;i<3;i++){
      const u=(t-7.38-i*.26)/.9
      if(u>0&&u<1)dissolve(c,1-u,()=>paint(c,'M-'+(170*u)+' 22A'+(170*u)+' '+(43*u)+' 0 1 0 '+(170*u)+' 22A'+(170*u)+' '+(43*u)+' 0 1 0 -'+(170*u)+' 22Z',null,4,'#d8ffe6'))
    }
  })
  const back=pipette(t,far)
  if(back<far){
    c.save();c.translate(54,-60);c.rotate(lean);c.translate(0,-back)
    rect(c,-6,-268-2*far,12,2*far+8,3,tint(c,-6,0,6,0,'#51707b','#e4efe4','#8aa3a5','#2c4351'),2.4,edge)
    rect(c,-9,-250,18,196,6,tint(c,-9,0,9,0,'#d8fff6cc','#7fc9cf88','#e9fffbcc'),2.6,edge)
    rect(c,-7,-150,14,94,4,'#4fe08fcc')
    paint(c,'M-9 -54L-3.5 -4H3.5L9 -54Z','#bff5ecaa',2.4,edge)
    rect(c,-14,-268,28,30,8,brass(c,-268,-238),2.6,edge)
    rect(c,-10,-284,20,16,4,brass(c,-284,-268),2.4,edge)
    c.restore()
    if(fall>0&&fall<1)oval(c,54,mix(-56,24,fall*fall),7,10,'#7affb0',0,2,'#1f6d4b')
  }
  c.restore()
}
function catalog(s:Set){
  const {c,t}=s
  const down=ease(4.78,5.72,t),last=ease(8.05,9.8,t)
  if(down<1)sky(s,t)
  if(down>0)dissolve(c,down,()=>{
    const q=s.c;q.save()
    camera(s,1.06+.1*(1-down)+.4*last,-24*last,30*last)
    bench(s,'lab',.742,8,.41,1.19)
    q.restore()
  })
  // On an iPad held sideways the words need more room beside the drawer.
  const tight=s.w<1.2*s.h?0:ease(1.7,1.46,s.w/s.h),z=.9+(.75-.2*tight)*last
  c.save()
  locate(s,z,(100*tight-22)*last,-12+92*last*z)
  if(down>0)dissolve(c,down,()=>{c.save();c.translate(0,-10);drawer(c,t);c.restore()})
  const find=(i:number,near:boolean)=>{
    const {X,Y,angle,u,m,grow,ahead}=flight(i,t,z),seen=progress(i,t)
    if(seen<=0||ahead!==near)return
    c.save();c.translate(X,Y)
    c.rotate(angle)
    if(u<1)dissolve(c,1-ease(.1,.42,u),()=>{
      halo(c,0,0,250*m*flare(i,t),150*m*flare(i,t),'gold')
      c.save();c.scale(m,m);figure(c,i,t,seen);c.restore()
      label(c,i,ease(.82,1,seen),[78,142,138][i])
    })
    if(u>.1)dissolve(c,ease(.1,.42,u),()=>{c.scale(grow,grow);card(c,i,t)})
    c.restore()
  }
  for(const i of [2,1,0])find(i,false)
  if(down>0)dissolve(c,down,()=>{c.save();c.translate(0,-10);front(c);c.restore()})
  find(2,true)
  if(down>0)dissolve(c,down,()=>{
    c.save();c.translate(206,196);c.scale(.94,.94);assay(c,t,beyond(s));c.restore()
  })
  specks(c,t,19)
  c.restore()
}

// The drawer stays where it is while the camera goes down to the next story.
const length=at.oversight-at.grants
export function grants(s:Set){
  const t=s.t-length
  if(t<down[0])return catalog(s)
  descend(s,t,catalog,q=>study({...q,t}))
}
export function oversight(s:Set){
  if(s.t>=down[1])return study(s)
  descend(s,s.t,q=>catalog({...q,t:s.t+length}),study)
}
export {job,dropped,square} from './oversight.ts'
