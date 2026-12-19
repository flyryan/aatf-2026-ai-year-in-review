import {type C,ease,mix,paint,tint,oval,pulse,spot,type as label,TAU} from '../overture/paint.ts'
import {type Shot} from './art.ts'
import {alpha,scope,set,edge,star,at,coin,flare,arc,portrait} from './stage.ts'
import {travel} from './camera.ts'

const scale=5/3
const firms=['Anthropic','Google','Meta','NVIDIA','OpenAI','xAI']
const dye='#45281e',rubric='#89382a'
function agreement(w:number,h:number,t:number){
  const move=ease(180.32,182.36,t)
  const wide=travel(t,[[174.11,1169],[175.3,1044],[179.68,986],[180.32,967],[181.74,325],[182.74,121]])
  // The rosette on the actual page is the point we travel through. Its
  // centre also locates the new sun, including on the most vertical crop.
  const tablet=ease(.54,.87,w/h)*(1-ease(180.77,181.38,t))
  return scope(w,h,363.5*scale,mix(170,275,move)*scale,wide,wide*.49,.692,mix(.505,.431,move),.607+.032*tablet)
}
export const seal=(w:number,h:number,t:number)=>at(agreement(w,h,t),363.5*scale,275*scale)
export const firstMark=(w:number,h:number,t:number)=>at(agreement(w,h,t),430*scale,97*scale)

export function pageLight(w:number,h:number,t:number){
  const frame=agreement(w,h,t)
  // The light follows the camera down the page. On phones the two ends
  // of a line can reach the sides of the frame before they reach the top.
  const shadow=travel(t,[[180.36,-160],[180.73,26],[181,88],[181.25,182],[181.54,280],[181.79,348]])
  const left=at(frame,286*scale,0)[0],right=at(frame,440*scale,0)[0]
  const margin=ease(.015,.119,Math.min(left,w-right)/w)
  // The last line above a portrait page sits about 5½ em below the date.
  const caption=.057+5.55*Math.min(.055*w/h,.048)
  const ink=(y:number)=>{
    const top=at(frame,0,(y-6)*scale)[1]/h
    const clearance=portrait(w,h)?ease(caption,caption+.042,top):1
    return clearance*margin*ease(shadow,shadow+72,y)
  }
  return {frame,shadow,ink}
}

export function signature(index:number,t:number){
  const start=175.69+.79*index,tap=start+.417
  const u=ease(start,tap,t)
  const tip=(width:number)=>286+u*Math.min(108,width)
  return {name:firms[index],y:99+index*27.9,tap,u,tip}
}

function sign(c:C,{name,y,u,tip}:ReturnType<typeof signature>){
  const write=()=>label(c,name,286,y+5.61,15.1,dye,'700 Gotham','left',108)
  if(u===1)return write()
  c.font='700 15.1px Gotham, sans-serif'
  const x=tip(c.measureText(name).width)
  c.save()
  c.beginPath();c.rect(282,y-14,x-282,24);c.clip()
  write()
  c.restore()
  // The pen light straddles the ink edge, outside the text clip.
  star(c,x,y+.97,2.85*Math.sin(Math.PI*u))
}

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
  const {frame,shadow,ink}=pageLight(w,h,t)
  set(c,frame,a.vellum,'#111d2a')
  c.scale(scale,scale)
  alpha(c,ink(54),()=>{
    label(c,'AI safety audits',363.5,61,17.61,rubric,'900 Gotham','center',185)
    label(c,'VOLUNTARY AGREEMENT',363.5,75,8.57,dye,'600 Jet','center')
    edge(c,[277,82],[450,82],.72,'#995726')
  })
  for(let i=0;i<firms.length;i++){
    const row=signature(i,t)
    const {y,tap,u}=row
    const opacity=ink(y)
    edge(c,[282,y+13],[445,y+13],.44,'#be965c')
    alpha(c,opacity*Math.sqrt(u),()=>sign(c,row))
    alpha(c,opacity*ease(tap-.056,tap+.013,t),()=>{
      emboss(c,430,y,pulse(t,tap,.051))
      star(c,434,y-5,4.55*pulse(t,tap+.076,.072))
    })
  }
  // As the camera pushes in, close the pool of light around the rosette.
  // The page darkens before oversized type can cross the captions.
  alpha(c,ease(180.43,180.81,t),()=>{
    const shade=c.createLinearGradient(0,shadow+122,0,shadow)
    shade.addColorStop(0,'#09192900')
    shade.addColorStop(.25,'#09192924')
    shade.addColorStop(.75,'#091929df')
    shade.addColorStop(1,'#091929')
    c.fillStyle=shade
    c.fillRect(frame.left/scale-1,frame.top/scale-1,frame.width/scale+2,frame.width/scale*h/w+2)
  })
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
