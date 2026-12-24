import {type C,ease,paint,spot,tint,type} from './paint.ts'
import {rand} from '../stage/math.ts'

// The same five tabs recur in the headline, the notebook and the glass.
// The chimes in tools/overture-score.py follow this order.
export const startTimes=[7.25,8.17,8.94,9.6,10.2]
export function terminals(c:C,x:number,y:number,width:number,t:number,reduced:boolean,print=false){
  c.save();c.translate(x,y);c.scale(width/340,width/340)
  startTimes.forEach((start,i)=>{
    const active=reduced?Number(t>=start):ease(start-.095,start+.084,t)
    const chime=reduced?0:active*(1-ease(start+.13,start+.63,t))
    c.save()
    c.translate(i*69,0)
    if(active&&!print){
      c.save();c.globalAlpha*=.29*active+.63*chime
      spot(c,30,24,76,64,'#ffad37a9','#bb4a0000');c.restore()
    }
    const body=paint(c,'M0 0 H60 V48 H0 Z','#122938',1.2,'#90afbd')
    if(active){
      c.save();c.globalAlpha*=active
      paint(c,body,tint(c,0,0,0,48,'#ffe7a3','#f7ad49'),print?1.9:1.2,print?'#9c5a26':'#ffe195')
      c.restore()
    }
    const tc=active>.5?(print?'#834119':'#60340f'):'#94b2bc'
    type(c,String(i+1),50,22,19,tc,'600 Jet','right')
    paint(c,'M8 10 l6 5 -6 5 M18 20 h7',null,2.15,tc)
    if(active){
      const tick=reduced?0:Math.floor((t-start)*(3.7+i*.57))
      c.fillStyle=tc;c.globalAlpha*=(print?1:.8)*active
      c.fillRect(8,30,23+rand(43*i+tick)*20,2)
      c.fillRect(8,37,12+rand(71*i+tick)*20,2)
    }
    c.restore()
  })
  c.restore()
}

// Where a terminal is when the row runs from `x` to `tab`: its middle, and for
// the last one the edge that the finger touches.
export function terminalAt(i:number,x:number,tab:[number,number]):[number,number]{
  const k=(tab[0]-x)/340
  return [x+(i<4?30+69*i:337.5)*k,tab[1]]
}
