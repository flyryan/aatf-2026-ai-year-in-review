import {type C,type Point,ease,mix,TAU,pulse,windowed} from '../overture/paint.ts'
import {hand,sparkOnArm,pivot,lift,shoulder} from './salute.ts'
import {sat} from '../stage/math.ts'
import {halo,sparkle,dissolve,line} from './light.ts'

export const wake=139.091,send=139.989,cast=140.31,landing=141.38,reply=142.66

// These are the circuit traces in the ink, in the same 840 by 630
// coordinates as the figurehead. Third coordinates are brass eyelets.
// Follow the actual bends at a fixed rate, even on the short branches.
type Bend=[x:number,y:number,r?:number]
function strand(delay:number,path:Bend[]){
  const knots=[0]
  for(let j=1;j<path.length;j++){
    knots.push(knots[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
  }
  const length=knots[knots.length-1]
  return {delay,knots,path,length}
}
export const speed=405
export const veins=[
  strand(0,[[421.5,377.2,3.2],[422.1,370.4],[426.6,349.2],[449.1,338.8],[453.3,320.5,2.4]]),
  strand(0.027,[[412.6,363.8,3],[419.8,339.4],[432.5,332.2],[437.6,310.3],[429.3,299.3],[430,276.8],[423.8,266.2]]),
  strand(0.053,[[404.1,355.5],[410.7,333.9],[422.3,325.8],[426.6,306.3],[420.2,294.6]]),
  strand(0.214,[[444.6,306.3],[438.2,297.4],[438.9,267.5,2.8],[429.5,254.1],[431.2,235]]),
  strand(0.094,[[390.3,350.4],[393.4,336.8],[405.6,303.5]]),
  strand(0.127,[[379.5,353.2],[388.2,331],[383.5,320.3]]),
  strand(0.163,[[392.2,304.8],[404.5,291.5],[404.9,274.9],[409.8,267.3]]),
  strand(0.246,[[393.7,294.2],[398.4,289.5],[398.4,265.6,2.5],[406.2,253.7],[408.3,236.3]]),
  strand(0.246,[[360.8,273.4],[366.1,272.6],[374.8,259.8,1.9],[380.5,250.5],[382.7,249],[388.4,238.2]]),
  strand(0.412,[[473,229.5],[480,238],[487,252,3.8]]),
  strand(0.473,[[464.1,244.4],[472,260.3],[480.9,262,2.8],[488.3,267.1],[494.7,284],[492.3,291],[494.2,295.3]]),
  strand(0.598,[[492.3,291],[486,288.7],[479.6,274.7,2.3]]),
  strand(0.607,[[497,256.7],[494.5,264.7],[502.3,287.2,2.3]])
]

function filament(c:C,t:number,back:boolean){
  for(const {path,knots,length,delay} of veins){
    const age=back?t-reply-.624-(.782-delay)*.577:t-wake-delay
    const reach=age*(back?478:speed)
    if(reach<0)continue
    c.save()
    if(delay>.4)pivot(c,shoulder,lift(t))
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
    c.restore()
  }
}

const arm=veins[veins.length-1]
export const elbowTime=wake+arm.delay+arm.length/speed
export const paw:Point=hand(send)
export const carvedTip:Point=[628,366]

export function toss(p:number):Point{
  const u=sat(p)
  return [mix(paw[0],carvedTip[0],u),mix(paw[1],carvedTip[1],u)-u*(1-u)*(71+47*u)]
}

export function threads(c:C,t:number){
  if(t<wake)return
  c.save()
  c.globalCompositeOperation='screen'
  c.lineJoin=c.lineCap='round'
  dissolve(c,.861*windowed(t,wake,wake+.163,139.973,140.797),()=>filament(c,t,false))
  dissolve(c,.806*ease(reply+.491,reply+.938,t),()=>filament(c,t,true))
  const [x,y]=hand(t)
  const flick=pulse(t,send,.139)
  dissolve(c,windowed(t,elbowTime-.04,elbowTime+.016,send,send+.072),()=>{
    const u=sat((t-elbowTime)/(send-elbowTime))
    const point=sparkOnArm(t,u)
    halo(c,...point,31,27)
    sparkle(c,...point,6.1,t)
    for(let j=1;j<=6;j++){
      if(u<.038*j)break
      const q=sparkOnArm(t,u-.038*j)
      halo(c,...q,11-j,10-j)
    }
  })
  dissolve(c,flick,()=>{
    halo(c,x-5,y-8,35,36)
    halo(c,x,y,21,22,'white')
  })
  const v=(t-send)/(cast-send)
  if(v>0&&v<1.602){
    let last:Point|undefined
    for(let j=0;j<=23;j++){
      const u=v-.0215*j
      if(u<0||u>1)continue
      const q=toss(u)
      const radius=(1-j/23)*(1-.582*ease(.85,1,u))
      if(last)line(c,last,q,1.83*radius+.1,'#ffe786a8')
      if(j===0)sparkle(c,...q,13,t*.19)
      halo(c,...q,15*radius,15*radius)
      last=q
    }
  }
  c.restore()
}
