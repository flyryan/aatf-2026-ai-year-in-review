import {type C,ease,mix,paint,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import type {Foreground} from '../art.ts'
import {room,blue,ebony} from './stage.ts'

// Science, 10.1126/science.aeh7930, supplement Table S13, CPC rows.
// The 83.2% in Table S5 is for all 304 cases. Only 56 were in both arms.
export const matched={
  cases:56,
  doctors:{questions:8.4,tests:12.1,accuracy:36.1},
  panel:{questions:29.1,tests:7.7,accuracy:82.1}
} as const
const ochre='#81432b',teal='#075b54'

export function caseAt(t:number){
  return {
    questions:ease(140.08,141.1,t),tests:ease(141.45,142.4,t),
    turn:ease(143.9,144.84,t),
    doctors:ease(144.94,145.8,t),panel:ease(146.14,147,t)
  }
}
type CaseFrame=ReturnType<typeof caseAt>

// Questions and tests use the same scale, from 0 to 30 per case.
function comparison(c:C,y:number,key:'questions'|'tests',p:number){
  label(c,key==='questions'?'Questions asked':'Tests ordered',166,y,25,blue,'900 Gotham','center')
  function row(at:number,caption:string,value:number,ink:string){
    label(c,caption,0,at,21,ink,'700 Gotham','left',96)
    box(c,104,at-15,159,16,2,'#e1d5b9')
    if(p>0)box(c,104,at-15,159*value/30*p,16,2,ink)
    // The number counts with its bar.
    alpha(c,ease(.02,.2,p),()=>label(c,(value*p).toFixed(1),332,at+2,26,ink,'900 Gotham','right',64))
  }
  row(y+38,'Doctors',matched.doctors[key],ochre)
  row(y+76,'AI panel',matched.panel[key],teal)
}

function score(c:C,p:number,y:number,caption:string,note:string,percent:number,ink:string){
  label(c,caption,0,y,23,blue,'900 Gotham','left',238)
  label(c,note,0,y+25,20,'#524431','700 Gotham','left',240)
  alpha(c,ease(.82,1,p),()=>label(c,Math.round(percent)+'%',332,y+15,35,ink,'900 Gotham','right',89))
  const length=332
  box(c,0,y+38,length,25,2,'#dfd7ba',1.1,'#a59772')
  if(p>0)box(c,0,y+38,length*percent/100*p,25,2,ink)
  for(let j=1;j<10;j++){
    const x=length*j/10
    edge(c,[x,y+39],[x,y+62],.8,'#fff7e790')
  }
}

function paper(c:C){
  box(c,0,0,382,356,2,tint(c,33,0,290,350,'#ecdbb5','#fff7dd','#f0e3c0'),1,'#896c47')
}

function results(c:C,f:CaseFrame){
  paper(c)
  c.save()
  c.translate(24,7)
  label(c,'Correct diagnoses',166,48,29,blue,'900 Gotham','center',331)
  label(c,'The same '+matched.cases+' simulated cases',166,78,21,'#3c5355','700 Gotham','center',333)
  edge(c,[0,94],[332,94],1.6,'#795f41')
  score(c,f.doctors,132,'Generalist doctors','With references',matched.doctors.accuracy,ochre)
  score(c,f.panel,251,'Microsoft’s AI','Virtual panel of doctors',matched.panel.accuracy,teal)
  c.restore()
}

// Reflect the underside in a moving diagonal crease. The unturned part
// stays flat on the desk, keeping the type stationary all the way across.
export function foldAt(turn:number){
  const slope=.115*Math.sin(Math.PI*turn)
  const top=382*(1-turn)+178*slope,bottom=top-356*slope
  const r=2/(1+slope*slope)
  return {top,bottom,xx:1-r,xy:-slope*r,yy:r-1,dx:r*top,dy:slope*r*top}
}

type Fold=ReturnType<typeof foldAt>
function sheets(c:C,f:CaseFrame,{top,bottom}:Fold){
  c.save()
  c.translate(16,11)
  if(f.turn>0)results(c,f)
  if(f.turn<1){
    c.clip(new Path2D('M-1 -1H'+top+'L'+bottom+' 357H-1Z'))
    paper(c)
    c.translate(24,7)
    label(c,'Average per case',166,49,29,blue,'900 Gotham','center',332)
    edge(c,[0,65],[332,65],1.6,'#795f41')
    comparison(c,103,'questions',f.questions)
    edge(c,[0,202],[332,202],1,'#94734e88')
    comparison(c,238,'tests',f.tests)
  }
  c.restore()
}

function reverse(c:C,turn:number,{top,bottom,xx,xy,yy,dx,dy}:Fold){
  const lift=Math.sin(Math.PI*turn)
  c.save()
  c.translate(16,11)
  c.transform(xx,xy,xy,yy,dx,dy)
  c.clip(new Path2D('M'+top+' -1H402V357H'+bottom+'Z'))
  box(c,0,4,384+16*lift,358,2,'#37201742')
  paper(c)
  // The highlight follows the crease. Keep the loose paper above the
  // spine shadow as it crosses the folder and settles in the left pocket.
  alpha(c,lift,()=>{
    c.fillStyle=tint(c,top,0,top+57,-57*xy/2,'#8059329d','#fffef37c','#a0733d12')
    c.fillRect(0,0,382,356)
  })
  c.restore()
}

export const diagnosis:Foreground=(c,w,h,t,a,low,behind)=>{
  if(low)t=148.2
  const enter=ease(137.48,138.44,t),open=ease(138.54,139.83,t)
  const f=caseAt(t)
  const fold=foldAt(f.turn)
  const near=.72*ease(139.09,141.24,t)+.28*ease(141.24,149.81,t)
  const desk=room(c,w,h,a['people-archive'],mix(626,604,near),mix(323,348,near),
    mix(554,422,near),mix(445,385,near),'#181b20')
  behind?.()
  c.translate(mix(desk.left+desk.width+16,399,enter),156-193*(1-enter))
  c.rotate(-.13*(1-enter)+.023-.042*open)
  box(c,7,12,414,388,11,'#151e1da6')
  box(c,0,0,414,388,10,tint(c,46,4,400,390,'#af7646','#e2b876','#87522d'),2.4,ebony)
  box(c,223,-17,154,37,7,'#d9a361',1.7,ebony)
  box(c,16,22,387,356,3,'#805c3d')
  box(c,14,18,384,354,2,'#e2d3b5',1,'#805c3d')
  // The folder lid turns over its left hinge, including the inside pocket.
  const k=Math.cos(Math.PI*open)
  sheets(c,f,fold)
  c.save()
  c.scale(k,1)
  box(c,0,0,414,390,8,tint(c,0,0,414,51,'#98603f','#edc17e','#d6a56e'),1.8,ebony)
  if(k>0){
    box(c,74,117,270,116,5,'#f9ebc8',1.4,'#94775a')
    label(c,matched.cases+' cases',209,163,33,blue,'900 Gotham','center')
    label(c,'Simulation',209,202,27,'#624a37','700 Gotham','center')
  }else{
    paint(c,'M0 267L336 219Q408 215 414 234V385H0Z','#b67b4a',1,'#855330')
    edge(c,[10,278],[399,225],1.5,'#deb979')
  }
  c.restore()
  c.fillStyle=tint(c,-20,0,19,0,'#28181300','#351b18a1','#28181300')
  c.fillRect(-20,0,40,386)
  if(f.turn>0)reverse(c,f.turn,fold)
  const shadow=-31+125*ease(138,150,t)
  c.fillStyle=tint(c,shadow-44,0,shadow+48,95,'#5b331638','#5b331600')
  c.fillRect(Math.min(k,0)*414,0,(1-Math.min(k,0))*414,386)
  c.restore()
}
