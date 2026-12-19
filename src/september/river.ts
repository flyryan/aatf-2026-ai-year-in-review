import {type C,tint,ease,sheet} from '../overture/paint.ts'
import {travel} from './camera.ts'
import {type Art} from './art.ts'
import {layer,plate,source,edge,rand,star,portrait,type Frame} from './stage.ts'
import {horizon,pier,quay,axis,riverScale,riverRow,riverRun} from './thames.ts'

// Project the water into the same camera as the far bank. March through
// *screen* rows so no strips vanish near the horizon or stretch into large
// facets beside the boat. The first row is exactly the scale of the quay.
function surface(c:C,im:HTMLImageElement,run:number,far:number,t:number,descent:number,bottom:number){
  const start=horizon+(quay-horizon)*far,art=source(im)
  const res=art.width/1000,limit=art.height/res
  const step=1.78+descent*1.25
  const last=horizon+(limit-4-horizon)*riverScale(limit-4,run)
  const depth=Math.max(descent*5.45,(bottom+4-start)/(last-start)-1)
  const sample=(v:number)=>riverRow(start+(v-start)/(1+depth),run)
  for(let y=start;y<bottom+4;y+=step){
    const u=sample(y),v=Math.min(limit,sample(y+step+.55))
    if(u>=limit)break
    const k=riverScale(sample(y+.5*step),run)*(1+ease(0,179,y-start)*descent*.817)
    const bob=(1.3*Math.sin(y*1.92+t*2.3)+1.65*Math.sin(y*.55+t*3.41))*ease(start,start+25,y)
    const height=Math.max(1.45,(v-u)*res)
    const top=Math.min(art.height-height,(u+v)*.5*res-height*.5)
    c.drawImage(art,0,top,art.width,height,axis*(1-k)+bob,y,1000*k,step+.55)
  }
  c.fillStyle=tint(c,0,0,107,0,'#172438','#17243800')
  c.fillRect(-1030,start,1137,308)
  // Sunshine is a reflection, but the individual wavelets that carry
  // it travel past the camera, including when the pier leaves the shot.
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<325;i++){
    const d=rand(i*9),v=382+166*rand(14*i),k=riverScale(v,run)
    if(k<=0)continue
    const y=horizon+(v-horizon)*k
    if(y>567||y<=horizon)continue
    const x=axis+(616-axis+(d-.5)*(27+2*(v-377)))*k+3*Math.sin(i*61+t)
    const b=(.53+.43*Math.sin(t*5+57*i))*(1-ease(494,566,y))
    const r=(y-horizon)/156
    c.globalAlpha=b
    edge(c,[x,y],[x+.61+27*r*rand(i*15),y],.47+1.71*r,'#ffe596d6')
    if(i%6===0&&b>.73)star(c,x,y,r*b*5.14)
  }
  c.restore()
}

// Reflect each face about its own sloping edge. Even when the river is
// moving, the darkest strip of the reflection touches the foundation.
const stones=[[151,451,251,451],[251,451,338,444],[338,444,487,421],[963,449,1000,471]]
function mirror(c:C,im:HTMLImageElement){
  for(const [x,y,u,v] of stones){
    const m=(v-y)/(u-x)
    c.save()
    c.translate(x,y)
    c.transform(1,m,0,1,0,0)
    c.beginPath();c.rect(-.3,-3,u-x+.65,128);c.clip()
    c.fillStyle=tint(c,0,-.6,0,102,'#241c23c1','#231e2a45','#23273500')
    c.fillRect(-1,-2,u-x+2,115)
    c.save();c.globalAlpha=.164
    c.transform(1,.49*m,-.088,-.49,0,0)
    layer(c,im,-x,-y,1000,0,0)
    c.restore()
    for(let i=1;i<41;i++){
      const r=rand(x+i)
      const b=1+56*r*r,dx=(u-x)*rand(i*13)+2.94*Math.sin(i)
      edge(c,[dx,b],[dx+4+b*.29,b],.5+r,r>.6?'#fff0c23b':'#09192552')
    }
    c.restore()
  }
  c.globalCompositeOperation='destination-in'
  c.fillStyle=tint(c,0,439,0,540,'#fff','#ffffff8c','#ffffff00')
  c.fillRect(105,415,440,154)
  c.fillStyle=tint(c,468,0,487,0,'#fff','#ffffff60','#ffffff00')
  c.fillRect(106,415,440,154)
}
let reflected:HTMLCanvasElement|undefined, waves:C|undefined
function pierShadow(c:C,im:HTMLImageElement,t:number){
  if(!reflected){
    const temp=sheet(800,278)
    temp.scale(2,2);temp.translate(-118,-414)
    mirror(temp,im)
    reflected=temp.canvas
  }
  const ripples=waves??=sheet(800,278)
  ripples.clearRect(0,0,800,278)
  for(let v=0;v<129;v+=1.5){
    const speed=t*3.73
    const dx=(.93+v*.09)*(Math.sin(v*1.784+speed)+Math.cos(v*.873-speed)*.93)
    ripples.drawImage(reflected,0,v*2,800,3,Math.round(dx*2),v*2,800,3)
  }
  c.drawImage(ripples.canvas,118,414,400,139)
}

export const wake=(t:number)=>178*ease(7.51,8.98,t)
export function river(c:C,f:Frame,t:number,a:Art){
  const run=riverRun(t)
  const far=riverScale(quay,run)
  const tall=portrait(f.w,f.h)
  const k=tall?Math.max(1.22,f.width*f.h/f.w/725):1.132
  const x=travel(t,[[2.61,717],[3.9,685],[5.65,657],[7.32,660],[10.93,716]])
  const descent=travel(t,[[2.94,1.2],[3.16,1],[3.64,.38],[4.02,.057],[4.36,0]])
  const y=travel(t,[[2.61,370],[4.1,358],[5.86,336],[7.51,334],[10.97,431]])+wake(t)-(581-.81*f.top)*descent
  c.save();c.translate(x,y);c.scale(k,k);c.translate(-axis,-horizon)
  c.save()
  c.translate(axis,horizon);c.scale(far,far);c.translate(-axis,-horizon)
  plate(c,{...f,left:-900,top:-860,width:3200},a.river,'#172438')
  c.restore()
  const bottom=horizon+(f.top+f.width*f.h/f.w-y)/k
  surface(c,a.river,run,far,t,descent,bottom)
  if(run<.787){
    const near=riverScale(pier,run)
    c.save();c.translate(axis,horizon);c.scale(near,near);c.translate(-axis,-horizon)
    pierShadow(c,a.vires,t)
    layer(c,a.vires,0,0,1000,0,0)
    c.restore()
  }
  // Keep the feather at the screen edge during the tilt. It must never
  // travel upwards with the near bank.
  c.translate(0,Math.max(0,bottom-562)*(tall?1-ease(4.25,5.09,t):1))
  c.fillStyle=tint(c,0,477,0,562,'#17243800','#17243854','#172438')
  c.fillRect(-940,477,3200,86)
  c.fillStyle='#172438'
  c.fillRect(-940,562,3200,800)
  c.restore()
}
