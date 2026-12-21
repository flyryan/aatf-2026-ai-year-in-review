import {type C,type Point,mix,pulse,TAU,ease} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {halo,sparkle} from './light.ts'

// Follow a circuit painted in the character art at a constant speed.
// Third coordinates are brass eyelets, lit as the pulse reaches them.
type Bend=[x:number,y:number,r?:number]
export function strand(delay:number,path:Bend[]){
  const knots=[0]
  for(let j=1;j<path.length;j++){
    knots.push(knots[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
  }
  const length=knots[knots.length-1]
  return {delay,knots,path,length}
}

export function shine(c:C,t:number,wire:ReturnType<typeof strand>,reach:number,back=false){
  const {knots,length,path}=wire
  if(reach<0)return
  const lead=sat(reach/length)*length
  const on=back?.72:1
  const points:Point[]=[]
  for(let j=0;j<path.length;j++){
    const i=back?path.length-1-j:j
    const [x,y,r]=path[i]
    const d=back?length-knots[i]:knots[i]
    if(d>lead){
      const k=back?i+1:i-1
      const [u,v]=path[k]
      const step=Math.abs(knots[i]-knots[k])
      const s=sat(1-(d-lead)/step)
      points.push([mix(u,x,s),mix(v,y,s)])
      break
    }
    points.push([x,y])
    if(!r)continue
    const flash=pulse(reach,d,37.1)
    halo(c,x,y,r*(3+5*flash),r*(3+5*flash))
    c.beginPath();c.arc(x,y,r,0,TAU)
    c.lineWidth=.924;c.strokeStyle='#ffe697';c.stroke()
    sparkle(c,x,y,r*(.71+flash*1.93),t*.571)
  }
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  for(const [width,shade] of [[6.5,'#ffb12c21'],[2.81,'#ffbb424a'],[1.18,'#ffe381da']] as const){
    c.lineWidth=width;c.strokeStyle=shade;c.stroke()
  }
  const head=on*(1-ease(length,length+59,reach))
  if(head>.01&&points.length){
    const [x,y]=points[points.length-1]
    halo(c,x,y,18.6*head,18.6*head)
    sparkle(c,x,y,3.97*head,t)
  }
}
