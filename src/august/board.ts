import {type C,type Point,ease,mix,oval,paint,type,tint,spot,TAU} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {reveal} from '../july/frame.ts'
import {bells,marbleLens} from '../windmill/geometry.ts'
import {glass} from '../march/marble.ts'
import {bellAt,position} from '../windmill/film.ts'
import {game} from '../windmill/draw.ts'
import {beat,cues,gameCount} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,edge,filament,flare,lens,mint,plane,plate,view,zoom,shot} from './stage.ts'

// Same mounted glass before, during and after the shutdown.
const project=plane([671,202],[865,118],[879,448],[678,444])
const centre=project(.52,.47)

function wallCam(w:number,h:number,t:number){
  const enter=ease(50.96,53.42,t),play=ease(57.29,60.02,t)
  const f=view(w,h,...centre,640,351,.695,.51,.631)
  const close=zoom(f,...centre,.899+enter*.115+.136*play,w*.51*(1-enter))
  if(t<=cues.zoom)return close
  const target=tray(w,h,cues.tray)
  const [x,y]=at(target,anchor.x,anchor.y)
  const match=shot(w,h,...node,target.width*.219,x/w,y/h)
  return dolly(close,match,...node,ease(cues.zoom,cues.tray,t))
}
export const boardCenter=(w:number,h:number,t:number)=>at(wallCam(w,h,t),...centre)
const paper=['#76d9cc','#d68149','#9ab0f2','#e7c67d','#e18083']
const tiles=Array.from({length:25},(_,i)=>{
  const r=Math.floor(i/5),k=i%5
  const maze=Array.from({length:5},(_,j)=>Math.min(4,Math.floor(rand(464*i+2653*j+762)*5)))
  const [x,y]=project((k+.5)/5*.936+.032,(r+.5)/5*.694+.118)
  const [u,v]=project((k+1.5)/5*.936+.032,(r+.5)/5*.694+.118)
  const [p,q]=project((k+.5)/5*.936+.032,(r+1.5)/5*.694+.118)
  return {x,y,u,v,p,q,r,k,maze,delay:(k+r)*beat*.36+.055*(r%2),ink:paper[(4*r+k+Math.floor(rand(1416*i)*13))%5]}
})

// The middle tile has a lit square in its third column. Match that
// square to the marble where July left it, even after a direct seek.
const anchor=marbleLens(position('august',0))
const node:Point=(()=>{
  const {x,y,p,q,maze}=tiles[12]
  const row=(maze[2]-2)*5.72/35
  return [x+row*(p-x),y+row*(q-y)]
})()

function info(c:C,text:string,u:number,v:number,em:number,color:string,limit:number){
  const [x,y]=project(u,v),[p,q]=project(u+.044,v),[i,j]=project(u,v+.044)
  c.save()
  c.transform((p-x)/8.76,(q-y)/8.76,(i-x)/11.54,(j-y)/11.54,x,y)
  type(c,text,0,0,em,color,'700 Jet','center',limit)
  c.restore()
}

function racks(c:C,t:number,low:boolean){
  const play=low?Number(t>=58):ease(57.76,58.45,t)
  const pause=low?1:ease(cues.pause-.14,cues.pause+.95,t)
  const level=low?183:gameCount(t)
  const ready=low?1:ease(58.03,58.7,t)
  const darken=low?1:ease(cues.pause,cues.pause+1.36,t)
  const pane=new Path2D()
  for(const [u,v] of [[.015,.015],[.975,.017],[.987,.97],[.023,.984]])pane.lineTo(...project(u,v))
  pane.closePath()
  c.save();c.clip(pane)
  paint(c,pane,tint(c,710,247,862,400,'#102331','#0b1520','#0d222b'))
  for(let i=0;i<146;i++){
    const v=i/146
    edge(c,project(0,v),project(1,v),.55,'#6398821c')
  }
  for(let i=0;i<tiles.length;i++){
    const {x,y,u,v,p,q,r,k,delay,ink,maze}=tiles[i]
    c.save();c.transform((u-x)/35,(v-y)/35,(p-x)/35,(q-y)/35,x,y)
    const speed=rand(313*i+11)+2.33
    const stop=low?1:ease(cues.pause+delay*.35,cues.pause+delay*.35+.45,t)
    const paused=(r!==4||k>1)&&i!==9
    const off=paused?stop:0
    const wake=low?play:ease(cues.return+.19+delay,cues.return+.55+delay,t)
    const motor=1-ease(0,.981,wake)
    box(c,-15.76,-15.76,31.52,31.52,2,'#06131d',.56,wake>.7?ink:'#354550')
    alpha(c,motor,()=>{
      const power=1-.81*off
      oval(c,0,0,11.8,11.8,tint(c,-11,0,11,0,'#17232c','#303f4a','#1a262f'),0,.78,'#586875')
      c.save()
      const spin=t-cues.pause-delay*.35
      const turn=paused&&spin>0?(1-Math.exp(-spin*4.2))/4.2:spin
      c.rotate(turn*speed*2.78+rand(i)*7)
      c.globalAlpha*=power
      for(let j=0;j<5;j++){
        c.rotate(TAU/5)
        paint(c,'M-.9 1Q-1 -9.6 6 -9.5Q13 -6.5 8 -1.4Q3.7 -4.1 .7 1.8Z',
          tint(c,0,-2,6,-8,'#263441','#627986','#9ab4bf'))
      }
      oval(c,0,0,3.68,3.68,'#13212b',0,.7,'#648190')
      c.restore()
      const shade=off>.68?'#9e7566':mint
      oval(c,-11.8,11.6,1.2,1.2,shade)
      spot(c,-11.8,11.6,4,4,shade+(off>.7?'35':'b9'),shade+'00')
    })
    const done=low?play:ease(58.42+delay*.94,58.81+delay*.94,t)
    if(wake>0)alpha(c,wake,()=>{
      const path=new Path2D()
      for(let j=0;j<5;j++){
        const cx=-11.44+j*5.72,cy=-11.44+maze[j]*5.72
        if(j)path.lineTo(cx,-11.44+maze[j-1]*5.72)
        path.lineTo(cx,cy)
        for(let l=0;l<5;l++){
          const light=l===maze[j]||j>0&&l>=Math.min(maze[j],maze[j-1])&&l<=Math.max(maze[j],maze[j-1])
          const on=done*5+.24>j
          c.fillStyle=light?(on?ink:'#6e7779'):((j+l+r)%3===0?'#243946':'#14222d')
          c.fillRect(cx-2.43,-13.87+l*5.72,4.86,4.86)
        }
      }
      if(done>0&&done<1){
        c.save();c.setLineDash([done*55,500]);paint(c,path,null,1.25,cream);c.restore()
      }
      spot(c,0,0,22,25,ink+(done>.87?'36':'12'),ink+'00')
      if(!low)flare(c,11.44,-11.44+maze[4]*5.72,18,cream,Math.sin(Math.PI*done)**2)
    })
    c.restore()
  }
  alpha(c,1-play,()=>{
    info(c,'MODEL TRAINING',.5,.094,12.4,'#adcac5',158)
    const label=darken>.45?'2 weeks':'Running'
    info(c,label,.5,.934,21.4,pause>.44?'#edd6bd':mint,164)
  })
  alpha(c,ready,()=>{
    info(c,'25 GAMES',.5,.094,12.5,mint,152)
    info(c,level+(level===1?' level':' levels'),.5,.934,21.7,level===183?amber:cream,166)
  })
  const tilt=project(.11,.9)[0]
  c.fillStyle=tint(c,tilt,219,845,294,'#cee7f414','#f3fcff01','#fcf9fc06')
  c.fillRect(661,50,250,500)
  c.restore()
}

function tray(w:number,h:number,t:number){
  const full=view(w,h,670,256,989,599,.685,.51,.609)
  const closer=view(w,h,622,204,638,381,.677,.496,.61)
  return dolly(full,closer,612,181,ease(cues.tray+.31,64.98,t))
}

export const boards:Shot=(c,w,h,t,a,low)=>{
  const f=wallCam(w,h,t)
  if(t>=cues.tray){
    game(c,tray(w,h,t),a,'august',t,low)
  }else{
    c.save();lens(c,f);plate(c,f,a.arcade)
    const action=low?Number(t>=58):ease(57.65,60.03,t)
    const loss=(low?1:ease(53.36,54.76,t))*(1-action)
    c.fillStyle='rgba(4,14,30,'+(.114+.354*loss)+')'
    c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
    racks(c,t,low)
    const neon=low?Number(t>=58):ease(57.88,60.02,t)
    alpha(c,neon,()=>{
      c.globalCompositeOperation='screen'
      spot(c,752,275,207,238,'#82e3ee18','#5ae0d812','#45b2c400')
      spot(c,731,497,202,46,'#51ffe528','#5a8bfd14','#5a9ffe00')
    })
    if(t>cues.zoom-.25){
      alpha(c,ease(cues.zoom-.25,cues.zoom+.26,t),()=>{
        c.translate(...node)
        c.scale(.219,.219)
        glass(c,0,14,0)
      })
    }
    c.restore()
  }
}

// Keep a single marble in view. As the camera approaches, let the light
// move out along the tracks from the red reflection in the glass.
export function fromGrid(c:C,layer:C,w:number,h:number,t:number,a:Parameters<Shot>[4]){
  const f=wallCam(w,h,t)
  const [x,y]=at(f,...node),ratio=ease(cues.zoom+.15,cues.tray,t)
  const end=tray(w,h,cues.tray)
  const size=f.width/.219
  const close=shot(w,h,anchor.x,anchor.y,size,x/w,y/h)
  const camera=dolly(close,end,anchor.x,anchor.y,ease(cues.tray-.26,cues.tray,t))
  game(layer,camera,a,'august',t)
  reveal(c,layer,x,y,ratio**1.54,.161)
  const r=anchor.r*w/size
  flare(c,x,y,6.7*r,amber,.86*Math.sin(ratio*Math.PI)**2)
}

// A bell struck in the upper left sends a wave across the board. The
// lines straighten into the lane markings under the runner’s feet.
export function ringOut(c:C,next:C,w:number,h:number,t:number){
  const f=tray(w,h,t)
  const [x,y]=at(f,bells[0][0],bells[0][1]-24)
  const k=w/f.width,age=t-bellAt
  const u=ease(.36,1.88,age)
  reveal(c,next,x,y,u**1.38,.17)
  const far=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
  const r=far*u**1.38*1.17
  if(age<0||age>1.88)return
  const level=ease(.04,.28,age)*(1-ease(1.13,1.66,age))
  alpha(c,level,()=>{
    const forward=ease(.64,1.63,age)
    const floor=h*(w/h<1.12?.827:.866)
    const scale=w/h<1.12?Math.min(w/480,h/638):Math.min(w/712,h/425)
    for(let i=0;i<5;i++){
      const radius=15*k+age*23*k+r*(.86+i*.024)+i*8*k
      const arc=(v:number):Point=>{
        const angle=-.42+v*3.08
        const lane=[-53,-34,-9,27,77][i]
        return [mix(x+radius*Math.cos(angle),w*(1.16-v*1.32),forward),
          mix(y+radius*Math.sin(angle),floor+lane*scale,forward)]
      }
      filament(c,arc,0,ease(.02,.61,age),i%2?amber:cream,Math.min(3,1.11*k))
    }
  })
}
