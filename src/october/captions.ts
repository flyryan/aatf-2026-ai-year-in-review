import {type C,ease,type as label} from '../overture/paint.ts'
import {amber,cream,portrait,sky,alpha} from '../august/stage.ts'
import {titles as september} from '../september/copy.ts'
import {beat,headlines,shadeDepth} from '../september/headline.ts'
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
  const storyWidth=narrow?(card.sourceLine?.066:.055):.0297
  let small=false,y=0,em=Math.min(w*storyWidth,h*(narrow?.048:.054))
  const top=h*(narrow?.057:.1)
  const lines=[card.stamp,...card.lines]
  if(card.creditLine)lines.push('~'+card.creditLine)
  const credit=lines.length
  if(card.sourceLine)lines.push(card.sourceLine)
  const after=lines.length
  if(card.detail)lines.push(...card.detail.map((s,i)=>i?s:'+'+s))
  const rows=lines.map((s,i)=>{
    const gold=s.startsWith('*'),p=s.startsWith('+'),byline=s.startsWith('~')
    if(p)small=true
    const text=s.replace(/^[*+~]/,'')
    const source=i===credit&&!!card.sourceLine
    const speaker=byline&&!!card.sourceLine
    const font=!i||source?'600 Jet':gold?'900 Gotham':'700 Gotham'
    const k=!i?(narrow?.68:.607):source?.565:speaker?.738:byline?(narrow?.745:.627):gold?1.122:small?.76:1
    em=Math.min(em,limit/(k*measure(c,text,font)))
    const color=source?'#eadfcf':!i&&card.quiet?'#f9debd':!i||gold||byline?amber:cream
    if(i)y+=(speaker?.445:p||byline?.296:i===1?.272:source?.232:.098)+k*.995
    return {text,k,font,color,y,late:i>=after}
  })
  em=Math.min(em,h*(narrow?.319:.71)/(y+.03))
  return {rows,detailAt:card.detailAt,x:.058*w,top,em,bottom:top+(y+.19)*em,limit}
}

// The portrait shade follows the text block, but it must never snap
// between two different heights while the camera moves through a scene.
export function headline(c:C,w:number,h:number,t:number,low=false,joining=false){
  const i=current(t),from=cuts[i],next=cuts[i+1]??end
  c.save()
  const card=layout(c,w,h,titles[i])
  // The first three bars of October keep September's tempo.
  const previous=joining&&i===0?layout(c,w,h,september.at(-1)!):null
  const {incoming,outgoing}=headlines(t,from,cuts[i+1],i===0?beat:60/150,previous?.34:0)
  if(portrait(w,h)){
    const b=shadeDepth(h,t,from,next,card.bottom,direction=>{
      const other=titles[i+direction]
      return other?layout(c,w,h,other).bottom:(previous??card).bottom
    },low)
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
  function text({rows,x,top,em,detailAt}:typeof card,opacity:number){
    alpha(c,opacity,()=>{
      for(const row of rows){
        const a=low||!row.late||detailAt===undefined?1:ease(detailAt,detailAt+.69,t)
        alpha(c,a,()=>label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font))
      }
    })
  }
  if(previous)text(previous,outgoing)
  text(card,low?1:incoming)
  c.restore()
}
