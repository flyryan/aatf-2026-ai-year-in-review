import {type C,type Point,TAU,paint,tint,oval,type,spot,ease,mix,pulse,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {mod,rand} from '../stage/math.ts'
import {consist,rail,signal,signalMount,bevel} from '../june/train.ts'
import {bridgeScale,riverPost,stopX} from '../june/framing.ts'
import {ramp} from '../june/timing.ts'
import type {JulyArt} from './art.ts'
import {amber,mint,stage,panorama,flare,lens,lamp,shot} from './frame.ts'
import {leave,results,signalAt,travel} from './timing.ts'

function river(c:C,w:number,h:number,t:number,a:JulyArt,dx:number,dy:number){
  const u=ease(.18,4.69,t)
  const f=stage(w,h,610+100*ease(1.57,8.62,t),198+12*u,520+149*u,302+164*u,.68,.416,.538)
  f.left-=dx*f.width/w
  f.top-=dy*f.width/w
  c.save();lens(c,f)
  panorama(c,a.waterfront,f,'#0c1a2e','#0e1a2e')
  const night=t+.72*ease(4,9,t)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<125;i++){
    const x=68+897*rand(38*i),y=248+95*rand(263*i)
    const a=.5+.5*Math.cos(night*(2.37+2.48*rand(i))*1.56+i)
    const dx=2.9*Math.sin(i+t)
    c.globalAlpha=.24*a
    oval(c,x+dx,y,2+11*rand(i-82)*a,.43,'#ffe6a1')
  }
  c.restore()
  for(const [x,y] of [[198,81],[837,114],[411,174],[124,178],[720,151]])lamp(c,x,y,t,x,2.7)
  for(let k=0;k<10;k++){
    const x=654+k*15.5,y=211-Math.sin(Math.PI*k/9)*2
    lamp(c,x,y,t,k,4+2*Math.sin(t+k))
  }
  c.restore()
}

function bridge(c:C,l:number,r:number,d:number){
  c.save()
  const edge='#101727'
  // All the stone, then all the dark bands, then the light edges: painted piece by piece, each would
  // cover the end of the last one's edge. Both halves of an arch come to its crown level, at one height.
  const pieces=(draw:()=>void)=>{for(let x=mod(-d,372)+Math.floor(l/372)*372-372;x<r+372;x+=372){c.save();c.translate(x,0);draw();c.restore()}}
  pieces(()=>paint(c,'M-22 50H394V96H372C278.3 96 196.4 154.9 200 320V2000H169V320Q169 95 0 96H-22Z',
    tint(c,0,56,0,283,'#422e31','#453436','#18192c'),3,edge))
  pieces(()=>paint(c,'M0 96C112 96 168.4 160.7 169 298M200 298C203.6 160.3 251.7 96 372 96',null,9,'#191e30'))
  pieces(()=>{
    paint(c,'M0 92C115.3 92 172.9 155.3 173 290M196 291C198.9 155.3 248.4 92 372 92',null,2.7,'#977663')
    paint(c,'M157 203H212L206 218H161Z','#302630',2,edge)
    for(let k=0;k<7;k++)oval(c,33+49*k,71,3,3,'#978368',0,1.6,edge)
  })
  c.fillStyle=tint(c,0,45,0,60,'#171729','#685353','#896c5e','#31293a')
  c.fillRect(l,44,r-l,17)
  c.restore()
}

function vapour(c:C,t:number){
  const d=travel(t)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<70;i++){
    const birth=leave-.17+rand(72*i+5)*5.93
    const age=t-birth,duration=.88+.67*rand(i+61)
    const p=age/duration
    if(p<=0||p>=1)continue
    const x=-107-(d-travel(birth))*.71-age*50+15*Math.sin(i+age)
    const y=-165-(64+53*rand(i+72))*Math.sqrt(age)+8*Math.cos(i*2+age*11)
    const size=18+68*p
    c.globalAlpha=.43*windowed(p,0,.12,.16,1)
    spot(c,x,y,size,size*.68,'#f5edda99','#ffeadd62','#e6e6ee00')
  }
  c.restore()
}

// Start on the same stretch of track where the engine stopped in June.
const gap=(riverPost.x-stopX)/bridgeScale
const mast=signalMount(gap,0,1,.989)
export function trainPose(w:number,h:number,t:number,from?:Point){
  const compact=w/h<1.12
  const d=travel(t),pull=ease(.28,4.24,t),board=ease(5.72,8.2,t)
  // Keep the brass finial clear of the player controls on wide phones.
  const fit=h*(.668-.11)/(64*mast.scale-mast.y)
  const mag=Math.min(w*(compact?.00148:.000947),compact?h*.00119:fit)
  const scale=mix(Math.min(mag*1.21,fit),mag,pull)-mag*.32*board
  // The signal is bolted to the bridge. The camera holds its ground
  // through the first wheel turn, then catches the locomotive.
  const nose=mix(w*(compact?.63:.67),w*(compact?.801:.827),pull)
    +scale*(.081*Math.min(863,d)+475*ramp(t-6.51,1.33))
  const line=h*((compact?.684:.668)+.079*pull+.139*board)
  const post={...mast,x:mast.x-d}
  // Pan the entire view through the monitor so the first visible red
  // light already belongs to the lens, even before the iris fills the frame.
  const weight=1-ease(0,1.11,t)
  const dx=from?(from[0]-nose-post.x*scale)*weight:0
  const dy=from?(from[1]-line-post.y*scale)*weight:0
  return {d,nose:nose+dx,line:line+dy,scale,post,dx,dy}
}

export function gantry(c:C,w:number,h:number,t:number){
  // The lower and upper braces cross the lens at different distances.
  for(const [at,d] of [[5.69,.029],[6.82,.062]]){
    const x=w*(.5-(t-at)*1.6),width=d*w
    // The brace leans: its foot comes into the picture before the post, and its head leaves after it.
    if(x< -width-.14*h||x>w+width+.36*h)continue
    c.save();c.translate(x,0)
    c.fillStyle=tint(c,-width,0,width,0,'#141a2600','#17202bdb','#131e29','#1f2a36','#24384700')
    c.fillRect(-width,-h,2*width,h*3)
    c.transform(1,0,-.49,1,0,h*.28)
    c.fillRect(-.66*width,-h,width*1.29,h*2)
    c.restore()
  }
}

export function express(c:C,w:number,h:number,t:number,a:JulyArt,pose=trainPose(w,h,t)){
  const {d,nose,line,scale,post,dx,dy}=pose
  river(c,w,h,t,a,dx,dy)
  const left=-nose/scale-78,right=(w-nose)/scale+78
  const danger=1-ease(signalAt-.095,signalAt+.105,t)
  c.save();c.translate(nose,line);c.scale(scale,scale)
  bridge(c,left,right,d)
  rail(c,left,right,-stopX/bridgeScale-d,false)
  // The lens, glow and pole all sit beyond the far rail. The engine
  // and every following carriage occlude them as they pass.
  if(post.x>=left-105)signal(c,post,danger)
  vapour(c,t)
  consist(c,a,d,left,right,danger)
  c.restore()
  gantry(c,w,h,t)
}

export const rows=[
  ['2025','Heuristics','Psyho'],
  ['2026','Heuristics','OpenAI'],
  ['2026','Algorithms','OpenAI']
] as const
function flaps(c:C,t:number){
  type(c,'AtCoder',160,171,52,'#fff2cb','900 Gotham','left')
  type(c,'Exhibitions',840,166,31,'#d0d5c6','600 Jet','right')
  paint(c,'M161 197H839',null,1.42,'#99744b')
  for(let i=0;i<rows.length;i++){
    const [yr,label,name]=rows[i],y=242+79*i
    const on=results[i]
    const u=ease(on-.06,on+.29,t)
    const color=i?mint:'#f5eacb'
    const body=i===0?'#c8cad1':amber
    type(c,yr,161,y+13,34,body,'600 Jet')
    type(c,label,275,y+13,38,'#fff9ec','700 Gotham','left',296)
    for(let k=0;k<6;k++){
      c.save();c.translate(617+37.5*k,y)
      const a=u===1?1:ease(on+.011*k,on+.217+.011*k,t)
      const slot=new Path2D();slot.roundRect(-17,-30,34,60,5)
      paint(c,slot,tint(c,0,-30,0,30,'#253442','#101924','#263746'),1.7,'#060f18')
      if(a>0){
        c.save()
        c.scale(1,Math.max(0,Math.cos((1-a)*Math.PI*.53)))
        type(c,name[k]??'',0,14,40,color,'600 Jet','center')
        c.restore()
      }
      paint(c,'M-16 0H16',null,1.3,'#131725b3')
      c.restore()
    }
    if(i&&u>0)flare(c,818,y,63,mint,.44*pulse(t,on+.27,.14))
  }
}

export function scoreboard(w:number,h:number,t:number){
  const small=w/h<1.12
  const x=w*(small?.5:.692),y=h*(small?.565:.386)
  const k=Math.min(w*(small?.001077:.000671),h*.001167)
  const enter=.5*(1-Math.cos(Math.PI*ease(6.59,7.94,t)))
  const approach=1-ease(6.4,8.16,t)
  const u=ease(13.095,14.91,t)
  const scale=k*Math.exp(u*Math.log(Math.max(w/734,h/356)/k))
  return {x:mix(x+w*approach,.5*w,u),y:mix(y+h*(.071*(1-enter)),h*.5,u),
    k:scale*(1-.3*approach),u}
}

export function departure(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const time=low?(t<7?4.16:12.67):t
  express(c,w,h,time,a)
  if(time<6.46)return
  const {x,y,k}=scoreboard(w,h,time)
  c.save();c.translate(x-500*k,y-281*k);c.scale(k,k)
  for(const axle of [201,799]){
    c.fillStyle=tint(c,axle-12,0,axle+12,0,...bevel)
    c.fillRect(axle-12,-1600,24,1707)
    paint(c,'M'+(axle-30)+' 20h60v51h-60Z','#293640',3,'#171827')
  }
  c.drawImage(source(a.marquee),0,0,1000,562.5)
  if(time<14.07){
    c.save();c.globalAlpha=1-ease(13.29,14.07,time)
    flaps(c,time);c.restore()
  }
  c.restore()
}

// The field appears inside the display before the camera passes through
// it. Keep the screen edges and its content on the same perspective.
export function broadcast(c:C,layer:C,w:number,h:number,t:number){
  const {x,y,k,u}=scoreboard(w,h,t)
  const width=748*k,height=367*k,zoom=Math.max(width/w,height/h)
  const z=mix(Math.min(1,zoom),1,u)
  c.save();c.beginPath();c.roundRect(x-width*.5,y-height*.5,width,height,12*k);c.clip()
  c.globalAlpha=ease(13.35,14.055,t)
  c.imageSmoothingQuality='high'
  c.drawImage(layer.canvas,x-w*z*.5,y-h*z*.5,w*z,h*z)
  c.restore()
}
