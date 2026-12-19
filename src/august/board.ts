import {type C,type Point,ease,oval,paint,type,mix,tint,spot,TAU} from '../overture/paint.ts'
import {rand, sat} from '../stage/math.ts'
import {beat,cues,gameCount} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,dark,edge,filament,flare,lens,mint,plane,plate,view,zoom} from './stage.ts'

// Same mounted glass before, during and after the shutdown.
const project=plane([671,202],[865,118],[879,448],[678,444])
const centre=project(.52,.47)

function wallCam(w:number,h:number,t:number){
  const enter=ease(50.96,53.42,t),play=ease(57.29,60.55,t),go=ease(62.94,65.2,t)
  const f=view(w,h,...centre,640,351,.695,.51,.631)
  return zoom(f,...centre,.899+enter*.115+.136*play+1.92*go,w*(.51*(1-enter)-go*.155))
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
    const done=low?play:ease(59.01+delay*2.57,59.45+delay*2.57,t)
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

export const boards:Shot=(c,w,h,t,a,low)=>{
  const f=wallCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.arcade)
  const action=low?Number(t>=58):ease(57.65,61.65,t)
  const loss=(low?1:ease(53.36,54.76,t))*(1-action)
  c.fillStyle='rgba(4,14,30,'+(.114+.354*loss)+')'
  c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  racks(c,t,low)
  const neon=(low?Number(t>=58):ease(57.88,61.52,t))
  alpha(c,neon,()=>{
    c.globalCompositeOperation='screen'
    spot(c,752,275,207,238,'#82e3ee18','#5ae0d812','#45b2c400')
    spot(c,731,497,202,46,'#51ffe528','#5a8bfd14','#5a9ffe00')
  })
  // From the last solved tile to the lanes in the stadium.
  if(!low&&t>62.83){
    const travel=sat((t-62.83)/1.39)
    for(let i=0;i<5;i++){
      const [x,y]=project(.868,.188+.138*i)
      const p=(v:number):Point=>[x+v*550,y+.27*v*61+i*27*v*v]
      filament(c,p,0,travel,i%2?amber:cream,1.32)
      flare(c,...p(travel),23,cream,.76)
    }
  }
  c.restore()
}
