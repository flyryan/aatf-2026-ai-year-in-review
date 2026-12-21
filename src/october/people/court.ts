import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {sat} from '../../stage/math.ts'
import {room,rectClip,sprite,screw,milk,ebony,windowView} from './stage.ts'

const scale=.358,origin:Point=[278,237],contact:Point=[793,463],hole:Point=[824,466]

// Two rigid arm segments and a palmar offset in each actor's local coordinates.
function reach(p:Point,radians:number,length:number,across=0):Point{
  return [p[0]+Math.sin(radians)*length+Math.cos(radians)*across,
    p[1]+Math.cos(radians)*length-Math.sin(radians)*across]
}

function pose(dt:number,robot:boolean){
  const shoulder:Point=robot?[220,217]:[211,226]
  const wind=ease(-.86,-.36,dt),swing=ease(-.36,.24,dt),rest=robot?ease(.8,1.89,dt):ease(.5,1.6,dt)
  const arm=.02-.92*wind+2.43*swing-1.5*rest
  const forearm=arm+.32+.18*pulse(dt,.17,.17)-.22*rest
  const elbow=reach(shoulder,arm,133)
  const palm=reach(elbow,forearm,172,21)
  // Rotate the torso at the hips. The legs remain planted throughout.
  const lean=.056*wind-.092*swing+.036*rest
  const dx=palm[0]-240,dy=palm[1]-401
  const bag:Point=[origin[0]+scale*(240+dx*Math.cos(lean)-dy*Math.sin(lean)),
    origin[1]+scale*(401+dx*Math.sin(lean)+dy*Math.cos(lean))]
  return {shoulder,arm,elbow,forearm,lean,bag}
}

export function flight(dt:number,robot:boolean):Point{
  if(dt<=0)return pose(dt,robot).bag
  const [x,y]=pose(0,robot).bag
  if(dt<=1.2){
    const u=dt/1.2
    return [mix(x,contact[0],u),mix(y,contact[1],u)-4*158*u*(1-u)]
  }
  // Decelerate along the board before gravity takes over again.
  const slide=1-(1-sat((dt-1.2)/.35))**2
  const drop=sat((dt-1.55)/.25)
  return [mix(contact[0],hole[0],slide),mix(contact[1],hole[1]-10,slide)+50*drop*drop]
}

function limb(c:C,robot:boolean,lower:boolean){
  const tone=robot?tint(c,-25,0,24,0,'#9097aa','#eff0df','#fff8ec','#beb7af'):
    tint(c,-23,0,23,0,'#a95e44','#d68b5a','#eeb782','#fdd49d')
  if(robot){
    paint(c,'M-23 10Q-34 56 -20 117L-13 131H14L20 116Q34 53 27 10Z',tone,3,ebony)
    paint(c,'M-18 38Q-13 77 -16 92L-12 109H5',null,2,'#7c7b80')
    paint(c,'M-17 111H18L16 130H-16Z','#50525c',3,ebony)
    for(const [r,color] of [[lower?20:31,'#30313b'],[lower?15:23,'#687281'],[lower?8:13,'#333b48']] as const){
      oval(c,0,0,r,r,color,0,2,ebony)
    }
    edge(c,[16,42],[15,77],3,'#fff8de')
  }else if(lower){
    paint(c,'M-21 -2Q-19 -20 5 -20Q23 -16 24 18Q27 41 17 77L12 127L-12 129Q-25 48 -21 -2Z',tone,2.8,ebony)
    paint(c,'M-9 5Q-3 14 9 1',null,2.5,'#955137')
    edge(c,[13,27],[10,70],2,'#ffe1a9')
  }else{
    paint(c,'M-25 26L-20 133Q-4 154 22 134L29 37Z',tone,3,ebony)
    paint(c,'M-32 61Q-40 -28 -8 -40Q36 -51 35 59Q0 51 -32 61Z',
      tint(c,-33,0,32,0,'#2a5158','#4d8b94','#62979c'),2.8,'#173c47')
    paint(c,'M-30 53Q6 44 31 51M-20 18Q-11 38 -13 47',null,2.3,'#325966')
  }
  if(!lower)return
  const fill=robot?'#c8c8c6':'#efb37c'
  paint(c,'M-12 122L12 122Q14 132 12 136L19 146L25 162L15 165L10 158L6 157L5 172L-11 170Q-19 159 -12 122Z',fill,2.7,ebony)
  for(let i=0;i<3;i++){
    const x=-12+i*6
    paint(c,'M'+x+' 163q-1 22 9 35q6 4 6 -1l-8 -34',fill,2.2,ebony)
    if(robot)edge(c,[x+2,180],[x+8,178],3,ebony)
  }
}

function thrower(c:C,actor:HTMLImageElement,dt:number,robot:boolean){
  const p=pose(dt,robot)
  spot(c,361,509,100,11,'#422313ab','#60372700')
  spot(c,330,516,26,5,'#382013db','#53261700')
  spot(c,401,506,28,5,'#382013bd','#53261700')
  c.save()
  c.translate(...origin)
  c.scale(scale,scale)
  c.save()
  rectClip(c,87,388,353,398)
  sprite(c,actor,547)
  c.restore()
  c.translate(240,401)
  c.rotate(p.lean)
  c.translate(-240,-401)
  c.save()
  rectClip(c,128,42,322,371)
  sprite(c,actor,547)
  c.restore()
  c.save()
  c.translate(...p.shoulder)
  c.rotate(-p.arm)
  limb(c,robot,false)
  c.restore()
  c.translate(...p.elbow)
  c.rotate(-p.forearm)
  limb(c,robot,true)
  c.restore()
}

function ramp(c:C,practice:boolean){
  spot(c,802,511,134,14,'#381712bc','#8e490900')
  paint(c,'M847 458H861V502L848 505Z','#a36232',2,ebony)
  paint(c,'M865 462L878 458V508L866 510Z','#b86936',2,ebony)
  paint(c,'M693 495L847 451L881 472V481L724 521L693 503Z','#944b2b',1.7,ebony)
  paint(c,'M693 495L847 451L881 472L724 514Z',tint(c,720,514,860,448,'#f8bc66','#ffdf91','#ffe8ac'),1.6,ebony)
  for(let i=0;i<6;i++){
    edge(c,[701+i*4,498+i*2.2],[847+i*4,455+i*2.2],.8,'#93542060')
  }
  for(const x of [733,773]){
    const y=495-(x-693)*.28
    paint(c,'M'+x+' '+y+'l34 20l7 -2l-34 -20Z',practice?'#348296':'#aa3b32')
  }
  oval(c,...hole,16,7.5,ebony,-.15,2,'#ffeac0')
  oval(c,hole[0]+.6,hole[1]+2,13,5,'#301f22',-.15)
  for(const x of [733,871])screw(c,x,x===733?515:478,1.4)
}

function sack(c:C,dt:number,robot:boolean){
  if(dt>1.81)return
  const [x,y]=flight(dt,robot)
  const u=sat(dt/1.2)
  const shade=508-34*ease(735,800,x),stretch=pulse(dt,1.24,.06)
  alpha(c,.68*(1-ease(1.49,1.61,dt)),()=>{
    spot(c,x,shade,17+8*Math.sin(u*Math.PI),4.5,'#4b231cc7','#71331b00')
  })
  c.save()
  if(dt>1.43){
    const mouth=new Path2D()
    mouth.ellipse(...hole,15.9,7.6,-.15,0,Math.PI*2)
    mouth.rect(793,428,65,38)
    c.clip(mouth)
  }
  c.translate(x,y)
  c.rotate((dt<=0?-.7:-.7*(1-u)+u*2*Math.PI)+.33*ease(1.18,1.39,dt)+.5*ease(1.48,1.73,dt))
  c.scale(1+.21*stretch-.21*ease(1.44,1.61,dt),1-.53*stretch-.21*ease(1.44,1.61,dt))
  paint(c,'M-11 -8Q-6 -12 6 -9L11 -10L10 -5Q13 1 10 7L11 9L6 8Q-2 11 -10 8L-12 10L-11 3Q-13 0 -11 -6Z',
    tint(c,-4,-10,6,9,'#ffa05c','#db4130','#b22e24','#6c211e'),1.25,'#571a20')
  c.setLineDash([1.3,1.4])
  box(c,-9,-7,18,13,3,null,.58,'#ffe39f')
  c.restore()
}

function simulate(c:C,t:number){
  const u=sat((t-91.7)/1.25)
  for(let j=0;j<3;j++){
    const arc=new Path2D()
    for(let i=0;i<=60;i++){
      const [x,y]=flight(i/50,true),d=Math.sin(i*Math.PI/60)
      arc.lineTo(x+j*i*.23,y-j*29*d)
    }
    c.save()
    c.setLineDash([5,6])
    paint(c,arc,null,1.7,j===0?'#ffe187':'#dbf5fd58')
    c.restore()
  }
  const trace=new Path2D()
  for(let i=0;i<=u*60;i++)trace.lineTo(...flight(i/50,true))
  paint(c,trace,null,2.6,'#8cfff2')
  const [x,y]=flight(u*1.2,true)
  spot(c,x,y,21,21,'#a8fff994','#79fff200')
  c.save()
  c.translate(x,y)
  c.rotate(u*Math.PI*2)
  box(c,-10,-8,20,16,4,'#104450',2,'#8cfff2')
  c.restore()
  label(c,'Simulation',605,389,34,milk,'900 Gotham','center')
}

function streak(c:C,t:number){
  const lower=ease(95.65,95.98,t)
  alpha(c,lower,()=>{
    for(const x of [754,852]){
      edge(c,[x,410],[x,454+(852-x)*.255],4,ebony)
      edge(c,[x,410],[x,454+(852-x)*.255],1.5,'#ae7956')
    }
    c.translate(803,399+17*(1-lower))
    box(c,-64,-27,128,54,4,'#14232e',2,'#593728')
    box(c,-60,-23,120,46,1,null,1,'#edc479')
    label(c,'7 in a row',0,2,18,'#ffdb76','900 Gotham','center')
    for(let i=0;i<7;i++)oval(c,(i-3)*11,13,2.8,2.8,'#ffb74b')
  })
}

export const cornhole:Shot=(c,w,h,t,a,low)=>{
  if(low)t=95.14
  const sim=ease(91.33,91.69,t)*(1-ease(92.89,93.47,t))
  const wide=ease(90.06,91.46,t)
  const end=ease(95.1,95.94,t)
  const accent=ease(93.18,93.56,t)*(1-ease(93.76,94.73,t))
  const up=ease(96.39,97.085,t),[x,y,sw,sh]=windowView(false)
  const f=room(c,w,h,a['people-gym'],
    mix(mix(mix(381,586,wide)-136*accent,799,end),x,up),
    mix(mix(mix(374,365,wide),449,end),y,up),
    mix(mix(305+298*wide-196*accent,223,end),sw,up),
    mix(mix(288+59*wide,168,end),sh,up))
  alpha(c,1-sim,()=>{
    const robot=t>=92.5,dt=t-(robot?94.10:90.60)
    thrower(c,a[robot?'people-apollo':'people-player'],dt,robot)
    ramp(c,false)
    sack(c,dt,robot)
    streak(c,t)
  })
  alpha(c,sim,()=>{
    c.fillStyle='#0b2b40cc'
    c.fillRect(f.left,f.top,f.width,f.width*h/w)
    for(let x=-1296;x<=1400;x+=36)edge(c,[x,-1300],[x,1300],1,'#91dbf531')
    for(let y=-1296;y<=1400;y+=36)edge(c,[-1300,y],[1450,y],1,'#91dbf531')
    ramp(c,true)
    alpha(c,.61,()=>thrower(c,a['people-player'],t-91.7,false))
    simulate(c,t)
  })
  c.restore()
}
