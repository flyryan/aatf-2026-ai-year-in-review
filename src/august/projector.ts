import {type C,type Point,TAU,type,ease,oval,paint,tint,spot,mix,pulse} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {sat} from '../stage/math.ts'
import waveform from '../../art/august/waveform.json' with {type:'json'}
import {cues} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,edge,flare,lens,plane,plate,portrait,view,zoom} from './stage.ts'

function filmCam(w:number,h:number,t:number){
  const entry=ease(24.78,27.44,t),exit=ease(30.58,32.87,t)
  const f=view(w,h,655,251,952,586,.665,.502,.611)
  return zoom(f,688,271,.91+.144*entry+.061*ease(27,30.5,t)+1.52*exit,-.087*w*exit)
}
export const hub=(w:number,h:number,t:number)=>at(filmCam(w,h,t),630,106)
export const cityCentre=(w:number,h:number,t:number)=>at(filmCam(w,h,t),685,267)
const glass=new Path2D('M503 238Q503 226 515 225L856 178Q868 177 870 192L877 341Q877 356 864 358L516 368Q503 368 503 357Z')
const sound=plane([501,401],[871,396],[873,429],[495,427])

function spool(c:C,x:number,y:number,r:number,t:number){
  c.save();c.translate(x,y);c.scale(r*.86,r)
  const move=Math.max(0,t-cues.edit)
  c.rotate(.077+move*1.78-.57*(1-Math.exp(-move*3.13)))
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    oval(c,.59,.02,.221,.212,'#40281e',0,.023,'#653c21')
    oval(c,.59,.02,.214,.201,'#1c1b24',0,.026,'#c48350')
    oval(c,.59,.035,.173,.168,'transparent',0,.017,'#463136')
  }
  c.restore()
}

let glider:Glider|undefined
export function loadReel(){
  glider??=new Glider(1,[[27.41,454,296,890],[28.46,593,245,663],[29.41,689,242,538],
    [30.31,775,213,844],[31.02,895,171,1004],[31.49,1040,117,1380]],61)
}

function soundhead(c:C,t:number,low:boolean){
  const lit=low?1:ease(26.2,26.59,t)
  const u=sat((t-26)/6)
  c.save()
  // These 300 bins come directly from the two music channels. Only
  // change which samples have played. Never rescale the transport clock.
  for(let j=0;j<150;j++){
    const p=(j+.5)/150
    const size=Math.max(waveform[j*2],waveform[j*2+1])/571
    const fill=p<u?amber:'#665745'
    edge(c,sound(p,.5-size),sound(p,.5+size),1.24,fill)
  }
  const [x,y]=sound(u,.5)
  edge(c,sound(u,0),sound(u,1),1.76,cream)
  flare(c,x,y,15,amber,.85*lit)
  c.restore()
}

export const editor:Shot=(c,w,h,t,a,low)=>{
  const f=filmCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.editor)
  spool(c,509.6,128.5,62,t);spool(c,630.4,105.5,66.1,t)
  soundhead(c,t,low)
  loadReel()
  const show=low?1:ease(cues.projector-.21,cues.projector+.48,t)
  alpha(c,show,()=>{
    c.clip(glass)
    const image=source(a.cloudport)
    const v=ease(27.29,31.7,t)
    const u=image.width/1000
    // Project the very same city we pass after the camera goes through
    // this screen. The island and glider occupy separate depth planes.
    c.save();c.transform(1,-.071,.018,1,497,197)
    const width=mix(293,232,v)
    c.drawImage(image,(468+54*v)*u,(160+41*v)*u,width*u,width*.61*u,0,0,386,220)
    c.restore()
    c.fillStyle='#ffecb52d';c.fillRect(491,164,401,228)
    const p=glider!.pose(t)
    if(p)drawGlider(c,p)
    c.save();c.globalCompositeOperation='screen'
    spot(c,770,230,68,64,'#fff3bd94','#ffaf4900');c.restore()
    for(let i=0;i<50;i++)edge(c,[490,188+i*4],[887,156+i*4],.56,'#1a192017')
  })
  alpha(c,low?0:pulse(t,cues.projector+.095,.225),()=>{
    c.save();c.clip(glass)
    spot(c,685,278,280,127,'#fff4d3f9','#fed26ec1','#df9a2e00')
    c.restore()
  })
  flare(c,637,345,16,'#ffda89',.81*pulse(t,cues.edit+.02,.15))
  c.restore()
}
