import {type C,ease,tint,type,windowed} from '../overture/paint.ts'
import {descriptions as earlier} from '../june/captions.ts'
import {exposure,july,leaving} from './timing.ts'
import {news,narration,parameters} from './copy.ts'
import {amber,sky} from './frame.ts'
import {parameterLights} from './signals.ts'
export const descriptions:[number,string][]=[...earlier,...narration]

// One equal-size unit for each model before the first glass chime.
// Reserve the space before the chart starts so the origin never moves.
function compare(c:C,t:number,low:boolean,top:number,size:number,w:number,h:number){
  const {ratio,gpt3Billions}=parameters
  const cream='#fff7e3'
  const appear=low?1:ease(july.weights+.47,july.weights+.89,t)
  if(!appear)return
  const aspect=w/h,beside=aspect>=.52&&aspect<1.12,stack=beside&&aspect<.8
  const step=size*(aspect<.8?.607:.695)
  const column=5.22*size
  const blockY=2.42*size
  c.save()
  c.globalAlpha*=appear
  if(stack)c.translate(Math.min(.884*w-4.98*size,11.49*size),0)
  else if(beside)c.translate(w*.45,0)
  else c.translate(0,top)
  // Keep the rays visible as they reach the globe. The vignette follows
  // the two labels when the diagram moves alongside the title.
  c.save()
  c.translate((stack?2.3:4.94)*size,(stack?4.08:2.58)*size)
  c.scale((stack?4.96:8.36)*size,(stack?7.18:4.56)*size)
  const shade=c.createRadialGradient(0,0,.47,0,0,1)
  shade.addColorStop(0,sky+'de')
  shade.addColorStop(.45,sky+'a2')
  shade.addColorStop(1,sky+'00')
  c.fillStyle=shade;c.fillRect(-1,-1,2,2)
  c.restore()

  function block(x:number,y:number,color:string,flash=0){
    const side=.88*step
    c.fillStyle=color;c.fillRect(x,y,side,side)
    c.fillStyle='#ffffff8e';c.fillRect(x,y,side,.115*step)
    c.fillStyle='#49211033';c.fillRect(x,y+side-.115*step,side,.115*step)
    if(flash>0){
      c.fillStyle='rgba(255,255,240,'+flash+')'
      c.fillRect(x,y,side,side)
    }
  }
  function model(name:string,value:string,ink:string){
    type(c,name,0,1.23*size,.77*size,cream,'700 Gotham')
    type(c,value,0,2.105*size,.76*size,ink,'900 Gotham','left',4.92*size)
    block(0,blockY,ink)
  }
  model('GPT-3',gpt3Billions+' billion',cream)
  if(stack)c.translate(0,3.39*size)
  else c.translate(column,0)
  model('Kimi K3',ratio+'× as many',amber)
  for(const {col,row,hit} of parameterLights){
    if(!low&&t<hit-.052)break
    c.save()
    if(!low)c.globalAlpha*=ease(hit-.052,hit+.074,t)
    block(col*step,blockY+row*step,amber,low?0:.83*(1-ease(hit,hit+.22,t)))
    c.restore()
  }
  c.restore()
}

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  const i=news.findLastIndex(s=>s.at<=t)
  const {at,lines,day,quiet}=news[i]
  const next=news[i+1]?.at??july.end
  const {from,full,until,hidden}=exposure(at,next)
  const opacity=low?1:ease(from,full,t)*(1-ease(until,hidden,t))
  const small=w/h<1.12,area=w*(small?.884:.36)
  const size=small?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
  const x=.058*w,y=h*(small?.057:.1)
  c.save()
  if(!low)c.globalAlpha*=ease(.15,.78,t)
  // The bright letter fills the frame on the way to its last signature.
  // Double the backing so the names on it don't show between the lines.
  const letter=low?0:windowed(t,61.5,62.25,63.6,64.2)
  // Keep the backing continuous through headline changes.
  if(small){
    // Hold the dark sky behind the last line as the bright city rises
    // into frame. Keep the same profile across all eleven headlines.
    const end=y+size*(10.54+1.1*letter)
    c.fillStyle=tint(c,0,y,0,end,sky,sky+'ff',sky+'f9',sky+'ed',sky+'cd',sky+'6a',sky+'00')
    c.fillRect(0,0,w,end)
    if(letter){c.save();c.globalAlpha*=letter;c.fillRect(0,0,w,end);c.restore()}
  }else{
    // Keep the shading off the log and the leftmost glass panel.
    const screen=low?Number(at===july.trace||at===july.local):windowed(t,34.18,36.45,50.72,51.34)
    const hall=low?Number(at===july.weights):windowed(t,49.75,51,...leaving)
    c.save();c.scale((.657-Math.max(.096*screen,.13*hall))*w,Math.max(.98*h,size*18.7))
    const g=c.createRadialGradient(.155,.24,.146,.131,.248,.723)
    for(const [s,a] of [[0,'ff'],[.27,'fa'],[.55,'d4'],[.79,'64'],[1,'00']] as const)g.addColorStop(s,sky+a)
    c.fillStyle=g;c.fillRect(0,0,1,1.35)
    if(letter){c.globalAlpha*=letter;c.fillRect(0,0,1,1.35)}
    c.restore()
  }
  c.translate(x,y)
  c.globalAlpha*=opacity
  let dy=size*.29
  const rows=lines.map(line=>{
    const accent=typeof line!=='string',em=size*(accent?line[1]:1)
    dy+=1.125*em
    return {text:accent?line[0]:line,em,accent,baseline:dy}
  })
  // Lay down the comparison's soft backing before any headline type.
  if(at===july.weights)compare(c,t,low,dy,size,w,h)
  const headingWidth=at===july.local&&!small?.296*w:area
  type(c,day,0,0,size*(small?.665:.615),quiet?'#ecd9c4':amber,'600 Jet','left',headingWidth)
  for(const {text,em,accent,baseline} of rows){
    type(c,text,0,baseline,em,accent?amber:'#fff7e3',accent?'900 Gotham':'700 Gotham','left',area)
  }
  c.restore()
}
