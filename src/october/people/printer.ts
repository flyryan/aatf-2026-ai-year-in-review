import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {sat} from '../../stage/math.ts'
import {eyelids,type Eye} from '../../stage/eyelid.ts'
import {alpha,at,box,edge} from '../../august/stage.ts'
import {camera,room,rectClip,sprite,brass,screw,tau,ebony} from './stage.ts'

// The nozzle follows the narrowing arch of the object at its current layer.
// Coordinates are shared by the clipping plane, light, X carriage and feed.
export function buildAt(t:number){
  const progress=sat((t-71.8)/3.9)
  const layer=mix(512,370,progress)
  const span=layer>502?69:Math.sqrt(Math.max(0,62**2-Math.max(0,432-layer)**2))
  const printing=556-span*Math.cos(tau*progress*9)
  const park=ease(75.7,76.15,t)
  const x=mix(mix(630,printing,ease(71,71.8,t)),632,park)
  const y=layer-44*(1-ease(70.64,71.79,t))-28*park
  return {progress,x,y,layer}
}

const eyes:Eye[]=[
  {eye:'M164.5 363C163 356 160.5 350 160.5 340.5C167 346 171.5 346 175 344C181 337.5 193 336.5 200.5 343C211 353 218.5 378 218.5 395C218.5 406 214 413.5 207.5 415L199.5 409.5L190 404.8L178 402C169 392 165.5 378 164.5 363Z',
    open:[213,372,210,356,199,341,187,341,181,341,178,347.5,173,348.3,167.5,348,164,344,165.5,353.5,172.5,355,177,351,181,347.3,188,347.3,197,347.3,206.5,357],
    shut:[215,400,213.5,406,210,409,204,407.5,196,404.5,188,399.5,179,397.5,171,396.5,165.5,391,167,400,176,402.5,185,404.5,194,409,203,413,209,415,214.5,409],
    fur:[338,412,'#f7e6c6','#fbeccd','#fdf0d3']},
  {eye:'M285.5 352C285.5 338 288 330 290 326C298 313.5 309 308.5 320 308.5C331 308.5 338 315 346 317C352 317.5 355 314.5 360 310.5C361 322 359.5 326 358 329C364.5 341 365 358 360 370.5L342 377.5L328 386L312.5 399C299 395 286 374 285.5 352Z',
    open:[290.5,336,297,318,309,311.6,320,311.6,331,311.6,338,318.5,346,320,353,320.5,358,314.4,357,323.5,350.5,327.5,343,323,333,318.5,320,318.5,309,318.5,300,326],
    shut:[292.5,376,296,386,302,393.5,313,392,325,384,338,375,351,371.5,360,370.5,367.5,364,366,374,356,376.5,343,379.5,329,390,315,398.5,305,401.5,296,391],
    fur:[309,396,'#eee1c9','#f4e7cd','#f7ebd2']}
]

function maker(c:C,t:number,im:HTMLImageElement){
  spot(c,793,457,129,23,'#3b2018bf','#3b201800')
  spot(c,753,479,56,9,'#29180db9','#29180d00')
  c.save()
  c.translate(636,187)
  c.scale(.413,.413)
  paint(c,'M492 493Q570 583 588 601L628 672L608 686L492 660Z','#201c20')
  // Rock the tail around its root, under the scarf knot.
  const tail=new Path2D('M487 217H802V717H598C595 646 559 590 527 544L485 476L560 455L535 442L545 385L504 391Z')
  c.save()
  c.translate(565,637)
  c.rotate(.045*Math.sin(t*2.23))
  c.translate(-565,-637)
  c.clip(tail)
  sprite(c,im,820)
  c.restore()
  const body=new Path2D('M75 93H805V742H75Z')
  body.addPath(tail)
  c.clip(body,'evenodd')
  // The paws stay planted. A separate head turns toward the print.
  c.save()
  const chin=new Path2D('M112 407Q122 484 249 493L321 505Q403 491 463 429L511 386H570V746H65V407Z')
  c.clip(chin)
  sprite(c,im,820)
  c.restore()
  c.translate(300,496)
  c.rotate(-.024*Math.sin(t*2.45)-.054*ease(71.44,72.24,t)+.036*ease(74.8,75.8,t))
  c.translate(-300,-496)
  c.clip(new Path2D('M91 103H505V397Q471 399 454 430Q372 507 301 524Q120 510 91 447Z'))
  sprite(c,im,820)
  eyelids(c,eyes,pulse(t,71.48,.077)+pulse(t,75.21,.078)+pulse(t,76.58,.072))
  c.restore()
}

function die(c:C,t:number,layer:number){
  c.save()
  c.translate(556,512)
  rectClip(c,-76,layer-512,152,513-layer)
  spot(c,4,0,93,13,'#371b0ad5','#33170400')
  const shape='M-62 -8V-80A62 62 0 0 1 62 -80V-8Z'
  c.save()
  c.translate(7,0)
  paint(c,shape,'#924622',2,ebony)
  c.restore()
  paint(c,shape,tint(c,-60,-142,57,-12,'#fff7bb','#f2a03a','#e68527','#ffa94a'),2,'#642e17')
  paint(c,'M-54 -13V-80A54 54 0 0 1 54 -80V-13Z','#b0501a',2,'#ffe188')
  paint(c,'M-23 -16L-11 -82H10L23 -16Z','#ffc155',2,'#ffed97')
  paint(c,'M-6 -15V-30A6 6 0 0 1 6 -30V-15Z','#8a3816')
  c.save()
  c.translate(0,-81)
  c.rotate(.59)
  for(let i=0;i<4;i++){
    edge(c,[0,0],[0,-45],3,'#722e1b')
    paint(c,'M0 -12L-14 -16L-12 -45H0Z','#ffcc6d',2,'#fff0a3')
    for(let j=-36;j<-16;j+=7)edge(c,[-10,j],[-3,j],1.75,'#d67323')
    c.rotate(tau/4)
  }
  oval(c,0,0,7,7,'#fff1a4',0,2,'#a6471e')
  c.restore()
  for(let i=-7;i>-142;i-=2.25){
    const len=Math.sqrt(Math.max(0,62**2-Math.max(0,-80-i)**2))
    edge(c,[-len,i],[len,i],.8,'#ffe7a05f')
  }
  box(c,-69,-10,140,10,2,tint(c,0,-10,0,0,'#ffdf77','#db6b22','#82411e'),2,ebony)
  alpha(c,ease(75.64,75.97,t),()=>{
    spot(c,-27,-115,51,38,'#ffed9168','#fabc3e00')
  })
  c.restore()
}

function machine(c:C,t:number,head:HTMLImageElement){
  const {x,y,layer,progress}=buildAt(t)
  const heat=ease(71.6,71.85,t)*(1-ease(75.64,75.93,t))
  spot(c,551,529,188,34,'#281916bd','#28191600')
  const steel=(x:number,y:number,dx:number,dy:number)=>tint(c,x,y,x+dx,y+dy,
    '#262a34','#798491','#d4d3c3','#4a4d55','#171a21')
  for(const x of [433,667]){
    box(c,x-13,210,26,306,5,steel(x-13,0,26,0),3,ebony)
    edge(c,[x+4,232],[x+4,509],5,'#191d26')
    for(let y=245;y<497;y+=7)edge(c,[x+2,y],[x+6,y-1],1,'#768290')
    box(c,x-16,480,32,37,2,steel(x-16,0,32,0),2,ebony)
  }
  box(c,414,204,272,27,4,steel(0,204,0,27),3,ebony)
  for(const x of [432,667])screw(c,x,216,5)
  // Spool, feed tube and X belt.
  c.save()
  c.translate(467,219)
  oval(c,0,0,46,46,'#282530',0,3,ebony)
  for(let r=16;r<=40;r+=2)oval(c,0,0,r,r,'#0000',0,2,brass(c,-35,-38,39,39))
  c.rotate(-progress*7)
  for(let i=0;i<5;i++){
    c.rotate(tau/5)
    edge(c,[0,-44],[0,-9],6,ebony)
    edge(c,[0,-44],[0,-9],2,'#56616c')
  }
  oval(c,0,0,14,14,steel(-15,0,30,0),0,2,ebony)
  screw(c,0,0,5)
  c.restore()
  const feed=new Path2D()
  feed.moveTo(482,182)
  feed.bezierCurveTo(553,128,x+12,178,x,y-77)
  paint(c,feed,null,6,ebony)
  paint(c,feed,null,3,'#ffaa47')
  const beam=y-54
  box(c,416,beam-13,267,27,4,steel(0,beam-13,0,27),2,ebony)
  edge(c,[426,beam],[672,beam],8,ebony)
  for(let i=425+x%6;i<675;i+=6)edge(c,[i,beam-3],[i,beam+2],1.8,'#73757a')
  for(const u of [433,667])screw(c,u,beam,7,x*.05)
  paint(c,'M443 495H662L696 526V544H401V525Z','#242431',2,ebony)
  paint(c,'M442 492H665L695 525H402Z',tint(c,530,492,530,524,'#717579','#b8a995','#656361'),2,ebony)
  box(c,400,525,297,18,3,steel(0,524,0,20),2,ebony)
  for(const u of [421,675])screw(c,u,534,5)
  for(let i=0;i<3;i++)oval(c,621+i*10,534,3,3,i===2&&progress===1?'#a5ffdf':'#ffa84b',0,1,ebony)
  die(c,t,layer)
  c.save()
  c.translate(x-68,y-112)
  rectClip(c,27,24,82,93)
  sprite(c,head,136)
  c.restore()
  alpha(c,heat,()=>{
    spot(c,x,y,26,12,'#fff1b3','#ff9b418c','#f9840000')
    edge(c,[x-2,y-.3],[x+2,y],2,'#fff6ab')
  })
}

export function printerView(t:number):[number,number,number,number]{
  const close=ease(70.96,72.64,t)*(1-ease(74.27,75.88,t))
  const pan=ease(69.38,71.38,t)
  const see=ease(72,74.5,t)
  return [mix(726-53*pan,553,close),mix(358,466-73*see,close),mix(535,279,close),mix(402,259,close)]
}

export function hub(w:number,h:number,t:number){
  return at(camera(w,h,...printerView(t)),556,431)
}

export const printer:Shot=(c,w,h,t,a,low)=>{
  if(low)t=75.85
  room(c,w,h,a['people-bench'],...printerView(t))
  maker(c,t,a['people-maker'])
  machine(c,t,a['people-head'])
  c.restore()
}
