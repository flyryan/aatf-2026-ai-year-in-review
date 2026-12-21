import type {Shot} from '../art.ts'
import {type C,type Point,TAU,ease,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {rand,sat} from '../../stage/math.ts'
import {alpha,bone,brass,camera,dust,edge,flare,gold,ink,label,poly,ring,room,screw} from './stage.ts'
import {heading,plane,runwayWidth,runwayHeight} from './aircraft.ts'
import {hits} from './timing.ts'

export const desk:Point=[585,351],hinge=75
export const launch:Point=[desk[0]+hinge,desk[1]-14]
const pitch=142,half=67,navy='#15394b',crimson='#b0392b'
const arrive=[hits.paper[0],47.798,hits.paper[1]]

export function paperwork(t:number,i:number){
  const a=arrive[i],u=ease(a-.428,a,t),drop=pulse(t,a,.048)
  const side=i-1
  return {x:side*pitch+side*63*(1-u),y:(1-u)*346,u,turn:(.149*side-.113)*(1-u),drop}
}

export function opening(t:number){
  const a=Math.PI*ease(51.77,hits.fold,t)
  return {tilt:Math.cos(a),lift:Math.sin(a),height:2*half*Math.sin(a)}
}
export function bookView(w:number,h:number,t:number){
  const a=travel(t,[[47,0],[48.47,-8],[49.21,-13],[51.16,8],[52.92,16],[54,hinge]])
  const k=ease(51.32,52.92,t),launching=ease(53.05,54,t)
  const width=travel(t,[[47,393*1.25],[48.73,513],[50.8,485],[52.91,472],[54,runwayWidth]])
  const height=travel(t,[[47,290*1.25],[48.72,329],[50.86,314],[52.91,273],[54,runwayHeight]])
  return camera(w,h,desk[0]+a,desk[1]-3*k-11*launching,width,height)
}
export function takeoff(t:number):Point{
  const lead=-82*(1-sat((t-52.98)/1.02)**2)
  return [lead*Math.cos(heading),-14+lead*Math.sin(heading)]
}

function board(c:C){
  // Keep the aspect and brass rail of the outgoing packing fixture.
  spot(c,7,17,319,179,'#211114d9','#170d1100')
  box(c,-223,-124,455,272,17,'#27181aa9')
  box(c,-227.5,-135,455,276,16,brass(c,-165,-120,106,108),2.7,ink)
  box(c,-227.5,-135,455,270,16,tint(c,-196,-104,227,125,'#435861','#193d40','#132a31','#233838'),2.3,ink)
  box(c,-220,-128,440,256,10,null,1.33,'#b79765')
  c.save()
  c.setLineDash([2.3,2.4])
  box(c,-216.4,-124.4,432.8,248.8,8,null,.83,'#e6bc7a')
  c.restore()
  for(let i=0;i<3;i++){
    const dx=(i-1)*pitch
    box(c,dx-69,-112,138,224,5,'#0c2129',1.2,'#9c8255')
    box(c,dx-65,-106,130,212,5,tint(c,-43,-92,19,81,'#15333e','#203b40'),1.03,'#213238')
    for(const y of [-109,109])edge(c,[dx-29,y],[dx+29,y],3.1,'#af8145')
  }
  for(const x of [-218,218])for(const y of [-125,125])screw(c,x,y,4.1,x+y)
  edge(c,[-210,135],[210,135],2.4,'#fbd999')
}
function clip(c:C,x:number,t:number,i:number){
  c.save();c.translate(x,-108)
  const k=1-ease(arrive[i]-.04,arrive[i]+.086,t)+.14*pulse(t,arrive[i]+.11,.035)
  box(c,-24,-8,51,21-8*k,4,'#16172366')
  box(c,-24,-10,48,20-9*k,3,brass(c,0,-10,0,10-9*k),1.4,ink)
  for(const sign of [-1,1])screw(c,sign*17,-5,2.86,.93*sign)
  edge(c,[-23,7-9*k],[23,7-9*k],1.5,'#ffe09f')
  c.restore()
}
function print(t:number,i:number){
  return windowed(t,arrive[i]-.138,arrive[i]-.02,53.054,53.281)
}
function client(c:C,t:number){
  box(c,-half,-109,half*2,218,1.5,tint(c,-61,-86,69,96,'#f6e5bb','#ffefd1','#d6bb8e'),1,ink)
  box(c,-61,-103,122,206,1.2,null,1.01,'#b57646')
  const visible=print(t,0)
  // A compass watermark catches the light as the type recedes.
  alpha(c,.08+.5*(1-visible),()=>{
    c.save()
    const copper='#995631'
    ring(c,0,0,42,.84,copper)
    ring(c,0,0,39,.47,copper)
    for(let i=0;i<8;i++){
      const r=i%2?25:50
      poly(c,[[0,0],[0,-r],[6,-6]],copper)
      poly(c,[[0,0],[0,-r],[-6,-6]],bone,.73,copper)
      c.rotate(TAU/8)
    }
    oval(c,0,0,5,5,bone,0,1.2,copper)
    c.restore()
  })
  c.save();c.globalAlpha*=visible
  label(c,'Client',0,-74,22.1,navy,'900 Gotham')
  label(c,'brief',0,-51,22.1,navy,'900 Gotham')
  edge(c,[-49,-31],[49,-31],1.42,crimson)
  label(c,'Airport',0,-7,20.3,crimson,'700 Gotham')
  label(c,'guide',0,15,20.3,crimson,'700 Gotham')
  for(const [j,line] of ['Arrivals','Parking'].entries()){
    const y=50+j*27
    box(c,-49,y-6.3,12.6,12.6,1.05,null,1.52,navy)
    label(c,line,-27,y,16.9,navy,'700 Gotham',80,'left')
    const mark=ease(49.12+j*1.06,49.43+j*1.06,t)
    if(mark>0){
      c.save()
      c.setLineDash([mark*24,28])
      paint(c,'M-47 '+y+'l4 4 10 -13',null,2.98,'#006b60')
      c.restore()
    }
  }
  c.restore()
}

function tower(c:C,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r,r)
  paint(c,'M-8 0L-6 -48H6L8 0Z',bone,1.47,navy)
  paint(c,'M-4 0L0 -48H6L8 0Z','#d89852')
  paint(c,'M-9 -43L-17 -58H17L9 -43Z',gold,1.2,navy)
  paint(c,'M-10 -49L-14 -56H14L10 -49Z',navy)
  for(let i=-2;i<=2;i++)edge(c,[5*i,-56],[4*i,-50],1,gold)
  edge(c,[-18,-58],[18,-58],2.2,bone)
  edge(c,[1,-59],[1,-75],1.8,bone)
  edge(c,[8,-59],[8,-67],1,bone)
  oval(c,1,-75,1.91,1.91,'#fe754c')
  c.restore()
}
function coverA(c:C,t:number){
  box(c,-67,-109,134,218,1.2,'#f5e2a9',.9,ink)
  c.save();c.beginPath();c.rect(-60,-101,120,202);c.clip()
  box(c,-61,-102,122,204,0,'#ae372b')
  oval(c,6,-27,55,55,'#ffce77')
  for(let i=0;i<9;i++)edge(c,[-60,-16+i*5],[60,-16+i*5],1+.34*i,'#c5472f')
  for(let j=0;j<11;j++){
    const x=-61+12*j,h=6+rand(57*j)*22
    box(c,x,45-h,10,h,0,'#612622')
    for(let i=0;i<3;i++)box(c,x+2,49-h+i*5,3.6,1.8,0,'#ed9646')
  }
  tower(c,-22,53,.95)
  const u=ease(48,49.7,t)
  for(const y of [-5,2])edge(c,[-74,-5+y],[-16+17*u,-28+y-9*u],2.3,bone)
  plane(c,[1+12*u,-36-9*u],-.71,41,0)
  paint(c,'M-60 49L-25 42L35 54L60 48V103H-60Z','#5f2522')
  alpha(c,print(t,1),()=>label(c,'Freelancer',0,76,18.2,gold,'900 Gotham',108))
  c.restore()
  box(c,-59,-100,118,200,1,null,1,'#7b3028')
}
function coverB(c:C,t:number){
  const sea='#102f40',aqua='#76d6bf'
  box(c,-67,-109,134,218,1,tint(c,-65,-88,50,88,sea,'#24545f',sea),.9,ink)
  box(c,-60,-102,120,204,1,null,1.3,gold)
  c.save();c.beginPath();c.rect(-56,-98,112,195);c.clip()
  for(let i=0;i<10;i++)ring(c,-40,18,7+12*i,.58,'#9ee4d74d')
  for(let j=0;j<20;j++){
    const theta=j*TAU/20
    edge(c,[-40,18],[-40+148*Math.cos(theta),18+148*Math.sin(theta)],.48,'#9ee4d757')
  }
  for(let i=0;i<15;i++){
    const x=-58+9*i,h=6+rand(i*17)*45
    box(c,x,51-h,8,h,0,sea,.87,aqua)
    for(let j=0;j<6;j++)edge(c,[x+2,55-h+5*j],[x+5,55-h+5*j],1.4,gold)
  }
  tower(c,25,54,1.24)
  const u=ease(49.03,50.87,t),theta=-1.59+.74*u
  const path=new Path2D()
  path.arc(-40,18,72,-2.1,theta)
  paint(c,path,null,2.27,gold)
  plane(c,[-40+72*Math.cos(theta),18+72*Math.sin(theta)],theta+Math.PI/2,22,0)
  box(c,-58,54,116,47,0,sea)
  edge(c,[-56,54],[56,54],1.52,aqua)
  alpha(c,print(t,2),()=>label(c,'Claude',0,76,18.2,gold,'900 Gotham',108))
  c.restore()
}

function plan(c:C,t:number){
  box(c,-134,-109,268,218,1,tint(c,-122,101,127,-108,'#10333e','#20535a','#103447'),.64,ink)
  box(c,-129,-104,258,208,.8,null,1.21,'#c99c5a')
  for(let x=-120;x<130;x+=20)edge(c,[x,-103],[x,103],.45,'#bcf3db33')
  for(let y=-100;y<103;y+=20)edge(c,[-128,y],[128,y],.45,'#bcf3db33')
  for(const [dx,dy,text] of [[-80,-69,'Arrivals'],[82,76,'Parking']] as const){
    alpha(c,1-ease(53.384,53.611,t),()=>label(c,text,dx,dy,16.5,gold,'700 Gotham'))
    for(let i=0;i<5;i++)box(c,dx-32+13*i,dy-23,11,9,1,'#547681',.67,'#9ee8cd')
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    box(c,53+i*10,17+j*8.6,6.4,4.8,.7,'#aab694')
  }
  paint(c,'M-126 -37H-99L-82 -49H-38L-36 -38H-73L-96 -26H-126Z','#a4cab6',1.18,bone)
  for(let i=0;i<4;i++){
    const x=-69+i*8
    edge(c,[x,-39],[x,-33],2.87,gold)
  }
  paint(c,'M-128 83H-83Q-63 83 -63 65V59Q-63 46 -47 46H17L39 16V-4H126',null,5.3,'#87afa5')
  paint(c,'M-128 83H-83Q-63 83 -63 65V59Q-63 46 -47 46H17L39 16V-4H126',null,2.3,'#315164')
  for(let i=0;i<4;i++)edge(c,[-10+i*8,43],[-10+i*8,34],4.3,bone)
  box(c,-23,38,39,16,2,'#c79956',1.23,gold)
  tower(c,12,90,.39)
  c.save()
  c.translate(0,-14);c.rotate(heading)
  box(c,-116,-13,232,26,1,'#677975',.56,'#a4c5ae')
  box(c,-113,-9,226,18,1,'#142a3b',.82,'#d8d3ac')
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)edge(c,[s*110,i*2.79-5.58],[s*102,i*2.79-5.58],1.3,bone)
    for(let i=0;i<29;i++){
      const x=-112+i*8,blink=pulse(t,52.84+i*.044,.086)
      oval(c,x,10.8*s,.84,.84,gold)
      flare(c,x,10.8*s,6.61,'#ffe37c',blink)
    }
  }
  c.setLineDash([5.4,4.7])
  edge(c,[-97,0],[97,0],1.02,bone)
  c.restore()
  const crease=ease(53,53.85,t)
  alpha(c,1-crease,()=>{
    box(c,-8,-109,19,218,0,tint(c,-8,0,11,0,'#12142100','#112632b9','#fff4c339','#ffe99200'))
    edge(c,[0,-108],[0,108],.7,'#33222a')
  })
  plane(c,takeoff(t),heading,10,t)
}

function fold(c:C,t:number){
  const {tilt,lift,height}=opening(t)
  c.save();c.translate(-half,0)
  if(t>=hits.fold){
    plan(c,t)
    c.restore();return
  }
  if(t>51.77){
    c.save();c.beginPath();c.rect(0,-110,135,220);c.clip()
    plan(c,t);c.restore()
    const dx=134*tilt+height*.34,dy=height*.37
    poly(c,[[0,-109],[dx,-109+dy],[dx,109+dy],[0,109]],'#0e101b80')
  }
  if(Math.abs(tilt)>.001){
    c.save()
    if(tilt>0){
      c.transform(tilt,-.26*lift,0,1,0,0)
      c.translate(half,0);coverB(c,t)
      alpha(c,.32*lift,()=>box(c,-67,-109,134,218,1,tint(c,-67,0,67,0,'#090e1e','#ffe7ac')))
    }else{
      c.transform(-tilt,.26*lift,0,1,0,0)
      c.beginPath();c.rect(-135,-110,135,220);c.clip()
      plan(c,t)
      alpha(c,.45*lift,()=>box(c,-134,-109,134,218,1,tint(c,-134,0,0,0,'#f2cc77','#08141c')))
    }
    c.restore()
  }
  edge(c,[134*tilt,-109-.26*height],[134*tilt,109-.26*height],.82,gold)
  c.restore()
}

function leaf(c:C,t:number,i:number){
  const {x,y,u,turn,drop}=paperwork(t,i)
  if(u>0){
    c.save();c.translate(x,y);c.rotate(turn)
    const offset=14*(1-u)
    box(c,-63+offset,-105+offset,134,218,3,'#1a16197d')
    box(c,-64,-107,134,218,2,'#674933',.98,ink)
    if(i===0)client(c,t)
    if(i===1)coverA(c,t)
    if(i===2)fold(c,t)
    c.restore()
  }
  const release=i===2?ease(51.51,51.78,t):0
  c.save();c.translate(0,-14*release)
  clip(c,(i-1)*pitch,t,i)
  flare(c,(i-1)*pitch,-112,18,'#ffe7b0',.54*drop)
  c.restore()
}

export const brief:Shot=(c,w,h,t,a)=>{
  room(c,bookView(w,h,t),a['drafting-table'])
  c.translate(...desk)
  board(c)
  for(let i=0;i<3;i++)leaf(c,t,i)
  const shift=travel(t,[[47,-360],[48.66,-157],[51.52,181],[52.81,411]])
  alpha(c,.23,()=>{
    c.globalCompositeOperation='screen'
    for(const x of [shift,shift+184]){
      poly(c,[[x,-283],[x+61,-283],[x+209,208],[x+148,208]],
        tint(c,x,-241,x+123,178,'#ffc95a00','#ffca65ab','#ffdb9100'))
    }
  })
  dust(c,t,-63,0,684,524,45)
  c.restore()
}
