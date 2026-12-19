import {sat,TAU} from '../stage/math.ts'
import {type C,ease,oval,paint,spot,tint,type,pulse} from '../overture/paint.ts'
import {phosphor,glass,line,curtain,rect} from './tube.ts'

// The first three clicks are countable by ear. Then six doublings in
// speed fit 97 more runs under the passage from moonlight to sunlight.
export function trialTime(n:number){
  if(n<4)return [0,1.25,2.25,3][n]
  return 3+4.4*Math.log2(1+63*(n-3)/97)/6
}
export function completed(t:number){
  return t<1.25?0:t<2.25?1:t<3?2:
    Math.floor(3+97*(2**(6*sat((t-3)/4.4))-1)/63+1e-8)
}
// Advance the dial only during the audible movement before each click.
export function dial(t:number){
  const n=completed(t)
  if(n===100)return 1
  const at=trialTime(n+1),lead=Math.min(.104,(at-trialTime(n))*.57)
  return (n+ease(at-lead,at,t))/100
}
const amber='#ffcc65'

// Draw each glyph tangent to the face, including while the beam is
// passing over it. Small text remains native-resolution on the pullback.
function lettering(c:C,text:string,x:number,y:number,width:number,size:number,color:string){
  const step=width/text.length
  for(let i=0;i<text.length;i++){
    const u=x+step*(i+.5)
    const [cx,cy]=glass(u,y),[dx,dy]=glass(u+1,y)
    c.save();c.translate(cx,cy);c.rotate(Math.atan2(dy-cy,dx-cx))
    type(c,text[i],0,0,size,color,'600 Jet','center',step*1.06)
    c.restore()
  }
}

export function display(c:C,t:number){
  const n=completed(t),settle=ease(.066,.954,t),glow=pulse(t,7.425,.28)
  const scan=306*settle-154
  c.save()
  c.translate(284+.48*503,132+.48*369)
  c.scale(.48,.48)
  c.save()
  c.globalAlpha*=ease(-1,-.2,t)
  spot(c,0,5,182,174,'#4e432a90','#9b5f1000')
  c.restore()
  if(settle<1){
    c.save()
    if(settle>0)curtain(c,scan+3,true)
    phosphor(c,t)
    c.restore()
  }
  if(settle>0&&settle<1){
    c.save()
    c.globalAlpha*=Math.sin(Math.PI*settle)**.63
    const beam=line(scan,-159,159)
    const shine=tint(c,-174,0,174,0,'#ffbf4600','#fffac9','#ffbf4600')
    paint(c,beam,null,2.4,shine)
    for(const thickness of [11,23,34]){
      c.save();c.globalAlpha*=.144
      paint(c,beam,null,thickness,shine)
      c.restore()
    }
    c.restore()
  }
  if(settle>0){
    c.save()
    if(settle<1)curtain(c,scan-3,false)
    lettering(c,'autoresearch',-137,-81,274,39,'#fbe8b6')
    // One mark per run, on the same glass as the music box tiles.
    for(let j=0;j<100;j++){
      const x=(j%20-9.5)*14,y=32+Math.floor(j/20)*16.6
      const g=ease(-.032,.07,t-trialTime(j+1))
      c.fillStyle=j<n?amber:'#74684a'
      rect(c,x-4,y+5-10*g,8,3+10*g)
      if(j<n&&t-trialTime(j+1)<.29)spot(c,...glass(x,y+2),18,19,'#fff9baac','#ff981500')
    }
    paint(c,line(-65,-138,138),null,2.2,'#ffd58160')
    lettering(c,'Trials',-136,-9,111,36,'#f9e9bd')
    if(n>0)spot(c,75,-27,110,73,'#ffb32736','#ff881c00')
    c.save();c.translate(...glass(134,-7));c.rotate(-.044)
    type(c,String(n),0,0,63,amber,'900 Gotham','right',137)
    c.restore()
    c.restore()
  }
  if(t>-1){
    c.save()
    c.globalAlpha*=ease(-1,0,t)
    for(let j=-133;j<137;j+=4.4)paint(c,line(j,-160,160),null,1.12,'#06101526')
    spot(c,123,-121,58,35,'#fff7df20','#fff7e000')
    if(glow>.01)spot(c,0,33,218,142,'rgba(255,193,84,'+glow*.26+')','#dc8a1200')
    c.restore()
  }
  c.restore()
}
export function monitor(c:C,im:HTMLImageElement,t:number){
  c.save()
  spot(c,509,478,185,42,'#210c0aee','#3313079f','#21161200')
  spot(c,480,490,86,16,'#240c07b5','#0e090a00')
  c.translate(284,132);c.scale(.48,.48)
  c.drawImage(im,0,0,820,820)
  c.translate(380,649)
  oval(c,0,0,23,25,tint(c,-12,-12,18,25,'#ffe09a','#c48a44','#936034'),0,2.4,'#462015')
  c.rotate(TAU*dial(t)-.86)
  paint(c,'M-3 -25L-2 -7L3 -7L4 -25Z','#4a2d19')
  c.restore()
}
