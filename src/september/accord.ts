import {type C,ease,mix,paint,tint,oval,pulse,spot,type as label,TAU} from '../overture/paint.ts'
import {type Shot} from './art.ts'
import {alpha,scope,set,edge,star,at,coin,flare,arc} from './stage.ts'
import {travel} from './camera.ts'

const scale=5/3
const firms=['Anthropic','Google','Meta','NVIDIA','OpenAI','xAI']
const dye='#45281e',rubric='#89382a'
function agreement(w:number,h:number,t:number){
  const move=ease(180.32,182.36,t)
  const wide=travel(t,[[174.11,1169],[175.3,1044],[179.68,986],[180.32,967],[181.74,325],[182.74,121]])
  // The rosette on the actual page is the point we travel through. Its
  // centre also locates the new sun, including on the most vertical crop.
  return scope(w,h,363.5*scale,mix(170,275,move)*scale,wide,wide*.49,.692,mix(.505,.431,move),.607)
}
export const seal=(w:number,h:number,t:number)=>at(agreement(w,h,t),363.5*scale,275*scale)
export const firstMark=(w:number,h:number,t:number)=>at(agreement(w,h,t),430*scale,97*scale)

function emboss(c:C,x:number,y:number,lit:number){
  c.save();c.translate(x,y)
  const size=1-.24*lit
  c.scale(size,size)
  spot(c,.6,2,12,9,'#60291cbc','#9d572a00')
  const p=new Path2D()
  for(let i=0;i<=48;i++){
    const angle=i*TAU/48,r=i%2?7.82:8.68
    p.lineTo(r*Math.cos(angle),r*Math.sin(angle))
  }
  p.closePath()
  paint(c,p,tint(c,-5,-7,5,7,'#ffb085','#9e3424','#67231f','#ca4c31'),.52,'#692821')
  oval(c,0,-.38,6.31,6.31,tint(c,-1,-7,1,7,'#741512','#bb4028','#7c2119'),0,.76,'#e4824f')
  paint(c,'M-3-.4L-.93 1.91L3.78-2.84',null,1.53,'#ffdd92')
  c.restore()
}

export const accord:Shot=(c,w,h,t,a)=>{
  const frame=agreement(w,h,t)
  set(c,frame,a.vellum,'#111d2a')
  c.scale(scale,scale)
  label(c,'AI safety audits',363.5,61,17.61,rubric,'900 Gotham','center',185)
  label(c,'VOLUNTARY AGREEMENT',363.5,75,8.57,dye,'600 Jet','center')
  edge(c,[277,82],[450,82],.72,'#995726')
  for(let i=0;i<firms.length;i++){
    const y=99+i*27.9,when=175.69+.79*i
    const u=ease(when,when+.417,t)
    edge(c,[282,y+13],[445,y+13],.44,'#be965c')
    alpha(c,Math.sqrt(u),()=>{
      const tip=286+111*u
      c.beginPath();c.rect(282,y-14,tip-282,24);c.clip()
      label(c,firms[i],286,y+5.61,15.1,dye,'700 Gotham','left',108)
      if(u<1)star(c,tip,y+.97,2.85*Math.sin(Math.PI*u))
    })
    const tap=when+.417
    alpha(c,ease(tap-.056,tap+.013,t),()=>{
      emboss(c,430,y,pulse(t,tap,.051))
      star(c,434,y-5,4.55*pulse(t,tap+.076,.072))
    })
  }
  const sealTime=179.93
  alpha(c,ease(sealTime-.159,sealTime+.392,t),()=>{
    c.translate(363.5,275)
    c.rotate(.26*ease(179.75,180.54,t)+2.4*ease(180.4,182.89,t))
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(let i=0;i<3;i++){
        paint(c,arc(0,0,21+i*1.94,21+i*1.94,-.27,.27),null,.7,'#c7923c')
      }
      c.restore()
    }
    coin(c,0,0,18.13,.63)
    const r=ease(180.35,181.9,t)
    for(let i=0;i<12;i++){
      c.rotate(TAU/12)
      paint(c,'M-1.1-7L0-12L1.1-7Z','#875429')
    }
    oval(c,0,0,6.11,6.11,tint(c,-5,-5,3,6,'#fff4ac','#e5983c'),0,.61,'#70401f')
    flare(c,0,0,9+46*r,'#ffd46d',.27+.72*r)
  })
  c.restore()
}
