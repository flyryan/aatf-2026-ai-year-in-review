import {type C,type Set,type Point,TAU,rect,oval,line,pen,text,brass,edge,steel,paint,spot,tint,
  gold,cyan,pearl,dissolve,ease,halo,locate,rand,sparkle,cover,mix,track,pulse,sat,windowed,bolt,mod} from './stage.ts'

export const plates=[
  {year:2019,x:-177,y:86,at:.36},
  {year:2022,x:54,y:-11,at:1.82},
  {year:2023,x:146,y:-84,at:3.23}
]
function locator(c:C,x:number,y:number,size:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle)
  for(let i=0;i<4;i++){
    c.rotate(TAU/4)
    const q=new Path2D();q.arc(0,0,size,.28,1.29)
    paint(c,q,null,3.5,cyan)
    line(c,[size+4,0],[size+14,0],2.2,gold)
  }
  c.restore()
}
function scopeStars(c:C,t:number){
  for(let i=1;i<313;i++){
    const r=Math.sqrt(rand(i*19))*310,a=TAU*rand(i)
    const x=r*Math.cos(a),y=r*Math.sin(a)
    if(plates.some(b=>Math.hypot(x-b.x,y-b.y)<28))continue
    const light=rand(i*28)
    oval(c,x,y,light*2,light*2,i%4?'#bbced9':'#f4deb9')
    if(light>.92){
      halo(c,x,y,12,12,i%4?'cyan':'gold')
      sparkle(c,x,y,13+3*Math.sin(i+t))
    }
  }
}
// The crosshairs follow the displacement of one point between plates.
// The reference stars have the same coordinates on all three exposures.
export function planet(s:Set){
  const {w,h,c,t,a}=s
  c.save()
  cover(c,a.sidereal,w,h)
  rect(c,0,0,w,h,0,'#0a16287b')
  const close=ease(4.69,6.66,t)
  const z=1-.07*ease(0,1.18,t)+3.2*close**3
  locate(s,z,-146*z*close,84*z*close)
  oval(c,0,5,371,371,edge,0,7,edge)
  oval(c,0,0,365,365,brass(c,-361,357),0,4,edge)
  oval(c,0,0,349,349,steel(c,-393,328),0,6,'#302521')
  oval(c,0,0,336,336,'#173344',0,5,'#0c1724')
  oval(c,0,0,309,309,'#030c1b',0,1.9,'#f7ce84')
  const phase=Math.max(0,plates.findLastIndex(p=>p.at<t))
  const ar=plates[phase]
  const glint=plates.reduce((v,p)=>v+pulse(t,p.at,.089),0)
  c.save();c.clip(oval(c,0,0,303,303,'#071225'))
  dissolve(c,.6,()=>c.drawImage(a.universe,-596,-411,1340,754))
  scopeStars(c,t)
  const expand=ease(4.48,6.72,t)
  for(let i=0;i<=phase;i++){
    const p=plates[i],now=i===phase
    const show=ease(p.at-.05,p.at+.11,t)
    if(i){
      const prev=plates[i-1],u=ease(p.at,p.at+.56,t)
      c.save();c.setLineDash([7,6])
      line(c,[prev.x,prev.y],[mix(prev.x,p.x,u),mix(prev.y,p.y,u)],2.1,'#f7d77ccc')
      c.restore()
    }
    dissolve(c,show*(now?1:.62),()=>{
      const r=now?7+7*expand:5
      halo(c,p.x,p.y,6*r,6*r,'cyan')
      oval(c,p.x,p.y,r,r,'#fffcea')
      sparkle(c,p.x,p.y,r*3.4,.23)
    })
    dissolve(c,show*(1-expand)*ease(3.55,4,t),()=>{
      text(c,String(p.year),p.x,p.y-59,28,pearl,'700 Jet','center')
    })
  }
  const previous=plates[Math.max(0,phase-1)]
  const glide=ease(ar.at,ar.at+.58,t)
  dissolve(c,ease(.09,.53,t)*(1-expand),()=>{
    locator(c,mix(previous.x,ar.x,glide),mix(previous.y,ar.y,glide),34+22*(1-glide),.19*t)
  })
  rect(c,-310,-310,620,620,0,'rgba(154,229,247,'+(.29*glint)+')')
  c.restore()
  c.save();c.rotate(-.1*plates.reduce((v,p)=>v+ease(p.at-.16,p.at+.17,t),0))
  for(let n=0;n<120;n++){
    c.rotate(TAU/120)
    line(c,[315,0],[n%5?322:332,0],n%5?1.4:3,pearl)
    if(n%10===0)bolt(c,353,0,7.4,n)
  }
  c.restore()
  dissolve(c,1-ease(3.61,4.25,t),()=>{
    rect(c,-118,193,236,68,12,'#112338',3,gold)
    text(c,String(ar.year),0,244,49,pearl,'700 Jet','center')
  })
  c.restore()
}

function tire(c:C,x:number,t:number){
  c.save();c.translate(x,0);c.scale(.89,1)
  oval(c,0,0,71,71,tint(c,-48,-50,37,64,'#16161f','#303440','#14131d'),0,4,edge)
  oval(c,0,0,54,54,'#162537',0,4,'#8c9494')
  c.rotate(-t*662/71)
  for(let i=0;i<10;i++){
    c.rotate(TAU/10)
    paint(c,'M10 -6L45 -13L51 -5L10 4Z',steel(c,-14,4),1,edge)
    for(let j=0;j<4;j++){
      c.rotate(TAU/40)
      line(c,[64,-2],[66,1],1.6,'#464555')
    }
    c.rotate(-TAU/10)
  }
  oval(c,0,0,19,19,'#2e3944',0,3,'#e2dbc5')
  bolt(c,0,0,11,t)
  c.restore()
}
function car(c:C,t:number){
  spot(c,0,62,456,76,'#16131afd','#161926ba','#2d203100')
  rect(c,-310,-48,631,84,39,'#0d1120')
  for(const x of [-181,238]){
    spot(c,x,72,103,14,'#070813f7','#07081100')
    tire(c,x,t)
  }
  // Front bumper, wheel arches, greenhouse and rear pillar are cut
  // from the same enamel shell. The hub centres never leave the road.
  const body='M-357 14L-352 -69Q-348 -108 -208 -137L-77 -211Q-37 -233 161 -213Q212 -209 294 -156L352 -141Q365 -90 359 -25L345 7L313 21C309 -104 170 -114 165 23L-108 32C-106 -105 -250 -99 -255 31L-333 34Z'
  const shell=paint(c,body,tint(c,-10,-240,19,36,'#ffd59d','#fffbe2','#faf5d6','#d9dfd4','#94abb1','#587582'),4,edge)
  c.save();c.clip(shell)
  paint(c,'M-366 -50Q-10 -71 366 -146L382 -99Q108 -109 -362 -30Z','#fefadcab')
  paint(c,'M-361 0L385 -58V51H-375Z','#213c51')
  paint(c,'M-112 5L130 0L158 -32L10 -21Z','#526975')
  paint(c,'M-361 -46Q-287 -40 -272 -13L-277 12H-366Z','#0d2031',3,edge)
  for(let i=0;i<7;i++)line(c,[-350,-34+6*i],[-289,-25+5*i],2,'#45606e')
  paint(c,'M-174 -127L-58 -201Q-31 -218 146 -202Q204 -196 281 -143Z',
    tint(c,-16,-216,0,-119,'#577988','#183146','#0b1b2b'),4,edge)
  paint(c,'M-42 -201L26 -205L-65 -134L-149 -130ZM45 -206L63 -207L-13 -135L-38 -135Z','#ffdea649')
  paint(c,'M43 -212L56 -132M177 -206L211 -135M-84 -129Q-115 -80 -76 -3L136 -15L198 -118',
    null,5,'#1b3141')
  line(c,[50,-127],[62,-14],2.5,'#455663')
  for(const x of [8,114]){
    rect(c,x,-113,27,6,3,'#465b70')
    line(c,[x,-112],[x+23,-112],2,pearl)
  }
  paint(c,'M-25 -76L-12 -52L0 -75L14 -52L28 -76',null,9,'#187777')
  paint(c,'M-24 -76L-12 -52L0 -75',null,7,'#357bbe')
  paint(c,'M294 -118L367 -130L363 -101L313 -98Z','#a7281f',3,edge)
  line(c,[315,-107],[356,-113],6,'#ff745a')
  paint(c,'M-347 -81L-330 -100L-242 -96Q-275 -59 -347 -63Z','#1c313f',3,edge)
  paint(c,'M-344 -78L-327 -91L-262 -89Q-278 -67 -344 -70Z','#fffbe1',1.6,'#ffb94c')
  c.restore()
  paint(c,'M-93 -119Q-123 -127 -116 -149Q-73 -167 -61 -140L-75 -131Z','#264554',3,edge)
  oval(c,-93,-142,20,9,'#e7e1c2')
  for(let i=0;i<2;i++){
    const x=i?216:-205,y=i?-181:-128
    rect(c,x-17,y-11,35,22,9,'#25475e',2,edge)
    oval(c,x,y-8,16,6,'#b7d7d2')
    oval(c,x-4,y+1,7,5,'#080f21',0,1,'#759da9')
  }
  c.save();c.translate(30,-223)
  rect(c,-68,-16,136,25,10,steel(c,-19,9),2.5,edge)
  rect(c,-43,-46,86,35,10,'#162737',3,edge)
  oval(c,0,-42,43,9,'#c5d8d2',0,2,edge)
  const x=30*Math.sin(9*t)
  halo(c,x,-28,23,13,'cyan')
  line(c,[x-3,-28],[x+4,-28],4,'#e8fbfc')
  c.restore()
  const fire=ease(4.7,6.25,t)
  paint(c,'M-325 -81L-1400 -246V161L-325 -71Z',tint(c,-325,-74,-1225,-158,'#ffffbd9c','#ffdb6f0c','#fff6b500'))
  halo(c,-321,-77,142+fire*139,101+fire*128,'white')
  halo(c,-321,-77,151+fire*140,12+fire*27)
  sparkle(c,-321,-77,21+fire*33)
}
function chart(c:C,t:number){
  rect(c,-321,-297,695,146,22,'#0c2034ee',2,'#e0bd7c')
  for(const j of [0,1]){
    const y=-253+j*58
    text(c,j?'Waymo':'Local drivers',-292,y+10,29,pearl,'700 Gotham')
    const v=ease(.47+j*.68,1.55+j*.74,t)
    rect(c,-61,y-11,384,22,11,'#223f51')
    if(v>0)rect(c,-61,y-11,(j?19.2:384)*v,22,11,j?cyan:gold)
  }
}
export function light(s:Set){
  const {t,w,h,k,x,y,tall}=s
  const speed=ease(4.82,6.59,t)
  const base=.919+.045*t/6.4
  const shift=86*(1-ease(.02,2,t))
  const headX=mix(x+k*(-321*base+shift),w*(tall?.159:.286),speed)
  const headY=mix(y+k*(235-(71+77)*base),h*(tall?.268:.172),speed)
  const size=base+speed**3*5.7+7*ease(5.89,6.51,t)
  return {headX,headY,shift,size,speed}
}
export function waymo(s:Set){
  const {c,w,h,t,a,k,y}=s
  const {headX,headY,shift,size,speed}=light(s)
  const W=Math.max(w*1.52,h*2.12)*(1+.31*speed)
  const H=W*.5625
  const road=y+235*k
  c.save()
  c.drawImage(a.coast,(w-W)*(.679-.013*t),road-H*.964,W,H)
  const dusk=ease(1.4,6.4,t)
  rect(c,0,0,w,h,0,tint(c,0,0,0,road,'#0512253b','#0f224a99'))
  dissolve(c,dusk*.47,()=>rect(c,0,0,w,h,0,'#041831'))
  // Road, lane paint and wheels use the same pivot on the push into
  // the headlamp. Wheel angle follows the travel at the contact patch.
  c.translate(headX,headY);c.scale(size*k,size*k);c.translate(321,77)
  c.save()
  c.translate(0,71)
  const span=w/k+550
  rect(c,-span,-152,span*2,h/k+400,0,tint(c,0,-176,0,255,'#28303f','#293747','#665861','#1b2d36'))
  const step=280
  for(let i=-Math.ceil(span/step);i<span/step;i++){
    const u=i*step+mod(t*487-shift*.7,step)
    rect(c,u,-244,14,101,2,'#122437',1,edge)
    rect(c,u+4,-242,4,86,2,'#eac58a')
    rect(c,i*step+mod(t*662-shift,step),68,172,11,2,'#efc771')
  }
  rect(c,-span,-249,span*2,14,2,steel(c,-250,-236),1,edge)
  rect(c,-span,-155,span*2,17,2,steel(c,-155,-138),2,edge)
  c.restore()
  car(c,t)
  c.restore()
  c.save();locate(s)
  dissolve(c,windowed(t,.18,.68,4.15,4.92),()=>chart(c,t))
  c.restore()
}
