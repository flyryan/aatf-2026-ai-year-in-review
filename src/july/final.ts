import {type C,type Point,paint,tint,oval,spot,ease,pulse,mix,TAU,windowed} from '../overture/paint.ts'
import {rand,sat,mod} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {stage,shot,at,panorama,flare,lens,lamp,filament,amber} from './frame.ts'
import {game,pass,field,runner,XI} from './pitch.ts'
import {kicks,beat} from './timing.ts'
import {carriageWindow} from './passenger.ts'
import type {JulyArt} from './art.ts'

function match(c:C,t:number){
  const {i,pct,spot:point,grass,fade}=game(t)
  c.save()
  c.globalAlpha*=fade
  for(let j=0;j<=i;j++){
    const path=(u:number)=>pass(j,u).grass
    const end=j<i?1:pct
    if(t<kicks[j])break
    const [x,y]=path(0)
    oval(c,x,y,4,1.5,'#fff8b635',0,.63,'#ffec83')
    filament(c,path,0,end,'#ffe75c',.75,24)
  }
  for(let j=0;j<XI.length;j++){
    const [u,v]=runner(j,t),[x,y]=field(u,v)
    const k=(1-.232*u+.399*v)**-1
    const turn=(j<11?1:-1)
    const run=Math.sin(j*6.13+t*(j===11?3:10.9))
    const impact=j===i?pulse(t,kicks[j],.116):0
    c.save();c.translate(x,y);c.scale(k,k)
    oval(c,1.88,.77,3.86,.65,'#1e2b2287',.28)
    const a=.47+run*.56,b=run+2.31*impact
    const legs=new Path2D()
    legs.moveTo(-a,-.27);legs.lineTo(-.32,-2.56);legs.lineTo(b,.38-1.6*impact)
    paint(c,legs,null,.78,'#212835')
    c.save();c.translate(0,-2.51);c.rotate(turn*.14)
    paint(c,'M-1.83 -.7L-.78 -2.35L.87 -2.35L1.92 -1.14',null,.51,'#563125')
    paint(c,'M-1 -2.89L.99 -2.81L.72 .16H-.65Z',j===11?'#fae563':j<11?'#e64a25':'#fcf8e5',.31,'#332a25')
    oval(c,-.03,-3.48,.68,.71,j%4===0?'#6a4233':'#3a2821')
    c.restore();c.restore()
  }
  oval(c,...grass,1.85,.49,'#253e2173')
  const strike=pulse(t,kicks[i],.085)
  spot(c,...point,6+12*strike,6+12*strike,'#fff7a8','#ffe9557d','#f6c14400')
  oval(c,...point,1.35,1.35,'#fffeeb',0,.22,'#403626')
  c.restore()
}

const gather:Point=[562,63]
export function stands(w:number,h:number,t:number){
  const tilt=ease(19.13,23.86,t),close=ease(14.61,19.39,t)
  const end=ease(26.17,28.98,t)
  const small=w/h<1.12
  const view=stage(w,h,532+15*tilt,241+12*close-70*tilt,788-155*close+134*tilt,
    417-87*close+55*tilt,.611+.076*tilt,.586-.055*tilt,.585+.046*tilt)
  return dolly(view,shot(w,h,...gather,small?130:147,small?.5:.638,small?.59:.488),...gather,end)
}

// Connect the team sheet to the date of the discovery. Three ribbons
// leave the positions of the players and spiral toward one fixed point.
// The depth of each orbit controls both its width and its speed on screen.
function proof(c:C,t:number){
  const height=t-20
  if(height<0)return
  const active=1-ease(26.44,28.15,t)
  const rot=.61*(height-2)
  const centres:Point[]=[pass(1,0).grass,pass(2,0).grass,pass(3,0).grass]
  const shade=['#ffcc55','#ffed9d','#ffa34b']
  for(let k=0;k<3;k++){
    const p=centres[k],head=ease(beat*k,5.15+.114*k,height)
    if(head<.001)continue
    const point=(u:number,shift=0):Point=>{
      const th=k*TAU/3+u*TAU*1.26+rot+shift
      const winding=Math.sin(Math.PI*u)
      const z=1/(1-.265*Math.cos(th)*winding)
      const radius=97*winding*z
      const x=mix(p[0],gather[0],u)+Math.sin(th)*radius
      const y=mix(p[1],gather[1],u)+.36*Math.cos(th)*radius
      return [x,y]
    }
    c.save();c.globalAlpha*=active
    const projected=(u:number)=>point(u)
    filament(c,projected,0,head,shade[k],1.17,95)
    for(const q of [-1,1])filament(c,u=>point(u,.044*q),0,head,'#ffdf93',.25,88)
    flare(c,...point(head),12+8*Math.sin(head*Math.PI),shade[k])
    c.globalCompositeOperation='screen'
    for(let i=0;i<111;i++){
      const u=mod(rand(11*i+k)+height*(.177+.067*rand(i+9)),1)
      if(u>head)continue
      const [x,y]=point(u,.258*(rand(2*i+4)-.5))
      const r=.21+.87*rand(i*55)
      c.fillStyle=shade[k];c.fillRect(x,y,r,r)
    }
    c.restore()
  }
  const node=ease(24.91,25.49,t)
  if(node){
    flare(c,...gather,21+36*pulse(t,25.55,.31),amber,node)
    c.save();c.globalCompositeOperation='screen'
    c.translate(...gather)
    for(let i=0;i<91;i++){
      const age=sat((t-25.32-rand(i*6.1)*.22)/2.11)
      const r=age**.66*(16+118*rand(i*43))
      c.rotate(2.4)
      c.globalAlpha=windowed(age,0,.17,.46,1)
      paint(c,'M'+r+' 0h'+(3*(1-age)),null,.35+.47*rand(i),'#ffd384')
    }
    c.restore()
  }
}

export function stadium(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?(t<20?18.83:25.52):t
  const f=stands(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.stadium,f,'#09162a','#111828')
  if(f.top<12){
    // Keep the night sky above the pitch on tall displays.
    for(let i=0;i<170;i++){
      const x=174+688*rand(237*i),y=13-264*rand(i*13+48)
      if(y<f.top)continue
      const l=.48+.34*Math.sin(q*1.61+i)
      c.save();c.globalAlpha=l;oval(c,x,y,.4,.4,'#a7dafa');c.restore()
    }
  }
  for(const [i,[x,y]] of [[379,191],[449,166],[552,151],[638,161],[707,184]].entries()){
    lamp(c,x,y,q,i,12)
    c.save();c.globalCompositeOperation='screen'
    const beam=new Path2D()
    beam.moveTo(x,y);beam.lineTo(530+(x-540)*.73,301);beam.lineTo(560+(x-540)*.74,301)
    paint(c,beam,tint(c,x,y,x,296,'#fcffef2b','#fff5de00'));c.restore()
  }
  for(let i=0;i<161;i++){
    const th=rand(73*i)*TAU,z=rand(i+1)
    const blink=pulse(mod(q+rand(i*51)*2.7,2.7),1.24,.075)
    if(blink<.06)continue
    const x=533+Math.sin(th)*(164+z*37),y=268+Math.cos(th)*(72+z*7)-z*19
    flare(c,x,y,2.5+1.13*z,'#ffecac',blink)
  }
  match(c,q)
  proof(c,q)
  c.restore()
  carriageWindow(c,w,h,q,low,a.passenger,low?(t<20?1:0):windowed(q,14.2,15.59,20.12,21.99))
}

export const highPoint=(w:number,h:number,t:number)=>at(stands(w,h,t),...gather)
