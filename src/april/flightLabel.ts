import {type C,ease,type} from '../overture/paint.ts'
import {limits} from './copy.ts'
import {arrivals,first,interval} from './formation.ts'

const {january,april,name,amount,action,unit,comparison}=limits
const gold='#ffd17a',ivory='#fff7e3'
const [oldDate,year]=january.date.split(', '),[newDate]=april.date.split(', ')
const end=first+2*interval

// Only the hundreds place turns. An individual plane crosses every 13 ms,
// too fast to give the ones and tens places legible, distinct positions.
export function labelPose(t:number,low:boolean){
  const after=Number(t>=first)
  return {
    date:low?after:ease(first-.44,first-.055,t),
    model:low?after:ease(first-.37,first,t),
    hundreds:(low?(after?april.count:january.count):january.count+arrivals(t))/100,
    finish:low?after:ease(end,end+.34,t),
  }
}

function rise(c:C,size:number,progress:number,radius:number,draw:(next:boolean)=>void){
  if(progress===0||progress===1){draw(progress===1);return}
  for(const next of [false,true]){
    const d=Number(next)-progress
    if(Math.abs(d)>=.86)continue
    const angle=d*Math.PI*.5
    const height=.43+.57*Math.cos(angle)
    c.save()
    c.translate(0,size*(radius*Math.sin(angle)-.35*(1-height)))
    c.scale(1,height)
    c.globalAlpha*=1-ease(.08,.86,Math.abs(d))
    draw(next)
    c.restore()
  }
}

function dateLine(c:C,size:number,progress:number){
  c.save()
  c.font='600 '+size+'px Jet, monospace'
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=gold
  const advance=c.measureText('0').width
  // Share the change in width across both month names, leaving the comma
  // and year on their original baseline and the left edge flush.
  const width=(oldDate.length+newDate.length)*.5*advance
  rise(c,size,progress,.62,next=>{
    const stamp=next?newDate:oldDate
    const step=(width-advance)/(stamp.length-1)
    for(let i=0;i<stamp.length;i++)c.fillText(stamp[i],step*i,0)
  })
  c.fillText(', '+year,width,0)
  c.restore()
}

function modelLine(c:C,size:number,progress:number){
  c.save()
  c.font='700 '+size+'px Gotham, sans-serif'
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=ivory
  const prefix=name+'.'
  const x=c.measureText(prefix).width
  const old=january.version.slice(1),current=april.version.slice(1)
  const w=Math.max(c.measureText(old).width,c.measureText(current).width)
  c.fillText(prefix,0,0)
  c.fillText(action,x+w,0)
  c.textAlign='center'
  rise(c,size,progress,.536,next=>c.fillText(next?current:old,x+w*.5,0))
  c.restore()
}

function numberLine(c:C,size:number,hundreds:number){
  c.save()
  c.font='900 '+size+'px Gotham, sans-serif'
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=gold
  const x=c.measureText(amount).width
  const w=Math.max(...['1','2','3'].map(n=>c.measureText(n).width))
  c.fillText(amount,0,0)
  c.fillText('00',x+w,0)
  c.textAlign='center'
  // Orthographic view of a rotating type drum. Compress the outgoing
  // numeral into the top edge while its successor rises beneath it.
  for(let i=january.count/100;i<=april.count/100;i++){
    const d=i-hundreds
    if(Math.abs(d)>=1)continue
    const angle=d*Math.PI*.5,face=Math.cos(angle)
    // Subtracting the shot offset at a cue can leave a tiny remainder.
    // Avoid caching a flattened glyph in WebKit before its first turn.
    if(face<=.07)continue
    c.save()
    c.translate(x+w*.5,size*(.412*Math.sin(angle)-.35))
    c.scale(1,face*(.8+.2*face))
    c.globalAlpha*=face*ease(.07,.49,face)
    c.fillText(String(i),0,.35*size)
    c.restore()
  }
  c.restore()
}

export function flightLabel(c:C,size:number,limit:number,small:boolean,t:number,low:boolean){
  const {date,model,hundreds,finish}=labelPose(t,low)
  c.save()
  dateLine(c,size*(small?.665:.615),date)
  c.translate(0,size*1.415)
  modelLine(c,size,model)
  const large=size*1.62
  c.translate(0,large*1.125)
  numberLine(c,large,hundreds)
  c.translate(0,size*1.125)
  type(c,unit,0,0,size,ivory,'700 Gotham')
  c.font='700 '+size+'px Gotham, sans-serif'
  const stop=c.measureText(unit).width
  const alpha=c.globalAlpha
  if(finish<1){
    c.globalAlpha=alpha*(1-finish)
    type(c,'.',stop,0,size,ivory,'700 Gotham')
  }
  if(finish>0){
    c.globalAlpha=alpha*finish
    type(c,',',stop,0,size,ivory,'700 Gotham')
    type(c,comparison,0,1.125*size,size,ivory,'700 Gotham','left',limit)
  }
  c.restore()
}
