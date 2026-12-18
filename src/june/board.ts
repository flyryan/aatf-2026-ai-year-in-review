import {type C,ease,mix,oval,paint,spot,tint,type} from '../overture/paint.ts'
import {bevel} from './train.ts'
import {cues} from './timing.ts'

const ink='#151923',cream='#fff0c8',gold='#ffca71'
function box(c:C,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,stroke=ink,weight=1.5){
  c.beginPath();c.roundRect(x,y,w,h,r)
  c.fillStyle=fill;c.fill()
  if(weight){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()}
}
const cellH=43
// Each ticket has a stationary top and bottom half. A departing leaf
// folds down to the axle before the incoming one unfolds below it.
function ticket(c:C,x:number,y:number,width:number,label:string,from:string,progress:number,size:number,color=cream){
  c.save();c.translate(x,y)
  box(c,0,-cellH/2-2,width,cellH+4,4,'#090d14','#715940',1.35)
  function half(text:string,side:number,fold=1){
    if(fold<=.005)return
    c.save()
    c.scale(1,fold)
    c.beginPath();c.rect(1.4,0,width-2.8,side*cellH*.5);c.clip()
    c.fillStyle=side<0?tint(c,0,-22,0,0,'#434546','#222830'):tint(c,0,0,0,24,'#121922','#2c3138')
    c.fillRect(1,-22,width-2,44)
    if(text)type(c,text,width*.5,size*.35,size,color,'600 Jet','center',width-9)
    if(fold<.999){
      c.fillStyle='rgba(10,9,11,'+(.58*(1-fold))+')';c.fillRect(0,-23,width,46)
    }
    c.restore()
  }
  if(progress<=0||progress>=1){
    half(progress>=1?label:from,-1);half(progress>=1?label:from,1)
  }else{
    const angle=Math.cos(progress*Math.PI)
    half(label,-1);half(from,1)
    if(angle>0)half(from,-1,angle);else half(label,1,-angle)
  }
  c.fillStyle='#090d17d4';c.fillRect(0,-.6,width,1.25)
  for(const u of [1,width-4]){
    c.fillStyle='#b19461';c.fillRect(u,-3,2.8,6)
  }
  c.restore()
}

function row(c:C,t:number,i:number){
  const y=i?218:101,at=cues.flips[i]
  const step=(n:number)=>ease(at+.102*n,at+.38+.108*n,t)
  c.save()
  if(i){
    c.globalAlpha*=ease(at-.29,at+.12,t)
    type(c,'MATCHES',-223,y-38,17.1,'#d6c19b','600 Jet')
    type(c,'MIU HIRANO   ·   JAPAN',222,y-38,16,'#d6c19b','600 Jet','right')
  }else{
    // Leave the April 2025 tournament visible above the new results.
    // The Nature paper was published a year after those matches.
    type(c,'ACE',-220,35,16,'#d6c19b','600 Jet')
    type(c,'PROS BEATEN',222,35,16,'#d6c19b','600 Jet','right')
    type(c,'APR',-160,66,21,cream,'600 Jet','center')
    type(c,'2025',-43,66,21,cream,'600 Jet','center')
    for(const [label,x] of [['0',46],['OF',121],['2',197]] as const)
      type(c,label,x,66,21,cream,'600 Jet','center')
  }
  c.restore()
  if(!i){
    ticket(c,-225,y,129,'FEB–APR','',step(0),25,cream)
    ticket(c,-91,y,95,'2026','',step(1),27,cream)
    ticket(c,17,y,59,'7','',step(2),37,gold)
    ticket(c,82,y,79,'OF','',step(3),23)
    ticket(c,167,y,59,'8','',step(4),37)
  }else{
    ticket(c,-225,y,109,'APR 21','',step(0),24,gold)
    ticket(c,-106,y,71,'ACE','',step(1),27)
    ticket(c,-29,y,45,'2','',step(2),37,gold)
    ticket(c,24,y,143,'HIRANO','',step(3),29)
    ticket(c,174,y,52,'0','',step(4),37)
    c.save()
    for(const j of [0,1]){
      c.globalAlpha=ease(at+.91+j*.55,at+1.3+j*.55,t)
      type(c,j?'11–3    11–7':'11–6    11–3',j?103:-103,y+45,16.7,'#e4d2a7','600 Jet','center')
    }
    c.restore()
  }
}

// A mechanical table-tennis automaton crowns the departure board.
// Its blade meets the ball at the two ends of the arc. Each rebound
// lands on the rail exactly 400 or 410 ms later.
export const rallyAt=(t:number)=>{
  const a=cues.hits,b=cues.returns
  const times=[13.21,a[0],b[0],a[1],b[1],15.57]
  const x=[-19,-83.1,0,83.1,0,-100]
  const y=[7,-25,3,-25,3,-12]
  const i=Math.min(4,Math.max(0,times.findLastIndex(q=>q<=t)))
  const u=Math.max(0,Math.min(1,(t-times[i])/(times[i+1]-times[i])))
  const lift=[31,8.2,8.2,8.2,17.4][i]
  return {x:mix(x[i],x[i+1],u),y:mix(y[i],y[i+1],u)-4*u*(1-u)*lift}
}
function emblem(c:C,t:number){
  c.save();c.translate(0,8)
  const {x,y}=rallyAt(t)
  paint(c,'M-103 12.2H103',null,2.65,'#c19659')
  paint(c,'M-103 11.2H103',null,1,'#f6dfa0')
  for(const side of [-1,1]){
    const q=cues.hits[side===-1?0:1]
    const sweep=ease(q-.21,q+.16,t)-ease(q+.16,q+.52,t)
    c.save();c.translate(110*side,6);c.scale(-side,1)
    c.rotate(-.39+.70*sweep)
    paint(c,'M-4 5L2 -18L10 -17L5 7Z','#c28b53',1.9)
    oval(c,10,-29,8,19,'#ad4632',.2,2,'#e9b878')
    c.fillStyle='#fda569';c.fillRect(9,-43,1.35,24)
    c.restore()
    oval(c,110*side,6,5,5,'#c78e50',0,1.4,ink)
  }
  c.globalAlpha*=ease(13.18,13.42,t)*(1-ease(15.22,15.57,t))
  spot(c,x,y,24,24,'#ffe4b596','#ffeac300')
  oval(c,x,y,7.8,7.8,tint(c,x,y-8,x+4,y+7,'#fffdeb','#fff9e2','#ddac70'),0,1,ink)
  c.restore()
}

export function board(c:C,t:number){
  c.save()
  const timber=tint(c,0,0,0,284,'#b57942','#684429','#493024','#93552e')
  const metal=tint(c,0,9,0,283,...bevel)
  for(const s of [-1,1]){
    const x=254*s
    const brass=tint(c,x-10,0,x+10,0,...bevel)
    c.fillStyle=brass;c.fillRect(x-10,-28,20,451)
    for(const v of [-14,24,250,302,371,397]){
      const dx=v>300?16:13
      box(c,x-dx,v,dx*2,9,3,brass)
    }
    oval(c,x,-29,13.5,15.8,brass,0,1.7,ink)
    oval(c,x-4,-36,3.5,3.3,'#fff7dc')
  }
  c.save();c.translate(1,6)
  box(c,-251,-1,502,287,17,'#211716',ink,2.8);c.restore()
  box(c,-250,-5,500,290,17,timber,ink,2.65)
  box(c,-243,1,486,277,11,metal)
  box(c,-237,8,474,264,7,tint(c,-83,4,56,282,'#353638','#181e25','#141822'))
  for(const x of [-231,231])for(const y of [15,264]){
    oval(c,x,y,3,3,'#c99758',0,1.06,ink)
    paint(c,'M'+x+' '+(y-1.6)+'v3.2',null,.95,ink)
  }
  paint(c,'M-236 148H236',null,3.24,'#0d1019')
  paint(c,'M-236 149H236',null,.97,'#ad8750')
  row(c,t,0);row(c,t,1)
  emblem(c,t)
  c.globalCompositeOperation='screen'
  spot(c,-164,9,178,100,'#ffb66729','#ffba6400')
  spot(c,174,2,215,120,'#fbb4591c','#ffc29a00')
  c.restore()
}
