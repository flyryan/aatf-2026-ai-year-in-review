import {type C,ease,oval,paint,spot,tint} from '../overture/paint.ts'
import {type Frame,lens} from '../march/camera.ts'
import {rand} from '../stage/math.ts'
import {bottom,passingPier,surround,dust} from './camera.ts'
import {type JuneArt} from './art.ts'
import {railway} from './desk.ts'
import {platformCamera,engineView,horizon,stopY,stopNose,bridgeScale,riverPost,lantern,exit,scale} from './framing.ts'
import {board} from './board.ts'
import {consist,rail,signal} from './train.ts'
import {cues,departDistance,stationDistance} from './timing.ts'

function platform(c:C,a:JuneArt,f:Frame,t:number){
  c.save();lens(c,f)
  const parallax=(f.left+58)*.346
  surround(c,a.concourse,f,-425+parallax,-182,1743,747)
  c.fillStyle=tint(c,0,346,0,536,'#0c1c2600','#17202fc9','#19151b')
  c.fillRect(f.left-2,346,f.width+4,191)
  // The illuminated time board is fixed to the far platform.
  c.fillStyle=tint(c,0,503,0,558,'#93734c','#413633','#151722')
  c.fillRect(f.left-1,503,f.width+2,53)
  c.fillStyle='#dbba80';c.fillRect(f.left-2,509,f.width+3,2)
  for(let i=-10;i<14;i++){
    const x=120*i-11
    paint(c,'M'+x+' 504l-40 33',null,1.85,'#1e181dc9')
  }
  spot(c,688,392,398,226,'#120f16b9','#1d131800')
  c.save();c.translate(689,91)
  board(c,t)
  c.restore()
  spot(c,703,105,345,215,'#ffc88020','#ffc98000')
  dust(c,f,t,31)
  c.restore()
}

// After passing the jamb we still see the same locomotive at the same
// point in the wheel cycle. The camera levels out and finds the platform.
function concourse(c:C,w:number,h:number,t:number,a:JuneArt){
  const f=platformCamera(w,h,t)
  platform(c,a,f,t)
  const {x,y,mag,shear}=engineView(f,t)
  const l=-x/mag-84,r=(w-x)/mag+84
  const travel=departDistance(t)
  c.save();c.transform(mag,mag*shear,0,mag,x,y)
  c.fillStyle=tint(c,0,57,0,402,'#191d29','#122334','#0c1924')
  c.fillRect(l,0,r-l,h/mag+64)
  rail(c,l,r,-travel-exit/scale,false)
  c.fillStyle='#776859';c.fillRect(l,50,r-l,4)
  consist(c,a,travel,l,r)
  c.restore()
}

function viaduct(c:C,f:Frame){
  const y=stopY-43,l=f.left-2,span=f.width+4
  c.fillStyle=tint(c,0,y,0,y+251,'#19232c','#142739','#0c1624')
  c.fillRect(l,y,span,Math.max(0,bottom(f)-y+1))
  const edge='#111720'
  for(let x=-1260;x<1910;x+=126){
    if(x+176<l||x>l+span)continue
    c.save();c.translate(x,y)
    paint(c,'M-6 0V-57H3V0 M0 67L126 167L134 151L12 62 M112 66L1 150V171L134 76',tint(c,0,0,0,160,'#324153','#263344','#151a23'),2,edge)
    for(const v of [66,166]){
      c.fillStyle='#39404a';c.fillRect(-5,v-6,13,12)
      oval(c,1.5,v,3,3,'#262430',0,1,edge)
      oval(c,1,v-1,1.6,1.3,'#ffd49767')
    }
    c.restore()
  }
  for(const v of [-57,-41,-17,24,58,153]){
    const d=v>0?13:4
    c.fillStyle=tint(c,0,y+v,0,y+v+d,'#d8aa69','#443737','#152232')
    c.fillRect(l,y+v,span,d)
  }
}

function vapour(c:C,x:number,y:number,t:number){
  // Water vapour leaves the wheels at the brake cue. Eddies slow down
  // and rise even after the locomotive comes to a complete stop.
  if(t<cues.brake)return
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<58;i++){
    const birth=cues.brake+rand(i+57)*3.31
    const life=1.49+rand(i+211)*2.08,u=(t-birth)/life
    if(u<0||u>=1)continue
    const cx=stopNose(birth)-45-rand(i+24)*256+(x-stopNose(birth))*(1-u)*.56-59*u*u
    const cy=y-10-(42+91*rand(i+35))*u*u+Math.sin(9*u+i)*11
    const r=7+(33+rand(i+8)*41)*u
    c.globalAlpha=.46*ease(0,.23,u)*(1-ease(.3,1,u))
    spot(c,cx,cy,r*1.34,r,'#d7e3e0b4','#abc1cf53','#bad1d700')
  }
  c.restore()
}

function river(c:C,w:number,h:number,t:number,a:JuneArt){
  const f=horizon(w,h,t),red=lantern(t)
  c.save();lens(c,f)
  const x=stopNose(t)
  const px=f.left*.466-426
  surround(c,a.river,f,px,-31,1556,666,'#152134','#13212a')
  const dark=ease(25.52,29.9,t)
  c.save()
  c.fillStyle=tint(c,0,-130,0,421,'#071e34','#0e243596','#191731')
  c.globalAlpha=.13+.66*dark;c.fillRect(f.left-2,f.top-1,f.width+3,bottom(f)-f.top+2)
  c.restore()
  // The reflected skyline breaks into narrow moving ripples.
  c.save()
  for(let i=0;i<71;i++){
    const v=294+103*rand(i*51)
    const u=px+(157+1219*rand(i+9))+8*Math.sin(.81*t+i)
    c.globalAlpha=(.3+.16*Math.sin(t*1.22+i))*(1-.74*dark)
    oval(c,u,v,2+11*rand(i*31),.68,'#ffdfaa')
  }
  c.restore()
  viaduct(c,f)
  const l=(f.left-x)/bridgeScale-110,r=l+f.width/bridgeScale+220
  c.save();c.translate(x,stopY);c.scale(bridgeScale,bridgeScale)
  rail(c,l,r,-x/bridgeScale,false)
  c.restore()
  signal(c,riverPost,red)
  c.save()
  c.globalCompositeOperation='screen';c.globalAlpha=red
  spot(c,riverPost.x,riverPost.foot+10,89,24,'#fe391785','#ed280c00')
  spot(c,riverPost.x,riverPost.y,119,119,'#fc531622','#b9310a00')
  c.restore()
  c.save();c.translate(x,stopY);c.scale(bridgeScale,bridgeScale)
  consist(c,a,-stationDistance(t),l,r,red)
  c.restore()
  vapour(c,x,stopY,t)
  c.restore()
}

export function station(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low){
    if(t<11)railway(c,w,h,t<3.6?2.39:5.02,true,a)
    else if(t<24)concourse(c,w,h,t<17.65?14.62:19.16,a)
    else river(c,w,h,t<25.54?25.34:30.05,a)
    return
  }
  if(t<9){
    passingPier(c,w,h,(t-6.75)/1.62,()=>railway(c,w,h,t,false,a),()=>concourse(c,w,h,t,a))
    return
  }
  passingPier(c,w,h,(t-22.42)/1.82,()=>concourse(c,w,h,t,a),()=>river(c,w,h,t,a))
}
