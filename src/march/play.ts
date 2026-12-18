import {finale} from '../overture/stream.ts'
import {shot} from './camera.ts'
import {modelBoard} from './harbor.ts'
import {fromMoves,solvedAt,remember,type Move,type Action} from './turn.ts'
import {cx,cy,pointAt} from './route.ts'
import {type March} from './reel.ts'

const id=(name:string)=>document.getElementById(name)!
const dialog=id('playroom') as HTMLDialogElement
const tray=id('water')
const marble=id('launch') as HTMLButtonElement
const pivot=id('rotate') as HTMLButtonElement
const output=id('playStatus')
const now=()=>performance.now()/1000

// Short wood and tine sounds, synthesized only in the untimed game.
// They follow the same five pitches as the bridge in the film score.
class Chimes{
  private context?:AudioContext
  private voices=new Set<AudioBufferSourceNode>()
  note(hz:number,duration:number,gain:number,delay=0){
    if(id('sound').getAttribute('aria-label')!=='Mute'||!window.AudioContext)return
    try{
      const c=this.context??=new AudioContext()
      if(c.state==='suspended')void c.resume().catch(()=>{})
      const clip=c.createBuffer(1,Math.ceil(duration*c.sampleRate),c.sampleRate)
      const samples=clip.getChannelData(0)
      for(let i=0;i<samples.length;i++){
        const u=i/c.sampleRate,a=u*hz*Math.PI*2
        samples[i]=Math.min(u*550,1)*gain*Math.exp(-7*i/samples.length)*
          (Math.sin(a)+.36*Math.sin(a*2.01)+.19*Math.sin(a*4.18))
      }
      const voice=c.createBufferSource()
      voice.buffer=clip;voice.connect(c.destination)
      this.voices.add(voice)
      voice.onended=()=>{this.voices.delete(voice);voice.disconnect()}
      voice.start(c.currentTime+delay)
    }catch{/* User audio preferences or browser limits can leave the board silent. */}
  }
  clear(){
    for(const voice of this.voices)voice.stop()
    this.voices.clear()
  }
}

export function prepareGame({plaster,board}:March['playset']){
  finale([plaster,board])
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})!
  canvas.setAttribute('aria-hidden','true')
  const audio=new Chimes()
  const stacked=matchMedia('(max-aspect-ratio:28/25)')
  let frame=0,start=0,pausedAt=0,low=false,finished=false
  let moves:Move[]=[]
  function position(button:HTMLElement,x:number,y:number,diameter:number){
    button.style.left=x+'%'
    button.style.top=y+'%'
    button.style.width=diameter+'%'
  }
  function paint(){
    const t=now()-start
    const w=canvas.width,h=canvas.height,r=w/h
    const mobile=stacked.matches
    const view=mobile?shot(w,h,665,265,Math.max(669,r*975),.5,.554):
      shot(w,h,665,265,Math.max(1008,r*590),.662,.496)
    const x=(a:number)=>100*(a-view.left)/view.width
    const y=(b:number)=>100*(b-view.top)*r/view.width
    const pose=fromMoves(moves,t,low)
    const [bx,by]=pointAt(pose.travel)
    modelBoard(c,view,pose,plaster,board)
    position(pivot,x(cx),y(cy),15100/view.width)
    position(marble,x(bx),y(by-14),5800/view.width)
    const won=moves.length===2&&(low||t>=solvedAt(moves))
    if(won&&!finished){
      finished=true;remember(moves)
      output.textContent='You started the windmill in two moves.'
      dialog.classList.add('solved')
    }else if(!finished&&moves.length===1){
      const stop=moves[0].action==='release'
      if(low||t-moves[0].at>=(stop?1.68:.9)){
        const phrase=stop?'The marble stopped at the gap.':'The bridge lines up with the track.'
        if(output.textContent!==phrase)output.textContent=phrase
      }
    }
    if(dialog.open&&!document.hidden&&!low&&t<Math.max(5.2,moves.length===2?solvedAt(moves)+4:(moves[0]?.at??0)+2.3)){
      frame=requestAnimationFrame(paint)
    }
  }
  function refresh(){
    cancelAnimationFrame(frame)
    if(!dialog.open)return
    const d=Math.min(devicePixelRatio,2,1920/Math.max(tray.clientWidth,tray.clientHeight))
    canvas.width=Math.max(1,Math.round(tray.clientWidth*d))
    canvas.height=Math.max(1,Math.round(tray.clientHeight*d))
    paint()
  }
  function reset(){
    audio.clear()
    dialog.classList.remove('solved','motion')
    finished=false;moves=[];start=now();pausedAt=0
    for(const btn of [pivot,marble]){
      btn.removeAttribute('aria-disabled')
      btn.removeAttribute('tabindex')
    }
    output.textContent='Use the bridge and marble to start the windmill.'
    refresh()
    if(!low)dialog.classList.add('motion')
  }
  function move(action:Action){
    if(!dialog.open||moves.some(m=>m.action===action))return
    const t=now()-start
    const button=action==='turn'?pivot:marble
    button.setAttribute('aria-disabled','true')
    button.tabIndex=-1
    if(action==='turn'){
      for(let n=1;n<=10;n++){
        const delay=.9*Math.acos(1-2*n/11)/Math.PI
        audio.note(490+n*15,.055,.044,low?0.007*n:delay)
      }
      audio.note(244,.23,.076,low?.085:.9)
    }else audio.note(329.63,.46,.075)
    moves.push({action,at:t})
    if(moves.length===2){
      const delay=low?.13:solvedAt(moves)-t-2.65
      const times=[0,1.06,1.41,2.12,2.65]
      ;[293.66,329.63,369.99,440,587.33].forEach((hz,i)=>{
        audio.note(hz,i===4?2.36:1.12,.073,delay+times[i]*(low?.21:1))
      })
      output.textContent='The marble is on its way to the windmill.'
    }else output.textContent=action==='turn'?'The bridge is turning.':'The marble is rolling.'
    if(button.matches(':focus-visible')){
      const target=moves.length===2?id('resetGame'):action==='turn'?marble:pivot
      target.focus({preventScroll:true})
    }
    cancelAnimationFrame(frame);paint()
  }
  pivot.onclick=()=>move('turn')
  marble.onclick=()=>move('release')
  id('resetGame').onclick=()=>{
    const keyboard=id('resetGame').matches(':focus-visible')
    reset()
    if(keyboard)pivot.focus({preventScroll:true})
  }
  id('returnFilm').onclick=()=>dialog.close()
  id('challenge').onclick=()=>{
    low=id('reduce').getAttribute('aria-pressed')==='true'
    tray.prepend(canvas)
    dialog.showModal();reset()
  }
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  dialog.addEventListener('close',()=>{
    audio.clear();cancelAnimationFrame(frame)
    canvas.remove();pausedAt=0
    id('challenge').focus({preventScroll:true})
  })
  window.addEventListener('resize',refresh)
  document.addEventListener('visibilitychange',()=>{
    if(!dialog.open)return
    if(document.hidden){pausedAt=now();audio.clear();cancelAnimationFrame(frame)}
    else if(pausedAt){start+=now()-pausedAt;pausedAt=0;refresh()}
  })
}
