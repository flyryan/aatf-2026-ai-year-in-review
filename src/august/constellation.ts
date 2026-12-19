import {type C,type Point,ease,mix,oval,tint,paint,spot,pulse,TAU} from '../overture/paint.ts'
import {rand,fract} from '../stage/math.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,amber,at,cream,edge,filament,flare,lens,plate,portrait,view,zoom} from './stage.ts'

function viaduct(w:number,h:number,t:number){
  const rise=ease(-.35,5.97,t),up=ease(4.41,7.32,t)
  const f=view(w,h,560,221,1073,604,.596,.384,.542)
  return zoom(f,527,168,.938+.135*rise+.783*up,0,h*(rise*.094+up*.217))
}
export const vanishing=(w:number,h:number,t:number)=>at(viaduct(w,h,t),527,168)

// Each engraving is drawn on the same turned rim. The marks identify
// different subjects without requiring anyone to read a formula.
const engravings=[
  'M0 -11L10 -5V5L0 11L-10 5V-5ZM0 11V0L-10 -5M0 0L10 -5M0 -11V0',
  'M-8 -8L9 -5L0 9ZM-8 -8L-11 3L0 9L7 -10L9 -5',
  'M-10 -10H10V10H-10ZM-4 -10V10M4 -10V10M-10 -4H10M-10 4H10M-11 11L10 -11',
  'M0 -11L6 9L-10 -4H10L-6 9ZM-7 8L0 -10L8 8',
  'M-11 1C-11 -15 11 -15 11 1C11 15 -8 15 -8 1C-8 -9 7 -9 7 1C7 9 -4 9 -4 1C-4 -4 3 -4 3 1',
  'M-11 7Q0 -13 11 7M-11 -7Q0 13 11 -7M-8 -9L-8 10M8 -9V10',
  'M0 0L0 -11L9 4L-9 4ZM0 0L10 -5L0 11L-10 -5Z',
  'M-11 7Q-6 -13 0 0T11 -7M-11 0H11M0 -10V10',
  'M-9 -9L0 10L9 -9ZM-10 6L0 -12L10 6ZM-8 1H8',
  'M-10 0H10M0 -11V11M-8 -8L8 8M8 -8L-8 8'
].map(p=>new Path2D(p))
const arc=(u:number):Point=>[355+463*u,179-98*Math.sin(u*Math.PI)-19*u]
const stations:Point[]=cues.results.map((_,i)=>arc(i/9))
function seal(c:C,i:number){
  const line='#533119'
  oval(c,0,0,19.9,19.9,tint(c,-9,-21,13,21,'#a46836','#fff1b9','#93532a','#f8bf68'),0,1.22,'#573520')
  oval(c,0,0,16.53,16.53,tint(c,-12,-12,12,13,'#bb783c','#ffefa1','#f5bd6d'),0,1.1,'#84502a')
  oval(c,0,0,14.8,14.8,'transparent',0,.76,'#fffbc9')
  paint(c,engravings[i],null,1.43,line)
  if(i===1||i===9)oval(c,0,0,i===1?2:6,i===1?2:6,'transparent',0,1.37,line)
  if(i===5)oval(c,0,0,11,11,'transparent',0,1.24,line)
}

export const astra:Shot=(c,w,h,t,a,low)=>{
  const f=viaduct(w,h,t)
  c.save();lens(c,f);plate(c,f,a.causeway)
  alpha(c,.43,()=>{
    c.globalCompositeOperation='screen'
    spot(c,589,219,135,111,'#ffeaab','#fddb7281','#ffab6300')
    spot(c,589,219,282,5,'#fff0bde2','#ffca8500')
  })
  // Tiny puffs above the stone arches carry the wind up to the stars.
  for(let i=0;i<16;i++){
    const u=fract(t*.65+i/16),r=5+u*17
    alpha(c,.28*Math.sin(Math.PI*u),()=>spot(c,556-73*u,275-61*u+rand(i)*9,r,r,
      '#fffbe6','#f4e6db60','#ffeed000'))
  }
  const out=low?0:ease(4.7,6.5,t)
  c.lineCap='round'
  for(let i=0;i<stations.length;i++){
    const time=cues.results[i],appear=low?1:ease(time-.23,time+.09,t)
    if(!appear)break
    const [x,y]=stations[i]
    const k=appear*(1-ease(.35,.998,out+.17*(1-i/10)))
    if(k<.002)continue
    const u=i/9
    if(i)alpha(c,k,()=>filament(c,arc,(i-1)/9,(i-1+appear)/9,amber,1.24,8))
    const burst=low?0:pulse(t,time+.078,.15)
    const bob=low?0:1.7*Math.sin(i*.9+t*1.3)
    c.save();c.translate(x,y+bob+26*(1-appear))
    const twist=low?0:.33*Math.cos(3*t+6*u)+1.45*(1-appear)
    c.scale(k,k)
    spot(c,0,0,48,48,'#ffe19cd1','#f2a54c4e','#ee9a3700')
    c.scale(Math.cos(twist),1)
    seal(c,i)
    flare(c,-8,-13,18+39*burst,cream,.38+.47*burst)
    c.restore()
    const link=low?1:ease(time+.026,time+.714,t)
    const root:Point=i%2?[532,177]:[621,177]
    alpha(c,k*link*.43,()=>{
      edge(c,[x,y+20],root,.91,'#ffe092')
      flare(c,...root,11,amber,.67)
    })
  }
  c.restore()
}
