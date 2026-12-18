import {may} from './timing.ts'
import {windowed} from '../overture/paint.ts'
import {benchCamera} from './compass.ts'
import {mx,my,spacing,tiltAt} from './pins.ts'

// This control lives outside the canvas. It can never burn a prompt into
// the film export, or overwrite the time-based angle after Play resumes.
export function instrument(canvas:HTMLCanvasElement,redraw:(t:number,low:boolean)=>void){
  const slider=document.querySelector<HTMLInputElement>('#angle')
  const invite=document.querySelector<HTMLButtonElement>('#tiltInvite')
  const caption=document.querySelector<HTMLOutputElement>('#tilt output')
  const label=document.getElementById('tilt')
  const grip=document.getElementById('pinGrip')
  if(!slider||!invite||!caption||!label||!grip)return
  let clock=0,low=false,unit=1
  let manual:number|undefined,drag:{id:number,x:number,start:number}|undefined
  slider.oninput=()=>{
    if(!clock||label.hidden)return
    manual=slider.valueAsNumber
    redraw(clock,low)
  }
  slider.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))e.stopPropagation()
  }
  invite.onclick=e=>{
    if(!clock||document.body.dataset.state!=='playing')return
    document.getElementById('play')?.click()
    if(e.detail===0)queueMicrotask(()=>slider.focus({preventScroll:true}))
  }
  // The hit area follows the projected brass rail. Horizontal motion moves
  // the row by the same distance as the pointer, up to its mechanical stop.
  grip.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||manual===undefined)return
    grip.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,start:Math.sin(manual*Math.PI/180)}
  }
  grip.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const shift=drag.start+(e.clientX-drag.x)/unit
    manual=Math.round(Math.asin(Math.max(0,Math.min(.5,shift)))*1800/Math.PI)/10
    redraw(clock,low)
  }
  grip.onlostpointercapture=()=>{drag=undefined}
  // A pause changes the controls without changing the film timestamp.
  const observer=new MutationObserver(()=>{if(clock)redraw(clock,low)})
  observer.observe(document.body,{attributes:true,attributeFilter:['data-state']})
  return (monthTime:number,reduced:boolean)=>{
    const t=monthTime-may.compass
    const show=t>=6.08&&t<13.98
    if(!clock&&!show)return
    const paused=show&&document.body.dataset.state==='paused'
    const prompt=show&&document.body.dataset.state==='playing'
    if(invite.hidden===prompt)invite.hidden=!prompt
    if(prompt)invite.style.opacity=String(reduced?1:windowed(t,6.08,6.52,13.45,13.98))
    if(label.hidden===paused)label.hidden=grip.hidden=!paused
    if(!paused||clock!==t){manual=undefined;drag=undefined}
    clock=show?t:0
    low=reduced
    if(!paused)return
    manual??=low?(t<10.05?0:30):Math.round(tiltAt(t)*10)/10
    const pairs=manual===30?9:7
    const {width:w,height:h,clientWidth,clientHeight}=canvas
    const {frame:f}=benchCamera(w,h,t)
    const scale=clientWidth/f.width
    const r=manual*Math.PI/180
    unit=scale*spacing
    const centerX=(mx-f.left)*scale+unit*Math.sin(r)
    const centerY=((my-f.top)+spacing*(.5-Math.cos(r)))*clientHeight*w/(f.width*h)
    const radius=Math.max(22,unit*.22)
    grip.style.left=(centerX-unit-radius)+'px'
    grip.style.top=(centerY-radius)+'px'
    grip.style.width=(unit+radius)*2+'px'
    grip.style.height=radius*2+'px'
    slider.value=String(manual)
    slider.setAttribute('aria-valuetext',manual+' degrees, '+pairs+' pairs one unit apart')
    caption.textContent=manual+'°'
    return manual
  }
}
