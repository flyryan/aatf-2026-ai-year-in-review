import {type C,ease,type as label,tint} from '../overture/paint.ts'
import {amber,cream,portrait,sky,alpha} from '../august/stage.ts'
import {titles as september} from '../september/copy.ts'
import {beat,headlines,shadeDepth} from '../september/headline.ts'
import {track,captionAt,type Card} from './cards.ts'
import {end,stageTime,ids} from './timing.ts'
import {fullStage} from './cupola.ts'
import {replies,verse} from './sky/aurora.ts'
import {ours} from '../overture/stream.ts'

const widths=new Map<string,number>()
function measure(c:C,s:string,font:string){
  const id=font+s
  let n=widths.get(id)
  if(!n){
    c.font=font.replace(' ',' 100px ')+',Jet,sans-serif'
    n=c.measureText(s).width/100
    if(ours(c.font))widths.set(id,n)
  }
  return n
}

// Preserve deliberate breaks in names, units, and the quotation. A * marks
// an emphasized result, + starts a smaller line, and the byline follows it.
export function layout(c:C,w:number,h:number,card:Card,narrow=portrait(w,h)){
  const limit=w*(narrow?.885:.371)
  const storyWidth=narrow?.055:.0297
  let small=false,y=0,em=Math.min(w*storyWidth,h*(narrow?.048:.054))
  const top=h*(narrow?.057:.1)
  const lines=[card.stamp,...card.lines]
  if(card.creditLine)lines.push('~'+card.creditLine)
  const after=lines.length
  if(card.detail)lines.push(...card.detail.map((s,i)=>i?s:'+'+s))
  const rows=lines.map((s,i)=>{
    const gold=s.startsWith('*'),p=s.startsWith('+'),byline=s.startsWith('~')
    if(p)small=true
    // Gotham has no non-breaking hyphen, and a canvas never breaks a line.
    const text=s.replace(/^[*+~]/,'').replaceAll('‑','-')
    const font=!i?'600 Jet':gold?'900 Gotham':'700 Gotham'
    const k=!i?(narrow?.68:.607):byline?(narrow?.745:.627):gold?1.122:small?.76:1
    em=Math.min(em,limit/(k*measure(c,text,font)))
    const color=!i&&card.quiet?'#f9debd':!i||gold||byline?amber:cream
    if(i)y+=(p||byline?.296:i===1?.272:.098)+k*.995
    return {text,k,font,color,y,late:i>=after}
  })
  em=Math.min(em,h*(narrow?.319:.71)/(y+.03))
  return {rows,detailAt:card.detailAt,x:.058*w,top,em,bottom:top+(y+.19)*em,limit}
}

// The centre line is 722 leaves of paper. Give the crest the whole
// screen first and wait until the number resolves to finish the sentence.
function release(c:C,w:number,h:number,t:number,low:boolean){
  const em=Math.min(w*.057,h*.051),n=portrait(w,h)
  const center=w*.5
  const top=n?Math.min(.299*h,.45*h-.224*w):.128*h
  const under=n?Math.max(.711*h,.567*h+.221*w):.858*h
  const show=low?1:1-ease(43.54,44.065,t)
  const title=(words:string,y:number,color:string,font:string,size=em)=>{
    label(c,words,center,y,size,color,font,'center',w*.9)
  }
  const date=(low?1:ease(37.85,38.45,t))*show
  const pre=(low?1:ease(38,38.7,t))*show
  const post=(low?1:ease(39.03,39.63,t))*show
  alpha(c,date,()=>{
    c.fillStyle=tint(c,0,0,0,top+2*em,'#05101ef9','#080e1da6','#06162400')
    c.fillRect(0,0,w,top+2*em)
    title('October 6, 2026',top-.91*em,amber,'600 Jet',em*.624)
  })
  alpha(c,pre,()=>title('OpenAI released',top+.35*em,cream,'700 Gotham'))
  alpha(c,post,()=>{
    c.fillStyle=tint(c,0,under-1.4*em,0,h,'#07172500','#03101dda','#020a14dd')
    c.fillRect(0,under-1.4*em,w,h)
    if(n){
      title('math papers by',under,cream,'700 Gotham')
      title('one AI model.',under+1.26*em,amber,'900 Gotham')
    }else title('math papers by one AI model.',under,cream,'700 Gotham')
  })
}

// The portrait shade follows the text block, but it must never snap
// between two different heights while the camera moves through a scene.
export function headline(c:C,w:number,h:number,t:number,low=false,joining=false){
  const cue=captionAt(t),{at:from,shot:i,card:copy}=track[cue],next=track[cue+1]?.at
  c.save()
  if(ids[i]==='deluge'){
    release(c,w,h,t,low)
    c.restore()
    return
  }
  const card=layout(c,w,h,copy)
  const poem=copy.poem,stage=stageTime(i,t)
  // The first three bars of October keep September's tempo.
  const previous=joining&&i===0?layout(c,w,h,september.at(-1)!):null
  const {incoming,outgoing}=headlines(t,from,next,i===0?beat:60/150,previous?.34:0)
  c.save()
  c.globalAlpha*=1-fullStage(t)
  if(portrait(w,h)){
    const b=shadeDepth(h,t,from,next??end,card.bottom,direction=>{
      const other=track[cue+direction]?.card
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
  c.restore()
  function text({rows,x,top,em,detailAt}:typeof card,opacity:number){
    alpha(c,opacity,()=>{
      for(const row of rows){
        const a=low||!row.late||detailAt===undefined?1:ease(detailAt,detailAt+.69,t)
        alpha(c,a,()=>label(c,row.text,x,top+row.y*em,em*row.k,row.color,row.font))
      }
    })
  }
  if(previous)text(previous,outgoing)
  text(card,low?1:incoming*(1-fullStage(t)))
  if(poem)verse(c,w,h,low?replies[2]+3:stage,poem,card.bottom)
  c.restore()
}
