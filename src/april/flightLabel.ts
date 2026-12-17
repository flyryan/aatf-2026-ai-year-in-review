import {type C,ease,type} from '../overture/paint.ts'
import {limits} from './copy.ts'
import {arrivals,first,interval} from './formation.ts'

const {january,april,name,amount,action,unit,comparison}=limits
const gold='#ffd17a',ivory='#fff7e3'
const [oldDate,year]=january.date.split(', '),[newDate]=april.date.split(', ')
const end=first+2*interval

// The drum and the planes share a clock. Hold the two published values
// on the reduced-motion track, including when scrubbing backwards.
export function labelPose(t:number,low:boolean){
  const after=Number(t>=first)
  return {
    date:low?after:ease(first-.44,first-.055,t),
    model:low?after:ease(first-.37,first,t),
    count:low?(after?april.count:january.count):january.count+arrivals(t),
    finish:low?after:ease(end,end+.24,t),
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

function numberLine(c:C,size:number,count:number){
  c.save()
  c.font='900 '+size+'px Gotham, sans-serif'
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=gold
  const x=c.measureText(amount).width
  const w=Math.max(...Array.from('0123456789',n=>c.measureText(n).width))
  c.fillText(amount,0,0)
  c.textAlign='center'
  const whole=Math.floor(count+1e-8)
  // Roll the ones on every arrival. Carry into the tens and hundreds
  // only on the same turn as the corresponding nine rolls over to zero.
  for(const [column,place] of [100,10,1].entries()){
    const digit=Math.floor(whole/place)%10
    const carry=whole%place===place-1
    const phase=carry?ease(.14,.99,count-whole):0
    c.save()
    c.translate(x+w*(column+.5),0)
    if(!phase)c.fillText(String(digit),0,0)
    else{
      c.beginPath();c.rect(-w*.5,-size*.753,w,size*.81);c.clip()
      for(const advance of [0,1]){
        const angle=(advance-phase)*Math.PI/2
        const face=Math.cos(angle)
        if(face<.045)continue
        c.save()
        c.translate(0,size*(.433*Math.sin(angle)-.35))
        c.scale(1,.18+.82*face)
        c.globalAlpha*=ease(.045,.61,face)
        c.fillText(String((digit+advance)%10),0,size*.35)
        c.restore()
      }
    }
    c.restore()
  }
  c.restore()
}

export function flightLabel(c:C,size:number,limit:number,small:boolean,t:number,low:boolean){
  const {date,model,count,finish}=labelPose(t,low)
  c.save()
  dateLine(c,size*(small?.665:.615),date)
  c.translate(0,size*1.415)
  modelLine(c,size,model)
  const large=size*1.62
  c.translate(0,large*1.125)
  numberLine(c,large,count)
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
