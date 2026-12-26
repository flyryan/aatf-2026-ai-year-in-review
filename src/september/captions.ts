import {type C,ease,TAU,oval,pulse,type as label} from '../overture/paint.ts'
import {trials} from './orbit.ts'
import {amber,cream,portrait,sky,mint,alpha,edge} from '../august/stage.ts'
import {at,cuts,current,end} from './timing.ts'
import {caption as augustCaption,shade} from '../august/captions.ts'
import {titles,type Title} from './copy.ts'
import {beat,headlines,shadeDepth} from './headline.ts'
import {ours} from '../overture/stream.ts'

const titlesByStart=new Map(titles.map(s=>[at[s.id],s]))
const metric=new Map<string,number>()
function measure(c:C,text:string,font:string){
  const key=font+text
  let size=metric.get(key)
  if(!size){
    c.font=font.replace(' ',' 100px ')+',Jet,sans-serif'
    size=c.measureText(text).width/100
    if(ours(c.font))metric.set(key,size)
  }
  return size
}

function layout(c:C,w:number,h:number,title:Title){
  const tall=portrait(w,h),x=.058*w
  const limit=w*(tall?.885:.371),top=h*(tall?.057:.1)
  const maxHeight=h*(tall?.319:.71)
  let em=Math.min(w*(tall?.055:.0297),h*(tall?.048:.054))
  let y=0,small=false
  const rows=[title.stamp,...title.lines].map((s,i)=>{
    const stamp=!i,gold=s.startsWith('*'),p=s.startsWith('+')
    if(p)small=true
    // Gotham has no non-breaking hyphen, and a canvas never breaks a line.
    const text=s.replace(/^[+*]/,'').replaceAll('‑','-')
    const k=stamp?(tall?.68:.607):gold?(small?1.016:1.122):small?.76:1
    const font=stamp?'600 Jet':gold?'900 Gotham':'700 Gotham'
    em=Math.min(em,limit/(k*measure(c,text,font)))
    const color=stamp&&title.quiet?'#f9debd':stamp||gold?amber:cream
    if(i)y+=(p?.296:i===1?.272:.098)+k*.995
    return {text,k,font,color,y}
  })
  // Reserve the floor of the window for the subject, especially on small tablets.
  const chart=title.id==='sol'?3.56:title.id==='worlds'?1.55:0
  em=Math.min(em,maxHeight/(y+.03+chart))
  const last=top+y*em
  return {rows,em,x,top,bottom:last+(.19+chart)*em,last,limit}
}

// The clock belongs to the comparison, clear of the whale and the river.
// Its hand passes the minute mark on the chime and keeps going.
function elapsed(c:C,x:number,y:number,em:number,t:number){
  const seconds=60+t-8.75,whole=Math.floor(seconds)
  const text=Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')
  const tone=seconds>=60?amber:cream
  c.save()
  c.translate(x+.51*em,y+1.07*em)
  c.scale(em,em)
  c.lineCap='round'
  oval(c,0,0,.444,.444,'transparent',0,.054,tone)
  edge(c,[-.073,-.573],[.073,-.573],.061,tone)
  edge(c,[0,-.544],[0,-.442],.055,tone)
  const angle=TAU*seconds/60
  edge(c,[0,0],[.315*Math.sin(angle),-.315*Math.cos(angle)],.055,tone)
  oval(c,0,0,.058,.058,tone)
  alpha(c,pulse(t,8.75,.32),()=>{
    const r=.476+.22*ease(8.75,9.24,t)
    oval(c,0,0,r,r,'transparent',0,.032,amber)
  })
  c.restore()
  label(c,text,x+1.25*em,y+1.422*em,em*.981,tone,'600 Jet')
}

function scores(c:C,x:number,top:number,w:number,em:number,t:number){
  const score=x+w*.604,price=x+w
  for(const [name,u] of [['Model',x],['Score',score],['Avg. cost/task',price]] as const){
    label(c,name,u,top+.889*em,em*.52,cream,'600 Jet',u===x?'left':'right')
  }
  edge(c,[x,top+1.13*em],[price,top+1.13*em],em*.029,'#e8f6f860')
  for(const [i,trial] of trials.entries()){
    const y=top+(2.014+1.106*i)*em
    const color=i?amber:mint
    alpha(c,ease(trial.begin-.25,trial.begin+.17,t),()=>{
      label(c,trial.name,x,y,.752*em,cream,'700 Gotham')
      alpha(c,ease(trial.stop-.53,trial.stop,t),()=>{
        label(c,(trial.score*100).toFixed(1)+'%',score,y,.865*em,color,'900 Gotham','right')
        label(c,'$'+trial.cost.toFixed(2),price,y,.865*em,color,'900 Gotham','right')
      })
    })
  }
}
export function headline(c:C,w:number,h:number,t:number,low:boolean,joining=false){
  const i=current(t),from=cuts[i],next=cuts[i+1]??end
  const title=titlesByStart.get(from)
  if(!title)return
  const {rows,em,x,top,bottom,last,limit}=layout(c,w,h,title)
  const {incoming,outgoing}=headlines(t,from,cuts[i+1],beat,joining?.404:0)
  const a=low?1:incoming
  c.save()
  // Ease the matte too, including across the two edges of the feature.
  const matte=low?1:ease(at.navier-.53,at.navier-.02,t)*(1-ease(at.audio+.025,at.audio+.364,t))
  const under=low?0:ease(at.windmill-.58,at.windmill+.41,t)*(1-ease(at.fermat-.51,at.fermat+.4,t))
  const opacity=low?(from===at.windmill?0:1):(1-matte)*(1-under)
  if(opacity>0){
    c.save()
    c.globalAlpha*=opacity
    if(t<at.windmill+1){
      shade(c,w,h,93,low)
    }else if(portrait(w,h)){
      const stop=shadeDepth(h,t,from,next,bottom,direction=>{
        const other=titlesByStart.get(cuts[i+direction])
        return other?layout(c,w,h,other).bottom:bottom
      },low)
      const g=c.createLinearGradient(0,0,0,stop)
      for(const [s,k] of [[0,'fc'],[.32,'f9'],[.61,'e6'],[.79,'bd'],[.888,'61'],[1,'00']] as const)g.addColorStop(s,sky+k)
      c.fillStyle=g;c.fillRect(0,0,w,stop)
    }else{
      c.scale(w,h)
      const g=c.createLinearGradient(.045,.5,.602,.51)
      for(const [s,k] of [[0,'fc'],[.27,'f8'],[.46,'e6'],[.617,'c2'],[.78,'67'],[1,'00']] as const)g.addColorStop(s,sky+k)
      c.fillStyle=g;c.fillRect(0,0,1,1)
    }
    c.restore()
  }
  // Hold the scrim once. Only the words fade, so the city cannot
  // pulse darker or lose its sky at t=0, even on a frame-perfect seek.
  if(outgoing>0){
    c.save()
    c.globalAlpha*=outgoing
    augustCaption(c,w,h,93,false,false)
    c.restore()
  }
  if(a>0){
    c.globalAlpha*=a
    for(const row of rows)label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font)
    if(title.id==='worlds')elapsed(c,x,last,em,low?11.29:t)
    if(title.id==='sol')scores(c,x,last,limit,em,low?at.argon:t)
  }
  c.restore()
}
