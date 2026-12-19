import {type C,ease,type as label} from '../overture/paint.ts'
import {amber,cream,portrait,sky} from '../august/stage.ts'
import {at,cuts,current,end} from './timing.ts'
import {caption as augustCaption,shade} from '../august/captions.ts'
import {titles,type Title} from './copy.ts'

const titlesByStart=new Map(titles.map(s=>[at[s.id],s]))
const metric=new Map<string,number>()
function measure(c:C,text:string,font:string){
  const key=font+text
  let size=metric.get(key)
  if(!size){
    c.font=font.replace(' ',' 100px ')+',sans-serif'
    size=c.measureText(text).width/100
    if(document.fonts.status==='loaded')metric.set(key,size)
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
    const text=s.replace(/^[+*]/,'')
    const k=stamp?(tall?.68:.607):gold?(small?1.016:1.122):small?.76:1
    const font=stamp?'600 Jet':gold?'900 Gotham':'700 Gotham'
    em=Math.min(em,limit/(k*measure(c,text,font)))
    const color=stamp&&title.quiet?'#f9debd':stamp||gold?amber:cream
    if(i)y+=(p?.296:i===1?.272:.098)+k*.995
    return {text,k,font,color,y}
  })
  // Reserve the floor of the window for the subject, especially on small tablets.
  em=Math.min(em,maxHeight/(y+.03))
  return {rows,em,x,top,bottom:top+y*em+.19*em}
}
export function headline(c:C,w:number,h:number,t:number,low:boolean,joining=false){
  const i=current(t),from=cuts[i],next=cuts[i+1]??end
  const title=titlesByStart.get(from)
  if(!title)return
  const {rows,em,x,top,bottom}=layout(c,w,h,title)
  const a=low?1:ease(from+(joining?.38:.025),from+(joining?.81:.36),t)*(next===end?1:1-ease(next-.46,next-.052,t))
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
      const stop=Math.max(.347*h,Math.min(h*.51,bottom+h*.109))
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
  // Hold the scrim once. Only the words crossfade, so the city cannot
  // pulse darker or lose its sky at t=0, even on a frame-perfect seek.
  if(joining&&t<.404){
    c.save()
    c.globalAlpha*=1-ease(0,.404,t)
    augustCaption(c,w,h,93,false,false)
    c.restore()
  }
  if(a>0){
    c.globalAlpha*=a
    for(const row of rows)label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font)
  }
  c.restore()
}
