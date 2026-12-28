import {type C,type Point,paint,oval,spot,tint,TAU,ease} from '../overture/paint.ts'
import {alpha,edge,star,rand} from './stage.ts'

export const strike=119.79

// Work in a close-up of the cage so the replacement rods tuck into the
// sockets on the existing engraved hoops. The contact point is the same
// in the moving set and in the flight rig.
export const contact:Point=[398.75,189]
function inside(c:C){
  c.save()
  // Reconstruct the window and the rear bars behind the damaged section
  // of the source painting. Preserve the latch in front of the top rail.
  c.clip(new Path2D('M427 51Q480 50 561 55L565 55Q566 94 599 77L602 60L683 69L684 527Q584 554 427 545V462L418 458V111H427Z'))
  const fill=(s:string,a:number,b:number,u:number,v:number,...colors:string[])=>paint(c,s,tint(c,a,b,u,v,...colors))
  fill('M390 36H701V556H390Z',433,410,473,322,'#322529','#4b322b','#24191c')
  fill('M390 414L694 467V551H390Z',441,492,523,394,'#231f25','#3b2a28','#2c2327')
  edge(c,[390,414],[695,467],2.6,'#261a1d')
  fill('M390 41H702V420L394 367Z',491,325,489,384,'#20202a','#58483a','#312727')
  edge(c,[390,366],[700,420],2.8,'#17161c')
  fill('M393 40H702V386L451 355Q390 345 390 278Z',398,202,434,202,'#798993','#45545b','#29323c')
  fill('M426 43H692V375L486 343Q429 335 426 271Z',444,284,468,342,'#424854','#1e2630','#566578')
  fill('M441 43H706V353L491 327Q442 322 441 252Z',519,67,592,340,'#47617b','#5e819e','#7591a4','#617b92')
  paint(c,'M442 102L448 260Q450 315 489 325L694 350',null,6.8,'#aac2d2')
  paint(c,'M439 102L445 260Q447 319 490 329L694 354',null,2.3,'#20202b')
  paint(c,'M430 142L431 264Q436 335 489 342L694 368',null,2.1,'#181824')
  paint(c,'M430 291Q440 342 487 352L694 380',null,2.68,'#c5c5ba')
  paint(c,'M412 198L409 250Q406 332 492 353',null,6.7,'#595e5c')
  paint(c,'M421 155L420 264Q422 339 486 349',null,2.4,'#262f37')
  edge(c,[395,111],[395,284],3.6,'#7a817d')
  edge(c,[398,111],[404,252],1.5,'#36383c')
  edge(c,[462,346],[693,381],2.1,'#ebe9ce7d')
  edge(c,[415,413],[685,459],2.6,'#130f1966')
  edge(c,[420,365],[419,463],2.5,'#211a20')
  edge(c,[422,412],[419,463],1.2,'#906b5291')
  edge(c,[445,369],[691,410],1,'#aba68889')
  for(const x of [560,613,668]){
    oval(c,x,377+.166*(x-560),4.8,6.5,'#514331',0,1.5,'#262027')
    oval(c,x+.7,375+.166*(x-560),2,1.6,'#bca87e')
  }
  // The rear hoops and rods are unlit. Leave a gap between the front
  // rods and these bars for the clockwork courier to fly through.
  for(const x of [482,536,585,630,674]){
    paint(c,`M${x-4.4} 39h8.8V557h-8.8Z`,tint(c,x-5,0,x+5,0,'#182732','#333c49','#51606a'),1.72,'#14161c')
  }
  for(const y of [76,464]){
    const v=y===76?-13:21
    const h=y===76?34:21
    const band=`M385 ${y} Q550 ${y+1} 700 ${y+v}v${h}Q550 ${y+h} 385 ${y+h}Z`
    paint(c,band,tint(c,403,0,659,0,'#30373d','#2b3035','#37393e'),2.2,'#19151a')
    paint(c,`M385 ${y+3} Q550 ${y+5} 700 ${y+v+3}`,null,1.5,'#97968c52')
  }

  c.restore()
}

// Look through the partly raised sash. One moving cloud layer continues
// through every gap between the rear uprights and out to the window jamb.
function windowView(c:C,im:HTMLImageElement,t:number){
  c.save()
  // On the left it follows the outer rib of the dome and the end of the hoop.
  const sky=new Path2D('M710 -39.7L1201 -120V316Q1201 401 1145 398L729 355V89L740 80Q743 74 736 65V44Q743 39 741 30L729 19Q725 -12 710 -39.7Z')
  // The same pane shows between the last ribs, under the painted rail.
  sky.addPath(new Path2D('M690.6 -35L696.4 -36L713.6 8L713 15.6L709 13Z M662.4 -31.5L672 -32.4L683.6 8L675 6Z M645 -28L654 -29L664 1L653 0Z M627.4 -26L636 -27L640 -2L631 0Z'))
  sky.moveTo(444,111);sky.lineTo(476,111);sky.lineTo(476,316)
  sky.quadraticCurveTo(444,298,444,252);sky.closePath()
  for(const [x,w] of [[488,42],[542,37],[591,33],[636,10],[657,11],[680,7],[701,8]]){
    const y=325+.108*(x-487)
    sky.moveTo(x,110);sky.lineTo(x+w,110);sky.lineTo(x+w,y+.108*w);sky.lineTo(x,y);sky.closePath()
  }
  c.clip(sky)
  const t0=t-116,dx=6.3*t0+5.1*Math.max(0,t-120)
  // Stay within the painted blue sky, clear of the reflection at the
  // left edge of the pane. The rear clouds have a slower drift.
  const u=im.naturalWidth/600
  c.drawImage(im,449*u,106*u,103*u,92*u,359-dx,-232,956,699)
  c.fillStyle=tint(c,883,9,946,367,'#1b456523','#3575a01a','#a2cbe338')
  c.fillRect(401,-130,827,575)
  for(let i=0;i<6;i++){
    spot(c,557+124*i-4.35*t0,16+67*i,341,68,'#b2d8e641','#b1e6fa00')
  }
  // Upper pane, brass pull and the underside of its bottom rail. The
  // view below this edge is air, without glass reflections.
  paint(c,'M600 -60L1219 -180V-8L600 77Z',tint(c,906,-47,914,48,'#4a6585ae','#adc4d06b'))
  paint(c,'M789 -66L867 -81L798 55L735 56Z M892 -69L905 -77L833 49L816 52Z','#dceafc43')
  paint(c,'M600 49L1217 -31V-4L600 76Z',tint(c,726,41,733,93,'#243645','#657487','#364152','#151e28'),3.6,'#111724')
  edge(c,[600,66.4],[1212,-12],3.4,'#83969f')
  edge(c,[600,70.4],[1212,-8],3.7,'#151b21')
  c.translate(43,-5.76)
  const handle='M1029 -3V23Q1029 35 1040 33L1094 26Q1102 25 1102 16V-8'
  paint(c,handle,null,12,'#24202a')
  paint(c,handle,null,7.3,'#9a7148')
  paint(c,handle,null,3.4,'#eac990')
  for(const [x,y] of [[1029,5],[1102,-5]])oval(c,x,y,9,11,tint(c,x-4,y-5,x+3,y+8,'#edc783','#795137'),0,2.6,'#281924')
  c.restore()
}

// Curve a rod of fixed length out of the cage towards the lens. A
// pressure wave flexes the metal, then the broken ends spring apart.
export function bend(t:number,side:number,lower:boolean,u:number):Point{
  const dt=t-strike
  const s=Math.max(0,dt-.023-(side>0?.016:0)-(lower?.014:0))
  const flex=1-Math.exp(-s*11)*(Math.cos(s*16)+11/16*Math.sin(s*16))
  const x=side<0?518:592,y=lower?546:side<0?50:76
  const a=flex*(lower?1.26:1.36),L=306-y
  const sag=a<.00001?0:Math.abs(L)*(1-Math.cos(u*a))/a
  const bow=7*ease(0,.043,dt)*(1-ease(.043,.167,dt))
  return [x+side*((side<0?.379:.287)*sag+bow*u*u),y+(a<.00001?u*L:L*Math.sin(u*a)/a)]
}
function stroke(c:C,pts:Point[],width:number){
  const path=new Path2D()
  path.moveTo(...pts[0])
  for(const p of pts.slice(1))path.lineTo(...p)
  for(const [x,w,color] of [[0,1.08,'#161419'],[0,.85,'#533f2e'],[1,.58,'#8e754f'],[3,.23,'#edcf93']] as const){
    c.save();c.translate(x,0);paint(c,path,null,w*width,color);c.restore()
  }
}
function rods(c:C,t:number){
  c.save()
  c.clip(new Path2D('M393 48Q485 47 560 54L565 55Q568 94 599 77L602 59L684 68V527Q581 551 393 547Z'))
  for(const [x,y1,y2,w] of [[436,46,550,14.8],[651,57,540,12.9]]){
    stroke(c,[[x,y1],[x,y2]],w)
  }
  const dt=t-strike
  const flash=ease(.018,.073,dt)*(1-ease(.04,.39,dt))
  for(const side of [-1,1]){
    const top=bend(t,side,false,0),base=bend(t,side,true,0)
    if(dt<=0)stroke(c,[top,base],14.1)
    else if(dt<.029){
      const half=(lower:boolean)=>Array.from({length:16},(_,i)=>bend(t,side,lower,i/16))
      stroke(c,[...half(false),bend(t,side,false,1),...half(true).reverse()],14.1)
    }else for(const lower of [false,true]){
      const pts=Array.from({length:17},(_,i)=>bend(t,side,lower,i/16))
      stroke(c,pts,14.1)
      const [x,y]=pts[16]
      const a=Math.atan2(y-pts[15][1],x-pts[15][0])-Math.PI*.5
      oval(c,x,y,6.3,5.08,tint(c,x-4,y-3,x+2,y+5,'#ffeaaf','#a98b53','#492c1f'),a,2.06,'#1a1519')
      alpha(c,flash,()=>spot(c,x,y,39,39,'#fff5c7','#ffc15591','#ffb13700'))
    }
  }
  // Shadows immediately below the rim keep the rods seated.
  c.fillStyle=tint(c,0,53,0,121,'#110c1681','#100d1700')
  c.fillRect(390,45,313,84)
  c.fillStyle=tint(c,0,518,0,552,'#ffe5c400','#ffda7525')
  c.fillRect(398,518,305,41)
  c.restore()
}
function sparks(c:C,t:number){
  const dt=t-strike
  if(dt<=0||dt>.91)return
  c.save()
  c.globalCompositeOperation='lighter'
  const light=.85*ease(0,.034,dt)*(1-ease(.05,.207,dt))
  if(light>0){
    alpha(c,light,()=>{
      spot(c,518+260*dt,306,128,96,'#fff3b3dc','#ffa23f62','#ff920000')
      spot(c,518+260*dt,306,167,9,'#ffedb68c','#ffb44200')
      star(c,518+260*dt,306,35)
    })
  }
  for(let i=0;i<31;i++){
    const s=dt-rand(i+61)*.092,d=.17+rand(i+133)*.64
    if(s<0||s>d)continue
    const a=TAU*rand(9*i+607),travel=171+rand(i*17)*399
    const x=i%2?592:518
    const loc=(v:number):Point=>[x+Math.cos(a)*v*travel,306+Math.sin(a)*v*travel+341*v*v]
    alpha(c,1-ease(d*.31,d,s),()=>{
      edge(c,loc(Math.max(0,s-.02)),loc(s),1.5+rand(i)*2.5,'#ffdb89')
      spot(c,...loc(s),11,11,'#ffb459cf','#ed782000')
    })
  }
  c.restore()
}

// Draw the courier between the front and rear sets of bars until the
// tips of its wings have cleared the opening.
export function cage(c:C,im:HTMLImageElement,t:number,insideFlight?:()=>void){
  c.save();c.translate(260,112.5);c.scale(.25,.25)
  inside(c)
  const jamb='M419 111V458'
  paint(c,jamb,null,13,'#12131a')
  paint(c,jamb,null,9,'#303a45')
  paint(c,'M422 111V458',null,2.8,'#4c5862')
  windowView(c,im,t)
  c.restore()
  if(insideFlight){
    insideFlight()
    c.save()
    const p=new Path2D()
    for(const x of [276,284,295.5,310.3,327.4,347.2])p.rect(x-2.1,125,4.2,124)
    c.clip(p);c.drawImage(im,0,0,600,600*im.naturalHeight/im.naturalWidth)
    c.restore()
  }
  c.save();c.translate(260,112.5);c.scale(.25,.25)
  rods(c,t)
  sparks(c,t)
  c.restore()
}
