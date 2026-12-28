import {type C,type Point,TAU,paint,oval,spot,pulse,tint,ease,mix,sheet,type as text} from '../overture/paint.ts'
import {rand,edge,alpha,star} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {ring,metal} from '../riemann/brass.ts'
import {type Camera,midline} from './cupola.ts'
import {plane} from './tiling.ts'
import type {Art} from './art.ts'
import {emptied} from '../overture/kept.ts'

// One revolution per hour. Let the gears accelerate into each new
// quarter of the phrase, then seat the hands at exactly three o'clock.
export const hours=[46.42,48.38,49.96,51.8]
export const elapsed=(t:number)=>travel(t,[
  [hours[0],0],[hours[1],1],[hours[2],2],[hours[3],3]
])
const warm=['#2a1724','#81411e','#fcc16c','#fff1bd','#bf732e','#5b2a1b']
const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
const polar=(a:number,r:number):Point=>[r*Math.sin(a),-r*Math.cos(a)]
let copper:HTMLCanvasElement|undefined
emptied(()=>{copper=undefined},'october')
function enamel(){
  if(copper)return copper
  const c=sheet(1440,1440)
  c.translate(720,720);c.scale(2,2)
  const sky=c.createRadialGradient(-44,-95,0,0,0,313)
  for(const [i,s] of ['#326576','#203d5d','#0f2642','#10192e','#051324','#0d2335'].entries())sky.addColorStop(i/5,s)
  oval(c,0,0,320,320,sky)
  // Constellations and engine-turned guilloché are cut into the dial.
  for(let i=0;i<688;i++){
    const p=polar(rand(i*7+5)*TAU,Math.sqrt(rand(i+4))*302)
    const r=.42+rand(i*4+3)**5*1.84
    oval(c,...p,r,r,i%3?'#ffeac7b0':'#a0fbef96')
  }
  for(let j=0;j<46;j++){
    const frame=new Path2D()
    for(let i=0;i<=98;i++){
      const a=i*TAU/98,b=j*TAU/46
      frame.lineTo(Math.cos(a)*83+98*Math.cos(b),Math.sin(a)*83+98*Math.sin(b))
    }
    paint(c,frame,null,.86,'#d5c39e47')
  }
  const sheen=tint(c,-152,-268,183,273,...metal)
  for(const [r,width] of [[192,5],[212,2],[275,2.8],[304,6],[312,3]]){
    oval(c,0,0,r,r,'#0000',0,width,sheen)
    oval(c,0,0,r+width*.5,r+width*.5,'#0000',0,1.4,'#351a16')
  }
  for(let i=0;i<60;i++){
    const a=i*TAU/60
    const major=i%5===0
    edge(c,polar(a,major?276:289),polar(a,301),major?4.25:1.98,major?'#ffc46d':'#e9b76d')
    if(major){
      // Stand each numeral on the inner ring, as on a watch. Upright, the
      // width of VIII reaches across both rings.
      const numeral=roman[i/5]
      c.save()
      c.translate(...polar(a,243.5));c.rotate(a)
      c.font='bold 44px Georgia,serif';c.textAlign='center'
      c.fillStyle='#3c211b';c.fillText(numeral,1,17,92)
      c.fillStyle='#ffe5a2';c.fillText(numeral,0,15,92)
      c.restore()
      star(c,...polar(a,201),9,a)
    }else if(i%5===3){
      const [x,y]=polar(a-TAU/120,242)
      oval(c,x,y,3.4,3.4,'#cc9057')
    }
  }
  oval(c,0,0,43,43,'#11223b',0,2,sheen)
  copper=c.canvas
  return copper
}
function needle(c:C,angle:number,reach:number,hand:boolean,shine:number){
  c.save()
  c.rotate(angle);c.scale(hand?.82:1.17,reach/240)
  const stem=new Path2D('M0 76Q-23 63-11 49L-7 22V-124L-12 -147 0 -209 12 -147 7 -124 7 22 11 49Q23 63 0 76Z')
  const tip=new Path2D('M0 -240L19 -182 6 -190 0 -149 -6 -190 -19 -182Z')
  c.save();c.translate(7,6)
  paint(c,stem,'#0209169c',6,'#00081451');paint(c,tip,'#0209169c')
  c.restore()
  const gold=tint(c,-14,0,14,0,...warm)
  const blue=tint(c,-13,0,12,0,'#132438','#419597','#ccfff7','#4cb4a7','#072b3d')
  paint(c,stem,gold,2.7,'#4b2417')
  paint(c,tip,hand?blue:gold,2,'#4c221a')
  paint(c,'M0 -238L0 -169 -5 -184 -11 -191Z',hand?'#cafffa':'#ffedc3')
  oval(c,0,52,7.17,8.13,'#191923',0,3.1,gold)
  if(shine>.01){
    alpha(c,shine,()=>{
      spot(c,0,-226,79,68,'#fdfbaf','#ffb1355c','#ff800000')
      star(c,0,-235,22)
    })
  }
  c.restore()
}

function face(c:C,t:number){
  const u=elapsed(t)
  c.drawImage(enamel(),-360,-360,720,720)
  const sweep=u*TAU/12
  const contact=pulse(t,hours[3],.45)
  if(u>0){
    const wedge=new Path2D()
    wedge.moveTo(0,0);wedge.arc(0,0,188,-Math.PI*.5,sweep-Math.PI*.5);wedge.closePath()
    const g=c.createRadialGradient(0,0,0,0,0,190)
    g.addColorStop(0,'#54f4cc24');g.addColorStop(.68,'#58fff775');g.addColorStop(1,'#c7ffffad')
    paint(c,wedge,g,1.5,'#cbfff2')
    const arc=new Path2D()
    arc.arc(0,0,288.8,-Math.PI*.5,sweep-Math.PI*.5)
    paint(c,arc,null,9,'#ffad4b8c')
    paint(c,arc,null,3.7,'#fffac5')
    star(c,...polar(sweep,289),14+contact*15)
  }
  for(let i=0;i<3;i++){
    const a=(i+1)*TAU/12,when=hours[i+1]
    const catchLight=pulse(t,when,.21)
    alpha(c,ease(when-.11,when+.12,t)*.32+.68*catchLight,()=>{
      const p=polar(a,201)
      c.globalCompositeOperation='lighter'
      spot(c,...p,56,56,'#ffefbd','#f9a04179','#ff780000')
      star(c,...p,13+catchLight*14.4)
    })
  }
  needle(c,sweep,191,false,contact)
  needle(c,u*TAU,283,true,.52*ease(0,.24,u)*(1-ease(2.86,3,u)))
  oval(c,0,0,24.7,24.7,tint(c,-12,-23,8,25,...metal),0,3,'#1d1420')
  oval(c,0,0,13.2,13.2,tint(c,-7,-12,7,13,'#196068','#97d4c6','#19435f'),0,2,'#28161a')
  oval(c,-3,-6,5,3,'#f1ffffad',-.4)
}
// One axle carries both faces. The toothed wheel keeps turning while
// the dial tips over, giving the coloured glass a physical reverse side.
export const turnover=[52.3,54.66] as const
export function pivot(cam:Camera,t:number){
  // At the end the dial swings open like a door, and the camera goes through.
  const open=ease(63.05,63.77,t),a=cam.project(1.5*open,midline+.5*open,0)
  const tilt=travel(t,[[44.76,-1.578],[45.4,-1.01],[46.65,-.183],[49.6,.128],[51.94,.047],
    [turnover[0],.011],[turnover[1],Math.PI+.136],[57,Math.PI-.084],[62.32,Math.PI+.073],
    [63.1,Math.PI+.1],[63.95,1.46*Math.PI]])
  const zoom=travel(t,[[44.76,.54],[46.33,1.019],[47.01,.997],[50.15,1],[51.99,1.023],[53.7,.966],
    [55.7,1.083],[59.1,1.047],[62.96,1.075],[63.95,1]])
  return {x:a.x,y:a.y,k:cam.k*zoom/829*(open?mix(1,5.3/Math.max(.5,a.depth),open):1),depth:a.depth,angle:tilt,turn:Math.cos(tilt),rim:Math.sin(tilt)}
}
export function chronometer(c:C,cam:Camera,t:number,a:Art){
  if(t<44.76||t>64.2)return
  const p=pivot(cam,t)
  if(p.depth<.5)return
  const k=Math.abs(p.turn),h=Math.abs(p.rim)
  c.save()
  c.translate(p.x,p.y);c.rotate(cam.bank*.71);c.scale(p.k,p.k)
  c.globalAlpha*=ease(44.76,45.38,t)*(1-ease(.5,1.6,2.1-p.depth))
  spot(c,0,6,592,586,'#0f1728','#0c182ae8','#0c152500')
  spot(c,0,0,537,537,'#ffc164dd','#cb67136a','#f8910400')
  c.save()
  const spin=(t-45.4)*.156+.414*ease(...turnover,t)
  c.scale(.152+.848*k,1)
  ring(c,a,1,381,-spin)
  c.restore()
  const width=33*h
  // Sweep the visible half of the far lip around the solid barrel.
  const edgeR=new Path2D()
  edgeR.ellipse(width*.5,0,341*k,341,0,-Math.PI*.5,Math.PI*.5)
  edgeR.ellipse(-width*.5,0,341*k,341,0,Math.PI*.5,Math.PI*1.5)
  edgeR.closePath()
  paint(c,edgeR,tint(c,0,-342,0,342,...warm,...metal),2.8,'#241315')
  if(k>.007){
    c.save()
    c.translate(-width*.5*Math.sign(p.turn*p.rim),0)
    c.scale(k,1)
    if(p.turn>0)face(c,t)
    else plane(c,t)
    ring(c,a,0,351,.119+spin*.091)
    c.restore()
  }
  const flash=pulse(t,46.53,.211)+pulse(t,53.44,.17)
  alpha(c,flash,()=>{
    c.globalCompositeOperation='lighter'
    spot(c,0,0,t>52?105:351,374,'#fff7cb','#ffac445d','#ef620000')
    star(c,0,0,32)
  })
  c.restore()
}
