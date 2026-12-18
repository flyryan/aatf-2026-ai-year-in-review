import {type C,ease,mix,oval,paint,pulse,spot,tint,type,keys} from '../overture/paint.ts'
import {shot,lens} from '../march/camera.ts'
import {glider,geometry} from '../april/flightPaper.ts'
import type {Art} from './art.ts'
import {rowsAt} from './timing.ts'
import {paper,worktop,ink} from './desk.ts'
import {
  type Bay,type Lamp,nearRoof,farRoof,loadingBays,farBays,office,lamps,
  transformers,west,riverSide,roofSide,chillers,cooling,south
} from './colossusLights.ts'

// Place the glass on each bay's own axis. A brief warm spill travels along
// the roof as each bank comes on, leaving the individual panes visible.
function glazing(c:C,bays:Bay[],age:number,interval:number,roof=false){
  for(const [index,[y0,y1,h,...edges]] of bays.entries()){
    const x=edges[0],length=edges[edges.length-1]-x
    const dt=age-index*interval,on=ease(0,.104,dt),flash=pulse(dt,.145,.154)*on
    c.save()
    c.transform(1,(y1-y0)/length,0,1,x,y0)
    if(on<1){
      c.fillStyle='rgba(39,39,56,'+.72*(1-on)+')'
      c.fillRect(0,-h*.56,length,h*1.12)
    }
    if(on>0){
      c.globalCompositeOperation='lighter'
      c.globalAlpha*=on
      const spread=roof?1.26:1
      // Reflected light falls across the roof in front of the glass.
      if(roof)spot(c,length*.85,12,length*1.5,16,'#ffac4327','#fb942c12','#e24d0e00')
      spot(c,length/2,2,length*(1.4+.65*flash),spread*(25+15*flash),'#e874253c','#ff72171b','#e24d0e00')
      spot(c,length/2,0,length*.92,spread*(7+7*flash),'#ffb02f65','#fc852536','#e44b0d00')
      c.globalCompositeOperation='source-over'
      const fill=tint(c,0,-h/2,0,h/2,'#ffc45f','#fffbe3','#ffdf85')
      const gap=h*.16
      c.fillStyle=fill
      for(let i=1;i<edges.length;i++){
        const left=edges[i-1]-x+gap,width=edges[i]-edges[i-1]-2*gap
        c.fillRect(left,-h/2,width,h)
      }
    }
    c.restore()
  }
}

function streetlight(c:C,[x,y,angle,u,v,s]:Lamp,dt:number){
  if(dt<=0)return
  const flash=pulse(dt,.16,.19)
  c.save()
  c.globalAlpha*=ease(0,.12,dt)
  c.globalCompositeOperation='lighter'
  c.translate(x,y)
  c.scale(s,s)
  const dx=(u-x)/s,dy=(v-y)/s
  spot(c,dx*.45,dy*.42,18,dy*.66,'#ffb8561c','#fa8c270d','#eb6a2100')
  c.save()
  c.translate(dx,dy)
  c.rotate(-.32)
  spot(c,0,0,61,24,'#ffbe5b59','#f98e292b','#f8811500')
  c.restore()
  const radius=45+19*flash
  spot(c,0,0,radius,radius*.95,'#ff9c3f5f','#ff842315','#ee621005','#f0771000')
  spot(c,0,0,15+9*flash,13+8*flash,'#ffdb7eab','#ffc56846','#fe862300')
  oval(c,0,0,4.15,1.58,'#ffe396',angle)
  c.restore()
}

function indicators(c:C,panels:[number,number][],age:number,duration:number,slope:number,scale=1,reverse=false){
  c.save()
  c.globalCompositeOperation='lighter'
  for(const [i,[x,y]] of panels.entries()){
    const u=i/(panels.length-1)
    const dt=age-duration*(reverse?1-u:u)
    if(dt<=0)continue
    const size=scale*(1-.28*u),radius=15+15*pulse(dt,.11,.145)
    c.save()
    c.globalAlpha*=ease(0,.08,dt)
    c.translate(x,y);c.scale(size,size)
    spot(c,0,0,radius,radius*.86,'#ffb24a82','#ff7a232b','#fb6b1300')
    c.transform(1,slope,0,1,0,0)
    c.fillStyle='#ffd176'
    c.fillRect(-2.25,-1.02,4.5,2.04)
    c.restore()
  }
  c.restore()
}

function illuminate(c:C,t:number){
  c.save()
  c.scale(1000/2250,562.5/1266)
  c.translate(0,536)

  const yard=t-rowsAt(0),roof=t-rowsAt(1),hall=t-rowsAt(2),east=t-rowsAt(3)
  streetlight(c,lamps[0],yard)
  indicators(c,transformers,yard,.39,-.35,1.07)
  streetlight(c,lamps[1],yard-.25)
  indicators(c,west,yard-.29,.26,-.27)
  streetlight(c,lamps[2],yard-.46)
  indicators(c,riverSide,yard-.49,.73,-.3,.86)
  indicators(c,roofSide,yard-.54,.79,-.3)

  glazing(c,nearRoof,roof,.088,true)
  glazing(c,farRoof,roof-.72,.074,true)

  glazing(c,office,hall,.027)
  streetlight(c,lamps[3],hall-.19)
  glazing(c,loadingBays,hall-.27,.078)
  streetlight(c,lamps[4],hall-.53)
  streetlight(c,lamps[5],hall-.79)
  glazing(c,farBays,hall-.89,.068)

  streetlight(c,lamps[6],east)
  streetlight(c,lamps[7],east-.15)
  indicators(c,chillers,east,1.03,.22,1.11,true)
  indicators(c,cooling,east-.1,1.09,.23,1.13,true)
  streetlight(c,lamps[8],east-1.21)
  indicators(c,south,east-1.22,.23,-.49,1.15)
  c.restore()
}

export function colossus(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?7.42:age,aspect=w/h,small=aspect<1.12
  const night=ease(.45,6.88,t)
  const width=small?Math.min(775,Math.max(478,769*aspect)):Math.max(968,488*aspect)
  const span=width*(1-.387*Math.exp(-.39*Math.max(0,t))-.018*(1-ease(0,7,t)))
  const f=shot(w,h,small?608:Math.min(646+.321*span,1000),mix(351,318,night),span,small?.5:1,small?.622:.553)
  c.save()
  c.fillStyle='#091a28';c.fillRect(0,0,w,h)
  lens(c,f)
  c.drawImage(a.memphis,0,0,1000,562.5)
  c.fillStyle='rgba(6,22,52,'+(.03+.52*night)+')';c.fillRect(0,0,1000,563)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=1-.68*night
  spot(c,947,115,318,97,'#ffc55a83','#fd913600')
  c.restore()
  illuminate(c,t)
  // Extend the light falloff into letterbox-width and tall fields of view.
  c.fillStyle=tint(c,0,0,0,132,'#091a28','#091a2800');c.fillRect(-.1,-.5,1001,133)
  c.fillStyle=tint(c,0,470,0,562,'#091a2800','#091a28');c.fillRect(-.1,470,1001,94)
  if(f.left<143){
    const edge=Math.max(143,-f.left*.55)
    c.fillStyle=tint(c,0,0,edge,0,'#091a28','#091a2800');c.fillRect(-1,-1,edge+1,565)
  }
  c.restore()
}

// The paper arrives from the lower right. Keep the folded plane and
// its shadow entirely above that path until the plane takes off.
export function layoutAt(t:number){
  const slide=1-ease(-.12,1.48,t)
  const page={x:682+349*slide,y:293+211*slide,angle:-.139+.145*slide}
  const take=ease(4.97,7.74,t)
  const plane={id:1,group:0,gold:false,z:2,fold:1,span:107+take*255,
    angle:keys(t,[[0,-2.72],[5.33,-2.72],[6.42,-2.35],[7.35,-1.37]]),
    x:566-148*take,y:25-399*take,pitch:.08+.42*take,bank:.77+.16*Math.sin(take*5)}
  return {page,take,plane}
}

export function funding(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?5.7:age,small=w/h<1.12
  const spread=(small?Math.max(680,w/h*903):Math.max(1168,w/h*604))/(1+.062*ease(1,6.3,t))
  const f=shot(w,h,684,277,spread,small?.5:.696,small?.616:.51)
  c.save();lens(c,f);worktop(c,a.walnut,f)
  const {page,take,plane}=layoutAt(t),fold=pulse(t,.63,.33)
  c.save()
  c.translate(page.x,page.y)
  c.rotate(page.angle)
  const n='#372c28'
  for(let i=5;i>=0;i--)paper(c,a.stock,-i*2.1,i*3.32,517,382,-.004*i,3+fold*5)
  type(c,'AI News Daily',0,-127,54,n,'bold Georgia','center',454)
  paint(c,'M-235 -116H235 M-235 -113H235 M-235 -80H235',null,1.23,n)
  type(c,'BUSINESS',-228,-91,16,ink,'600 Jet')
  type(c,'MAY 28, 2026',229,-91,16,ink,'600 Jet','right')
  type(c,'Anthropic',-230,-29,42,n,'bold Georgia','left',205)
  type(c,'raises',-230,13,39,n,'bold Georgia')
  type(c,'$65 billion',-230,63,45,n,'bold Georgia','left',204)
  c.drawImage(a.print,-6,-58,241,137)
  paint(c,'M-6 -58H235V79H-6Z',null,1.1,n)
  type(c,'Colossus 1',114,101,16,n,'italic Georgia','center')
  paint(c,'M-230 112H232 M-230 160H232',null,1.23,n)
  type(c,'VALUATION',-229,101,16,n,'600 Jet')
  type(c,'FEB',-229,144,18,n,'600 Jet')
  type(c,'$380B',-181,145,27,n,'bold Georgia')
  type(c,'MAY',61,144,18,n,'600 Jet')
  type(c,'$965B',109,145,27,n,'bold Georgia')
  c.save()
  c.beginPath();c.rect(-241,110,480*ease(2,4.66,t),60);c.clip()
  paint(c,'M-190 151Q-144 149 -96 151 M-68 138L33 138L21 130 M33 138L21 146 M100 151Q159 148 210 151',null,3.25,'#ad3e27')
  c.restore();c.restore()
  const view={w:1000,h:562.5,scale:1000,focal:1440,mobile:small}
  c.save();c.globalAlpha*=.34*(1-ease(4.98,6.37,t))
  const points=geometry(view,plane)
  c.beginPath()
  for(const j of [0,3,2,1,4,5,0])c.lineTo(points[j].x-4,points[j].y+13+500*take)
  c.fillStyle='#180e08';c.fill()
  c.restore();glider(c,view,plane)
  c.restore()
}
