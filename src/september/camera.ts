import {mix,rand,sat,smooth,TAU} from '../stage/math.ts'

// Y is up in the player. The Blender export uses (x,-z,y).
export const levels=10, bays=50, rows=5, columns=4, floorHeight=3.65, radius=22
export const agents=levels*bays*rows*columns
export const ceiling=levels*floorHeight
export type Vec=[number,number,number]
export type Knot=[number,number]

// C1 monotone cubic. Match velocity at the camera waypoints, including
// ones approached faster than we leave them, and stop only at extrema.
export function travel(t:number,knots:Knot[]){
  if(t<=knots[0][0])return knots[0][1]
  const end=knots.length-1
  if(t>=knots[end][0])return knots[end][1]
  let i=0
  while(knots[i+1][0]<t)i++
  function rate(j:number){
    return (knots[j+1][1]-knots[j][1])/(knots[j+1][0]-knots[j][0])
  }
  function slope(j:number){
    if(!j||j===end)return 0
    const a=rate(j-1),b=rate(j)
    return a*b<=0?0:2*a*b/(a+b)
  }
  const [from,v]=knots[i],[to,w]=knots[i+1],dt=to-from,u=(t-from)/dt
  return mix(v,w,u*u*(3-2*u))+dt*u*(1-u)*((1-u)*slope(i)-u*slope(i+1))
}

export function station(i:number){
  const col=i%columns, row=Math.floor(i/columns)%rows
  const sector=Math.floor(i/(columns*rows))%bays,level=Math.floor(i/(bays*columns*rows))
  const a=TAU*(sector+(col+.5)/columns)/bays
  const y=(level+.112+.184*row)*floorHeight
  const r=radius-.114
  const x=Math.sin(a)*r,z=Math.cos(a)*r
  const d=Math.abs(Math.atan2(Math.sin(a-.78),Math.cos(a-.78)))
  const trigger=11.82+d*.91+Math.abs(y-19.68)*.104+rand(i+108)*.23
  return {x,y,z,a,level,sector,row,col,trigger}
}

export function libraryCamera(t:number,aspect=16/9){
  const phone=1-smooth(.85,1.33,aspect)
  const distance=travel(t,[[6,19.78],[11,19.66],[13,19.44],[14.5,18.06],[16.45,12],[19.8,5.7],[24.2,2.85],[27,.38],[29,0]])
  const height=travel(t,[[6,19.5],[9,19.72],[11.48,19.96],[13.15,20.13],[14.96,19.64],[18.24,13.76],[20.9,11.6],[23.78,17.52],[25.08,19.22],[27.04,14.61],[29.68,1.67],[30.32,.47]])
  const orbit=travel(t,[[4,-.67],[8,.02],[11,.51],[14,1.16],[17,1.87],[21.6,2.67],[25.3,3.29],[28.2,3.55],[30,3.59]])
  const heading=orbit+travel(t,[[7,-.53],[10.3,-.25],[12.5,-.12],[13.74,.1],[16.43,.95],[19,1.27],[22,1.4],[27,Math.PI/2]])
  const center=smooth(13.37,17.3,t)*(1-smooth(24.4,28.3,t))
  const pitch=travel(t,[[7,-.073],[11,.009],[13,.034],[14,.123],[16.9,.57],[18.57,.754],[20.6,.683],[23.05,.185],[25.34,-.887],[26.98,-1.491],[28.2,-Math.PI/2]])
  const roll=travel(t,[[7,-.03],[10,.047],[12.62,.019],[14.3,-.108],[16.35,-.037],[19.5,.054],[22.72,.02],[25.3,-.116],[27.56,-.044],[29.9,.08]])
  const wide=travel(t,[[7,53],[11,54],[13,59],[16.25,78],[18.6,82],[21.44,76],[24.4,71],[27.03,80],[30,65]])
  // Keep the same diameter of the pool in the short axis of the view.
  const fov=Math.min(121,2*Math.atan(Math.tan(wide*Math.PI/360)*
      Math.max(.85,Math.min(1.76,Math.pow(1.64/aspect,.64))))*180/Math.PI)
  const cx=distance*Math.sin(orbit),cz=distance*Math.cos(orbit)
  const x=Math.cos(pitch)*Math.cos(heading),z=-Math.cos(pitch)*Math.sin(heading),y=Math.sin(pitch)
  const position:Vec=[cx,height,cz],target:Vec=[cx+x,height+y,cz+z]
  return {position,target,fov,roll,heading,pitch,orbit,
    shiftX:((.046+.067*center)*(1-phone))*(1-smooth(25.4,28.85,t)),
    shiftY:phone*.125*smooth(8.28,10.52,t)*(1-smooth(26.13,28.74,t))}
}

// Each light is tied to a station. Link examples are representative.
// OpenAI did not publish a message-by-message transcript.
export function dispatch(i:number){
  const n=Math.floor(rand(634+i*14)*agents)
  const src=station(n)
  const final=i>=655
  const dst=station((n+1000*(1+Math.floor(8*rand(i*57)))+114+i*151)%agents)
  const from:Vec=[src.x,src.y,src.z]
  const alpha=src.a+.73*rand(81+i*3)+.44
  const r=rand(i+900)*2.8
  const to:Vec=final?[r*Math.sin(alpha+2),.12,r*Math.cos(alpha+2)]:[dst.x,dst.y,dst.z]
  const d=Math.hypot(from[0]-to[0],from[2]-to[2])
  const h=final?src.y*.62:Math.max(2,Math.min(ceiling-1,(src.y+dst.y)/2+9.4*(rand(565+i)-.3)))
  const mid:Vec=final?[9*Math.sin(alpha),h,9*Math.cos(alpha)]:
    [from[0]*.24+to[0]*.28,h,from[2]*.24+to[2]*.28]
  const start=final?23.8+rand(i*97)*3.51:
    Math.max(src.trigger,dst.trigger-.66,15.2)+Math.pow(rand(i*5+44),.76)*7.15
  const duration=final?1.58+.76*rand(i)*.95:.58+.015*d+.69*rand(56+i)
  return {from,to,mid,start,duration,final}
}

export function activation(t:number,start:number){
  return sat((t-start)/.29)
}
