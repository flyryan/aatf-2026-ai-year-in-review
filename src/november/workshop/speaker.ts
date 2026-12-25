import {type C,type Point,TAU,ease,mix,paint,oval,pulse,spot,tint,stops,windowed} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {rand} from '../../stage/math.ts'
import {hits} from './timing.ts'
import {alpha,bone,brass,copper,edge,flare,gold,hoop,ink,jade,label,line,phosphor,ring,screw,steel,track} from './stage.ts'

const lead:Point[]=[[-76,27],[-48,27],[-36,39],[-4,39],[5,30],[5,17],[17,17],[17,0]]
export const trace=track(lead)
export const faceX=521,faceY=358
export function pose(t:number){
  const spin=ease(...hits.flip,t)
  const a=.222+spin*Math.PI+.039*pulse(t,hits.flip[1],.086)
  const cos=Math.cos(a),sin=Math.sin(a)
  const side=cos<0?-1:1
  const sy=Math.abs(cos),offset=24*side*sin
  const world=([x,y]:Point):Point=>[faceX+x,faceY+offset+sy*y]
  return {spin,sy,sin,side,offset,world}
}
let perforations:Path2D|undefined
function grille(){
  if(perforations)return perforations
  const mesh=new Path2D()
  for(let i=-18;i<=18;i++)for(let j=-18;j<=18;j++){
    const x=4.3*i+2.15*(j%2),y=3.75*j
    if(x*x+y*y>65.2**2)continue
    mesh.moveTo(x+1.47,y)
    mesh.arc(x,y,1.47,0,TAU)
  }
  return perforations=mesh
}
function front(c:C,t:number){
  const p=hits.speaker.reduce((a,at)=>a+pulse(t,at,.157),0)
  const focus=windowed(t,1.18,1.43,3.38,3.89)
  const flex=p*(.55+.45*Math.cos(t*36))
  oval(c,0,0,104,104,tint(c,-86,-50,83,77,'#2b4147','#152934','#1b3543','#39525b','#142333'),0,2.2,ink)
  hoop(c,100,5.8,brass(c,-85,-42,72,85))
  ring(c,0,0,94,1.4,'#b5a16b')
  ring(c,0,0,91.4,.8,'#040d16')
  for(let i=0;i<32;i++){
    c.save();c.rotate(i*TAU/32)
    if(i%8===4)screw(c,0,-87,3.53,i*.233)
    else if(i%16!==0){
      edge(c,[0,-87.5],[0,-84],1.6,'#d69c52')
      edge(c,[1.1,-87.5],[1.1,-84],1.2,'#101b25')
    }
    c.restore()
  }
  // The rubber surround flexes independently of the brass grille.
  const rubber=stops(c.createRadialGradient(-11,-13,0,0,0,78),['#49515b','#3e3e47','#787066','#433b39','#100f19'])
  oval(c,0,0,78,78,rubber,0,1.7,ink)
  hoop(c,77.5,4.3,copper(c,-47,-70,44,67))
  hoop(c,69+flex*2,2.6,brass(c,-42,-63,42,63))
  paint(c,grille(),'#120f1a')
  for(let i=0;i<3;i++){
    c.save();c.rotate(i*TAU/3)
    paint(c,'M-7 -3L-2.9 -69H2.9L7 -3Z',brass(c,-5,0,4,0),1.75,ink)
    c.restore()
  }
  oval(c,0,0,39,39,tint(c,-23,-28,23,29,'#162937','#0a202d','#244447'),0,1.4,ink)
  hoop(c,38,3.6,brass(c,-17,-35,27,23))
  ring(c,0,0,32,1.2,'#304d53')
  alpha(c,.31+.69*focus,()=>{
    spot(c,0,0,37+32*flex,31+30*flex,'#ffc34f87','#ffbc5a00')
    for(let i=-5;i<=5;i++){
      const volume=hits.speaker.reduce((s,x)=>s+16*pulse(t-i*.02,x,.175),3)
      const h=1.1+volume*(.61+.39*Math.cos(i*1.95-t*14))*(1-.096*Math.abs(i))
      edge(c,[i*5,-h],[i*5,h],2.7,i===0?bone:gold)
    }
  })
  box(c,-31,73,62,19,5,brass(c,-30,67,27,100),1.4,ink)
  alpha(c,ease(1.16,1.31,t),()=>label(c,'Codex',0,83,13.8,ink,'900 Gotham',50))
  alpha(c,focus,()=>{
    for(const at of hits.speaker){
      const life=(t-at+.041)/.73
      if(life<0||life>1)continue
      const r=37+life*96
      alpha(c,(1-life)**1.29,()=>{
        c.globalCompositeOperation='screen'
        ring(c,0,0,r,5,'#ffbd542e');ring(c,0,0,r,1.42,'#ffdc94')
      })
    }
    flare(c,0,-84,22,'#ffbf48',.21+flex*.62)
  })
  oval(c,0,-85,3.8,3.8,focus>.2?bone:'#96644a',0,.9,ink)
}
function chip(c:C,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/12,r/12)
  for(let j=0;j<4;j++){
    c.rotate(Math.PI*.5)
    for(let i=0;i<8;i++){
      const x=-9.2+i*2.62
      box(c,x-.81,-15,1.65,5,.21,steel(c,x,-15,x,-10),.28,ink)
    }
  }
  box(c,-12,-11,24,25,1.1,'#091819',.65,ink)
  box(c,-12,-12,24,24,1.18,tint(c,-9,-13,11,12,'#69675b','#2c3133','#343535','#131823'),.76,ink)
  edge(c,[-11,-11],[11,-11],.49,'#edc78583')
  oval(c,-9,-8.8,1.2,1.2,'#090e14')
  c.restore()
}
// The camera follows the light until its trail is as wide as a hand. Let it
// fall off evenly to the sides, and let the light take it in before that.
const soft=22
function afterglow(c:C,from:number,to:number){
  if(to-from<.0001)return
  const path=new Path2D()
  for(let i=0;i<=54;i++)path.lineTo(...trace(mix(from,to,i/54)))
  const light=(r:number)=>.13*(1-r)**2+.5*Math.exp(-((r/.24)**2))
  c.save()
  c.globalCompositeOperation='screen'
  const base=c.globalAlpha
  for(let i=1;i<=soft;i++){
    const r=1-i/(soft+1)
    c.globalAlpha=base*(light(r)-light(r+1/(soft+1)))
    paint(c,path,null,10.9*r,'#ffe69b')
  }
  c.globalAlpha=base
  paint(c,path,null,.9,'#ffe69b')
  c.restore()
}
function circuit(c:C,t:number){
  oval(c,0,0,104,104,brass(c,-109,-46,86,83),0,1.85,ink)
  oval(c,0,0,97,97,tint(c,-56,-82,76,64,'#296258','#144b40','#0c392f','#1b413f','#112e35'),0,1.9,ink)
  ring(c,0,0,92,1.05,'#ffeec17c')
  for(let i=0;i<8;i++){
    c.save();c.rotate(i*TAU/8)
    for(let j=0;j<6;j++){
      const a=-21+6.7*j,top=-79+2*rand(i+j)
      const b=a+8+rand(j*6)*4
      const route:Point[]=[[a,top],[a,-60-j*.7],[b,-60-j*.7+b-a],[b,-27+rand(i+j)*8]]
      line(c,route,1.65,'#092c27');line(c,route,.88,'#ab8650')
      oval(c,a,top,1.57,1.57,'#e2ba85',0,.47,ink)
      oval(c,a,top,.62,.62,'#173133')
      if(j%2===1){
        box(c,a-2.31,-66,4.6,9.7,.49,steel(c,a,-66,a,-56),.58,ink)
        box(c,a-2.41,-63.7,4.82,5.1,.3,i%2?'#352726':'#bd8c5f',.45,ink)
      }
    }
    if(i%2===1)screw(c,0,-87,3.25,.86*i)
    if(i%2===0){
      oval(c,-23,-48,6.5,7.2,'#151722')
      oval(c,-23,-50,6.3,6.1,steel(c,-29,-56,-19,-43),0,.83,ink)
      edge(c,[-27,-50],[-19,-50],.8,ink)
      edge(c,[-23,-54],[-23,-46],.8,ink)
    }
    c.restore()
  }
  chip(c,-30,-16,13);chip(c,18,-1,18.8)
  chip(c,6,55,9);chip(c,49,-38,6)
  box(c,-50,-88,28,17,1.8,steel(c,-50,-88,-50,-71),.91,ink)
  box(c,-48,-85,24,5,1,'#201e22',.68,ink)
  for(const x of [-63,-49,-35,-21]){
    oval(c,x,11,2.55,2.55,jade,0,.76,ink)
    flare(c,x,11,6,'#92ffbd',.6*pulse(t,5.52+(x+63)*.009,.158))
  }
  // Follow one continuous copper lead into the square on the die.
  const u=ease(...hits.trace,t),p=trace(u)
  line(c,lead,4.3,'#143129')
  line(c,lead,2.57,copper(c,-55,18,20,41))
  line(c,lead,.74,'#ffe3a6')
  oval(c,-76,27,4.7,4.7,brass(c,-80,23,-73,30),0,1,ink)
  box(c,5,-10,24,19,2,'#0b2529',.88,'#cf9859')
  const beam=windowed(t,5.79,6.25,7.59,7.68)
  alpha(c,beam,()=>{
    afterglow(c,Math.max(0,u-.19*(1-ease(7.2,7.47,t))),u)
    flare(c,...p,phosphor.trace,'#ffc457',.975)
  })
}

function cradle(c:C){
  spot(c,11,144,204,39,'#1d1219e2','#3f2218ae','#22100f00')
  oval(c,0,141,154,22,'#21151b')
  oval(c,0,139,152,21,copper(c,-150,0,151,0),0,2,ink)
  oval(c,0,131,152,22,tint(c,-26,121,13,160,'#192a32','#4d6669','#20323a'),0,2,ink)
  oval(c,0,129,137,17,'#14232a',0,1.8,'#d69657')
  for(const x of [-116,116])screw(c,x,140,3.6)
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    paint(c,'M86 128Q122 119 120 86L119 -3Q120 -21 136 -20Q151 -19 149 2L143 94Q141 127 119 135L88 135Z',
      brass(c,99,32,151,34),2.4,ink)
    paint(c,'M109 126Q136 121 136 79L137 13L126 10L126 91Q124 109 109 126Z','#6e402c',1,'#fff4b4')
    box(c,98,-8,38,16,2,steel(c,0,-8,0,8),1.5,ink)
    c.restore()
  }
}

// Rotation about a fixed left/right spindle. Each metal hoop follows a
// different axial station. The side is visible through the entire turn.
export function speaker(c:C,t:number){
  c.save();c.translate(faceX,faceY)
  cradle(c)
  const {sy,side,offset,spin}=pose(t)
  const run=Math.abs(offset),r=104
  const metal=brass(c,-r,-11,r,7)
  const body=tint(c,-r,0,r,0,'#142329','#456063','#21414b','#1d3843','#0f252d')
  const high=Math.max(.15,r*sy)
  oval(c,0,-offset,r,high,body,0,1.85,ink)
  c.fillStyle=body;c.fillRect(-r,-run,2*r,run*2)
  for(const x of [-r,r])edge(c,[x,-run],[x,run],2,ink)
  if(run>.5){
    for(const z of [-.961,-.712,.61,.92]){
      const p=new Path2D()
      p.ellipse(0,z*run,r,high,0,offset>0?Math.PI:0,offset>0?TAU:Math.PI)
      paint(c,p,null,3.74,ink)
      paint(c,p,null,2.36,metal)
    }
    if(run>3)for(let j=-17;j<=17;j++){
      const x=r*Math.sin(j*.078),y=-Math.sign(offset)*high*Math.cos(j*.078)
      edge(c,[x,y-.36*run],[x,y+.33*run],Math.cos(j*.078)*3.67,'#0e1d24')
    }
  }
  if(sy>.001){
    c.save()
    c.translate(0,offset);c.scale(1,sy)
    if(side>0)front(c,t)
    else circuit(c,t)
    c.restore()
  }
  for(const x of [-134,134]){
    oval(c,x,0,15.7,17.4,brass(c,x-13,-14,x+10,11),0,1.6,ink)
    screw(c,x,0,9.6,.41+Math.PI*spin)
  }
  c.restore()
}
