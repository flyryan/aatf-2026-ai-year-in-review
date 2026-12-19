import {sat,TAU} from '../stage/math.ts'
import {type C,ease,oval,paint,spot,tint,type,pulse} from '../overture/paint.ts'
import {pieces} from '../february/mosaic.ts'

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
export const pixelColors=['#364245','#ff835a','#fff7dc','#ffbd4f','#65cdc1','#ffd781']
const amber='#ffcc65'
function display(c:C,t:number){
  const n=completed(t),settle=ease(.04,.864,t),glow=pulse(t,7.425,.28)
  const scan=298*settle-148
  c.save()
  c.transform(1,-.022,.039,1,503,369)
  spot(c,0,5,182,174,'#4e432a90','#9b5f1000')
  if(settle<1){
    c.save()
    c.beginPath();c.rect(-163,scan+2,326,160-scan);c.clip()
    for(const {x,y,face} of pieces){
      c.fillStyle=pixelColors[face]
      c.fillRect(23*x-9,23*y-9,18,18)
    }
    c.restore()
  }
  // One raster pass replaces the old rows in order. Even on a seek,
  // no part of a letter is ever printed over a still-lit enamel tile.
  if(settle>0&&settle<1){
    c.save();c.globalAlpha*=Math.sin(Math.PI*settle)**.5
    spot(c,0,scan,167,21,'#fff4c8b1','#ffb04100')
    c.fillStyle=tint(c,-143,0,143,0,'#ffbf4600','#fffac9','#ffbf4600')
    c.fillRect(-143,scan-1.4,286,2.8)
    c.restore()
  }
  c.beginPath();c.rect(-160,-156,320,scan+154);c.clip()
  type(c,'autoresearch',-143,-92,39,'#fbe8b6','600 Jet','left',282)
  // One mark per run. No made-up quality curve or implied success rate.
  for(let j=0;j<100;j++){
    const x=(j%20-9.5)*14.4,y=36+Math.floor(j/20)*17.6
    const g=ease(-.032,.07,t-trialTime(j+1))
    c.fillStyle=j<n?amber:'#74684a'
    c.fillRect(x-4,y+5-10*g,8,3+10*g)
    if(j<n&&t-trialTime(j+1)<.29)spot(c,x,y+2,18,19,'#fff9baac','#ff981500')
  }
  c.fillStyle='#ffd58160';c.fillRect(-142,-72,280,2.2)
  type(c,'Trials',-143,-11,36,'#f9e9bd','600 Jet','left',117)
  if(n>0)spot(c,75,-27,110,73,'#ffb32736','#ff881c00')
  type(c,String(n),139,-9,63,amber,'900 Gotham','right',137)
  for(let j=-132;j<139;j+=5){c.fillStyle='#07131622';c.fillRect(-143,j,282,1.1)}
  if(glow>.01)spot(c,0,33,218,142,'rgba(255,193,84,'+glow*.26+')','#dc8a1200')
  c.restore()
}
export function monitor(c:C,im:HTMLImageElement,t:number){
  c.save()
  spot(c,509,478,185,42,'#210c0aee','#3313079f','#21161200')
  spot(c,480,490,86,16,'#240c07b5','#0e090a00')
  c.translate(284,132);c.scale(.48,.48)
  c.drawImage(im,0,0,820,820)
  display(c,t)
  c.translate(380,649)
  oval(c,0,0,23,25,tint(c,-12,-12,18,25,'#ffe09a','#c48a44','#936034'),0,2.4,'#462015')
  c.rotate(TAU*dial(t)-.86)
  paint(c,'M-3 -25L-2 -7L3 -7L4 -25Z','#4a2d19')
  c.restore()
}
