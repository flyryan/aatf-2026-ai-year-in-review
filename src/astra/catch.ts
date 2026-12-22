import {type C,ease,mix,spot,oval} from '../overture/paint.ts'
import {decay,hits} from './cues.ts'
import {strike,rim} from './hand.ts'
import {type acting,skip} from './performance.ts'
import {lens} from './home.ts'

export const span=[-36,-17,1,19,36],high=[88,109,121,136]
export const rise=(index:number,dt:number)=>dt/(.46+index*.052)
export const height=(index:number,u:number)=>high[index]*Math.sin(Math.PI*u)

export function lights(t:number,nose:[number,number]){
  const active:{x:number,y:number,z:number,glow:number,blue:number}[]=[]
  const returning=t>40,seq=returning?hits.return:hits.reply
  const tap=decay(t,hits.glass,.11)
  if(tap>.002)active.push({x:strike.x,y:strike.y,z:194,glow:tap,blue:0})
  for(const [j,at] of seq.entries()){
    const dt=t-at
    if(dt<0)break
    const u=rise(j,dt)
    if(j!==4){
      if(u>=1)continue
      active.push({x:rim.x+span[j],y:rim.y+58-height(j,u),z:210,
        glow:.9*ease(0,.04,dt)*(1-ease(.78,1,u)),blue:0})
    }else if(!returning){
      const {x,y}=lens(t)
      active.push({x,y,z:193,glow:ease(0,.054,dt),blue:ease(7.67,8.32,t)})
    }else if(t<hits.nose[0]){
      const {x,y,u}=skip(t)
      active.push({x,y,z:mix(210,44,u),glow:ease(0,.033,dt),blue:0})
    }else{
      const v=t-hits.nose[0],glow=1-ease(.34,1.08,v)
      if(glow>0)active.push({x:nose[0],y:nose[1]+7*(1-glow),z:44,glow,blue:0})
    }
  }
  return active
}
export function catches(pose:ReturnType<typeof acting>,near:boolean,lit:ReturnType<typeof lights>){
  // Locate the pupils in the rotated head, then bisect the direction
  // from each pupil to the moving light and to the viewer.
  const {hx,hy,angle,gaze:{look,down}}=pose
  const a=Math.cos(angle),b=Math.sin(angle)
  const dy=down*38+4
  const ix=(near?453+look*26-6:191+.59*(look*26+5)+.07*dy)-410
  const iy=(near?454+dy:468+.855*dy)-768
  const x=hx+.409*(ix*a-iy*b),y=hy+.409*(ix*b+iy*a)
  return lit.map(note=>{
    const u=note.x-x,v=note.y-y
    const k=1/Math.hypot(u,v,note.z+Math.hypot(u,v,note.z))
    return {
      x:(a*u+b*v)*k*(near?39:-48),
      y:(a*v-b*u)*k*61,
      r:3.83+4.2*note.blue+2.9*(1-ease(44,154,note.z)),
      glow:note.glow,blue:note.blue
    }
  })
}
export function reflect(c:C,near:boolean,pose:ReturnType<typeof acting>,lit:ReturnType<typeof lights>){
  c.save()
  c.globalCompositeOperation='screen'
  for(const {x,y,r,glow,blue} of catches(pose,near,lit)){
    c.globalAlpha=.91*glow*(1-blue)
    spot(c,x,y,5*r,5*r,'#ffffbb','#ffb22285','#ee5d0800')
    oval(c,x,y,.843*r,r,'#fffedb',-.3)
    if(blue>0){
      c.globalAlpha=.91*glow*blue
      spot(c,x,y,4*r,4*r,'#77d6ffdc','#54c2ff69','#338eff00')
      oval(c,x,y,.86*r,r,'#59ace4',-.3,1.4,'#ffedaf')
      oval(c,x-r*.38,y-r*.53,r*.38,r*.18,'#fffcee',-.63)
    }
  }
  c.restore()
}
