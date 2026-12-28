import {type C,TAU,ease,mix,paint,oval,spot,pulse} from '../overture/paint.ts'
import {alpha,source,star,rand} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {glass} from './cupola.ts'
import {lights} from './shutters.ts'
import type {Art} from './art.ts'

// The leading edge of a lunar eclipse climbs in from the lower left.
// The last sunlight to cross the rim lands on the observatory's axis.
export const conjunction=81.76
export function moonPhase(t:number){
  const rise=ease(74.28,77.95,t)
  const eclipse=ease(78.83,conjunction,t)
  const r=travel(t,[[74,138],[76.82,195],[79.24,211],[81.91,221]])
  const x=45*(1-rise)-8*Math.sin((t-77.94)*.79)
  const y=348*(1-rise)+12*Math.cos((t-77.94)*.62)
  return {x,y,r,eclipse,rise}
}
function disk(c:C,a:Art,t:number){
  const {x,y,r,eclipse}=moonPhase(t)
  c.save()
  c.translate(x,y)
  const lit=1-ease(0,.242,eclipse)
  const sunlight=1.6*r*lit
  const shadowRadius=1.47*r
  const distance=2.53*r-2.132*r*eclipse
  const dx=-.674*distance,dy=.739*distance
  // Occlude both the painted sphere and the scattered light. The sky
  // behind the shadow stays visible as the disc goes dark.
  const litSky=new Path2D()
  litSky.rect(-1000,-1000,2000,2000)
  litSky.moveTo(dx+shadowRadius,dy)
  litSky.arc(dx,dy,shadowRadius,0,TAU)
  alpha(c,lit*.67,()=>{
    spot(c,0,0,2*r,2*r,'#def6ff','#6cbfe5aa','#3279e032','#2d5bf400')
    spot(c,0,0,r+sunlight*.32,r+sunlight*.32,'#fff1be','#eefdffde','#e6faff00')
  })
  c.save()
  c.clip(litSky,'evenodd')
  const d=r/.904
  c.drawImage(source(a.luna),-d,-d,2*d,2*d)
  c.beginPath();c.arc(0,0,r+.5,0,TAU);c.clip()
  // Light the limb before the shadow is painted, so the highlight goes
  // dark with the rock beneath it and never outlines the eclipsed side.
  alpha(c,.47,()=>{
    c.globalCompositeOperation='screen'
    const path=new Path2D()
    const g=c.createLinearGradient(-r*.27,r*.25,r*.71,-r*.654)
    g.addColorStop(0,'#96c8ff00');g.addColorStop(.74,'#c5faff98');g.addColorStop(1,'#fff8d1')
    path.arc(0,0,r,0,TAU)
    paint(c,path,null,6,g);paint(c,path,null,1.8,'#dcfcff')
  })
  // The soft rim of the shadow already lies over the limb, so it comes in gently.
  if(eclipse>0)alpha(c,ease(0,.05,eclipse),()=>{
    const g=c.createRadialGradient(dx,dy,.946*shadowRadius,dx,dy,shadowRadius+42)
    g.addColorStop(0,'#060e1c');g.addColorStop(.42,'#06192aeb');g.addColorStop(1,'#13478500')
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
  })
  c.restore()
  c.restore()
}

// The sparks from the paper cloud turn in three inclined orbits. When
// the Moon passes, each settles onto its own point of the gold line.
export function flight(i:number,t:number){
  const {x,y,r}=moonPhase(t)
  const tilt=[-.483,.352,-1.196][i%3]+.048*(t-77)
  const advance=rand(i+17)*TAU+(t-74.1)*(1.165+.59*rand(i+131))
  const radius=(1.267+.137*rand(i+119))*r
  const s=Math.sin(advance),v=Math.cos(advance)
  const sx=radius*v,sy=radius*s*(.233+.093*(i%3))
  const land=81.344+rand(i+11)*.605
  const close=ease(land-1.456,land+.533,t)
  const from=(1-ease(74.1+rand(i)*1.18,76.86,t))
  const u=mix(x+sx*Math.cos(tilt)-sy*Math.sin(tilt),0,close)
  const b=mix(y+sx*Math.sin(tilt)+sy*Math.cos(tilt)+from*311,lights[i].y-glass.y,close)
  return {u,b,near:s<=0||close>.04,close}
}
function necklace(c:C,front:boolean,t:number){
  c.save()
  c.globalCompositeOperation='lighter'
  for(const [i,dot] of lights.entries()){
    const {u,b,near,close}=flight(i,t)
    const k=dot.size*.69+1.85
    if(near===front){
      const value=(i%8===3?.84:.6)*(front?1:.684)
      alpha(c,value,()=>{
        spot(c,u,b,4.19*k,4.19*k,'#fffda0c2','#ffbb3c65','#ff790000')
        oval(c,u,b,k*.43,k*.43,'#fff9c7')
        star(c,u,b,k*(1.84-.56*close),t*.26)
      })
    }
    if(close===1)continue
    // A trail that turns from behind the Moon to in front of it lies on both sides of it. The piece
    // where it turns is in open sky and belongs to the back. In light, two round ends would shine
    // twice where the halves meet, so there they end flat.
    const path=new Path2D()
    let last={u,b,near},drawn=false,parted=false
    for(let j=1;j<=19;j++){
      const p=flight(i,t-j*.031)
      if((p.near&&last.near)===front){
        if(!drawn)path.moveTo(last.u,last.b)
        path.lineTo(p.u,p.b)
        drawn=true
      }else{drawn=false;parted=true}
      last=p
    }
    c.lineCap=parted?'butt':'round';c.lineJoin='round'
    for(const [width,color] of [[k*.97,'#f7a03013'],[k*.251,i%3===1?'#9be9ffb3':'#ffda86b3']] as const){
      c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
    }
  }
  c.restore()
}

export function moon(c:C,a:Art,t:number){
  if(t<=74||t>83.81)return
  c.save()
  c.translate(glass.x,glass.y)
  c.beginPath();c.ellipse(0,0,glass.rx-.29,glass.ry-.29,0,0,TAU);c.clip()
  const dawn=ease(74.21,75.8,t)
  const joins=dawn*(1-ease(82.4,83.78,t))
  alpha(c,joins,()=>necklace(c,false,t))
  alpha(c,dawn*(1-ease(81.7,82.07,t)),()=>disk(c,a,t))
  alpha(c,joins,()=>necklace(c,true,t))
  const flash=pulse(t,conjunction+.16,.278)
  alpha(c,flash*.68,()=>{
    c.globalCompositeOperation='lighter'
    spot(c,0,0,164,352,'#fdf9b6','#ffa75452','#f1720000')
    spot(c,0,0,238,7,'#fffedf','#ffc54800')
    star(c,0,0,47)
  })
  c.restore()
}
