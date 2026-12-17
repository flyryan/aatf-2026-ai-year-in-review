import {clocksAt} from '../content/story.ts'
import * as T from 'three'
import {SetDesign,type Designer,type Update} from './set.ts'
import {art, $} from '../ui.ts'
import {locate,type Point} from '../content/story.ts'
import {image, type Inputs,type Frame,type Page} from './frame.ts'
import {boulevard,skydome,flying,liftOff} from './flight.ts'
import {dust} from './front.ts'
import {atmosphere,substitution,backdrops} from './atmosphere.ts'
import {door,landscape} from './portal.ts'
import {roll,timelineFx} from './newsreel.ts'
import {puzzle,physics} from './pieces.ts'
import {press,city} from './press.ts'
import {vault,calendar,duet} from './workshop.ts'
import {desk} from './screen.ts'
import {mix,pop,smooth,sat,rand} from './math.ts'
const {min,max}=Math
const stageLeft=[3,4,6,7,8,9,12]
export const left=(index:number)=>stageLeft.includes(index)
const cast=['','door-free','console','catch','vault-free','geometry-free','arm-free','voice','proof-free','catch','door-free','watch-free','inspect-free','finale-free']
const samples=[[.04,3.8,5.95],[2,8,13],[4.8,9.6,14.5],[3.5,11],[4.4,9],[2,7.5,15],[1.7,9],[3.5,11],[6.6,14],[3.5,10,23.9],[4,11,15.8],[5.8,9,clocksAt+9.5,clocksAt+15],[6,12.9,18],[2,7.7]]
const scenes:Designer[]=[roll,door,city,puzzle,vault,calendar,physics,duet,press,puzzle,door,city,desk,roll]
const designer=(f:Frame)=>flying(f)?boulevard:f.index===11&&f.local>=clocksAt||f.index===9&&f.local>=15?press:scenes[f.index]

function actor(f:Frame){
 const {index:i,mobile:m,cx,cy,size:s,w,h,t,input}=f
 const img=flying(f)?"balcony":(i===9&&t>=15)?cast[8]:cast[i]
 const plane=$('#cast')
 if(!img){plane.hidden=true;return}
 plane.hidden=false
 if(plane.dataset.name!==img){
    const el=image(img)
    el.alt='';plane.replaceChildren(el)
    plane.dataset.name=img
 }
 const el=plane.firstElementChild as HTMLImageElement
 let sign=left(i)?1:-1
 const intro=smooth(.18,.87,t)
 let scale=[0,.56,.5,.46,.47,.48,.43,.56,.45,.43,.56,.425,.46,1][i]
 let x=cx+s*sign*.413,y=cy+s*.294,opacity=1
 const sway=f.motion?input.x*.008*s:0
 if(i===1||i===10){
    const through=i===1?smooth(5,7.23,t):smooth(.4,2.7,t)
    opacity=1-smooth(.04,.55,through)
    x=cx-s*(.425+through*.24);y=cy+s*.208
    scale+=.26*through
 }else if(i===3||i===9){
    const hand=i===3?smooth(6.9,8.65,t):1-smooth(6.9,8.5,t)
    x-=s*(.01+.016*hand);y+=s*.052*hand
 }else if(i===13){
    opacity=smooth(10.8,12.4,t)
    scale=pop((t-10.8)/1.5)
    x=w*(m?.5:.726);y=h*(m?.31:.508)
 }else if(i===7){
    y+=s*.025*Math.sin(t*4.18);x+=s*.015*Math.cos(t*4.18)
 }else if(flying(f)){
   scale=m?.48:.625
   x=w*.845;y=h*(m?.47:.76)
   opacity=smooth(8.5,9.9,t)*(1-smooth(11.38,11.85,t))
 }else if(i===11&&t<liftOff){opacity=1-smooth(5.33,5.99,t)
 }else if(i===11&&t>=clocksAt){x-=s*.046;y+=s*.018}
 if(m&&i!==13){
    scale*=.882
    x=Math.max(scale*s*.468,Math.min(w-scale*s*.468,x))
    y=Math.min(y,h*.512-s*scale*.38)
 }
 if(!m&&i!==13&&!flying(f)){
    if(i===1||i===10)scale=Math.min(scale,.93*(w*.251/s-.15))
    x=sign>0?Math.min(x,w*.554-scale*s*.46):Math.max(x,w*.451+scale*s*.46)
 }
 if(i!==13&&i!==1&&i!==10&&f.motion){x+=sign*.165*s*(1-intro);opacity*=intro}
 const width=s*scale
 el.style.width=width.toFixed(1)+'px'
 el.style.transform='translate3d('+(x-width/2+sway).toFixed(1)+'px,'+(y-width/2).toFixed(1)+'px,0)'
 el.style.opacity=opacity.toFixed(3)
}

export class Director {
 canvas=$<HTMLCanvasElement>('#dimension')
 movie=$<HTMLCanvasElement>('#film')
 space=$<HTMLCanvasElement>('#world')
 ctx=this.movie.getContext('2d')!
 world=this.space.getContext('2d')!
 camera=new T.PerspectiveCamera(34,1,.05,190)
 renderer?:T.WebGLRenderer
 set?:SetDesign
 update?:Update
 current?:Designer
 prepped=false
 failed=false
 width=0;height=0;quality=1.55
 back=''
 constructor(private invalidate:()=>void){
   this.camera.position.set(0,0,12)
   this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.failed=true;this.invalidate()})
   this.canvas.addEventListener('webglcontextrestored',()=>{this.failed=false;this.invalidate()})
 }
 prepare(){
   if(this.prepped)return
   this.prepped=true
   if(!this.renderer){
     const ctx=this.canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
     if(!ctx){this.failed=true;return}
     try{
       this.renderer=new T.WebGLRenderer({canvas:this.canvas,context:ctx,antialias:true,alpha:true})
       this.renderer.setClearColor(0x04101d,0)
       this.renderer.outputColorSpace=T.SRGBColorSpace
       this.width=0
     }catch{this.failed=true}
   }
 }
 prefetch(i:number){
   const ids=[cast[i],cast[i+1]]
   if(i===0)ids.push('first','second','atlas','lab','clearsky','spires')
   if(i===9||i===10)ids.push('lab','clearsky','spires','coffee',cast[8])
   if(i===10||i===11)ids.push('night','balcony')
   if(i===7||i===11)ids.push('lab')
   for(const name of ids)if(name){
     const img=image(name)
     if(!img.complete)img.onload=()=>this.invalidate()
   }
 }
 private size(w:number,h:number){
   if(this.width===w&&this.height===h)return
   this.width=w;this.height=h
   const ratio=min(this.quality,devicePixelRatio,Math.sqrt(3200000/(w*h)))
   for(const c of [this.movie,this.space]){
      c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)
      c.getContext('2d')!.setTransform(c.width/w,0,0,c.height/h,0,0)
   }
   this.renderer?.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
 }
 private paint3d(f:Frame){
   const {w,h,cx,cy,size:s}=f
   const scene=designer(f)
   if(!this.set||this.current!==scene){
     this.set?.dispose()
     this.current=scene;this.set=new SetDesign(this.camera)
     this.update=scene(this.set)
   }
   this.camera.position.set(0,0,12);this.camera.quaternion.identity()
   this.camera.fov=2*Math.atan(h/s/3)*180/Math.PI
   this.camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h)
   this.update!(f)
   if(f.index===11&&f.t<liftOff&&f.motion){
     const dive=smooth(5.38,liftOff,f.t)
     this.set.root.position.z=11.4*dive*dive
     this.set.root.rotation.z=.19*dive
   }
   this.renderer!.render(this.set.stage,this.camera)
 }
 frame(page:Page,time:number,motion:boolean,moving:boolean,input:Inputs,homeTime:number):Frame{
   const point=locate(time)
   const {index,beat,local}=point
   if(page!=='home')this.prepare()
   const w=$('#show').clientWidth||innerWidth,h=$('#show').clientHeight||innerHeight
   const mobile=w/h<=1.16
   this.size(w,h)
   const ctx=this.ctx,world=this.world
   const u=min(w/(mobile?600:1440),h/(mobile?1100:810))
   const t=page==='home'?(motion?homeTime:0):page==='end'?14:motion?local:samples[index][beat]
   const size=min(w*(mobile?.87:.49),h*(mobile?.405:.735))
   const cx=index===13||mobile?.5*w:w*(left(index)?.298:.702)
   const cy=index===13?(mobile?.345:.429)*h:h*(mobile?.313:.461)
   const f={...point,page,t,motion,moving,time,w,h,cx,cy,mobile,size,u,ctx,world,input}
   ctx.clearRect(0,0,w,h)
   this.canvas.hidden=page==='home'||this.failed
   this.space.hidden=page==='home'
   if(page==='home'){
     $('#cast').hidden=true;$('#back').style.opacity='0';this.back=''
     dust(f);return f
   }
   const id=[index,w,h].join('-')
   if(id!==this.back){
     const [a,b]=backdrops[index]
     const bg=$('#back')
     bg.style.opacity='1'
     bg.style.background='radial-gradient(ellipse '+size*1.18+'px '+size*1.16+'px at '+cx+'px '+cy+'px,'+b+','+a+')'
     this.back=id;this.prefetch(index)
   }
   world.clearRect(0,0,w,h)
   if(index===1||index===10)landscape(f,!this.failed)
   else if(flying(f))skydome(f)
   else atmosphere(f)
   if(!this.failed){
     try{this.paint3d(f)}
     catch(error){
       console.error('3D unavailable. Switching to the illustrated edition.',error)
       this.failed=true;this.canvas.hidden=true
     }
   }
   if(index===0||index===13)timelineFx(f,!this.failed)
   else if(this.failed&&index!==1&&index!==10)substitution(f)
   if(index===11&&motion){
      const flare=smooth(6.1,liftOff,t)-smooth(liftOff,6.83,t)+smooth(11.5,11.78,t)-smooth(11.78,clocksAt,t)
      if(flare>0){
        ctx.fillStyle='rgba(255,225,152,'+flare*.98+')';ctx.fillRect(0,0,w,h)
      }
   }
   actor(f)
   return f
 }
}
