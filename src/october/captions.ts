import {type C,ease,type as label,mix} from '../overture/paint.ts'
import {amber,cream,portrait,sky,alpha} from '../august/stage.ts'
import {titles as september} from '../september/copy.ts'
import {titles,type Card} from './copy.ts'
import {cuts,current,end} from './timing.ts'

const widths=new Map<string,number>()
function measure(c:C,s:string,font:string){
  const id=font+s
  let n=widths.get(id)
  if(!n){
    c.font=font.replace(' ',' 100px ')+',sans-serif'
    n=c.measureText(s).width/100
    if(document.fonts.status==='loaded')widths.set(id,n)
  }
  return n
}

// Preserve deliberate breaks in names, units, and the quotation. A * marks
// an emphasized result, + starts a smaller line, and the byline follows it.
export function layout(c:C,w:number,h:number,card:Card){
  const narrow=portrait(w,h),limit=w*(narrow?.885:.371)
  let small=false,y=0,em=Math.min(w*(narrow?.055:.0297),h*(narrow?.048:.054))
  const top=h*(narrow?.057:.1)
  const lines=[card.stamp,...card.lines]
  if(card.creditLine)lines.push('~'+card.creditLine)
  const after=lines.length
  if(card.detail)lines.push(...card.detail.map((s,i)=>i?s:'+'+s))
  const rows=lines.map((s,i)=>{
    const gold=s.startsWith('*'),p=s.startsWith('+'),byline=s.startsWith('~')
    if(p)small=true
    const text=s.replace(/^[*+~]/,'')
    const font=!i?'600 Jet':gold?'900 Gotham':'700 Gotham'
    const k=!i?(narrow?.68:.607):byline?.537:gold?1.122:small?.76:1
    em=Math.min(em,limit/(k*measure(c,text,font)))
    const color=!i&&card.quiet?'#f9debd':!i||gold||byline?amber:cream
    if(i)y+=(p||byline?.296:i===1?.272:.098)+k*.995
    return {text,k,font,color,y,late:i>=after}
  })
  em=Math.min(em,h*(narrow?.319:.71)/(y+.03))
  return {rows,x:.058*w,top,em,bottom:top+(y+.19)*em,limit}
}

// The portrait shade follows the text block, but it must never snap
// between two different heights while the camera moves through a scene.
export function headline(c:C,w:number,h:number,t:number,low=false,joining=false){
  const i=current(t),from=cuts[i],next=cuts[i+1]??end
  const old=september.at(-1)!
  c.save()
  const card=layout(c,w,h,titles[i])
  const previous=joining&&t<.84?layout(c,w,h,old):null
  if(portrait(w,h)){
    const depth=(b:number)=>Math.max(.347*h,Math.min(h*.51,b+h*.109))
    let b=depth(card.bottom)
    if(!low&&t<from+.7&&(i||previous)){
      const last=previous??layout(c,w,h,titles[i-1])
      b=mix(depth(last.bottom),b,ease(-.7,.7,t-from))
    }else if(!low&&t>next-.7&&next<end){
      b=mix(b,depth(layout(c,w,h,titles[i+1]).bottom),ease(-.7,.7,t-next))
    }
    const g=c.createLinearGradient(0,0,0,b)
    for(const [s,k] of [[0,'fc'],[.32,'f9'],[.61,'e6'],[.79,'bd'],[.888,'61'],[1,'00']] as const)g.addColorStop(s,sky+k)
    c.fillStyle=g;c.fillRect(0,0,w,b)
  }else{
    c.save();c.scale(w,h)
    const g=c.createLinearGradient(.045,.5,.602,.51)
    for(const [s,k] of [[0,'fc'],[.27,'f8'],[.46,'e6'],[.617,'c2'],[.78,'67'],[1,'00']] as const)g.addColorStop(s,sky+k)
    c.fillStyle=g;c.fillRect(0,0,1,1)
    c.restore()
  }
  function text({rows,x,top,em}:typeof card,opacity:number){
    alpha(c,opacity,()=>{
      for(const row of rows){
        const a=low||!row.late?1:ease(197.95,198.64,t)
        alpha(c,a,()=>label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font))
      }
    })
  }
  if(previous)text(previous,1-ease(0,.34,t))
  const a=low?1:ease(from+(previous?.26:.016),from+(previous?.58:.326),t)*(next===end?1:1-ease(next-.406,next-.048,t))
  text(card,a)
  c.restore()
}
