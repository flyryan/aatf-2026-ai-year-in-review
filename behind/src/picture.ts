// The frame at 8:55, step by step: the film's own record of how it paints this picture.
import {load} from './replay.ts'

export function picture(){
  const frame=document.getElementById('frame')!,rail=document.getElementById('rail') as HTMLInputElement,out=document.getElementById('step')!
  const canvas=document.getElementById('view') as HTMLCanvasElement,still=matchMedia('(prefers-reduced-motion:reduce)')
  const say=(n:number)=>n.toLocaleString('en-US')
  const begin=async()=>{
    let reel
    try{({reel}=await load('./tape/'))}catch(e){console.error(e);out.textContent='The steps didn’t load. Reload the page to try again.';return}
    const steps=reel.facts.steps;let queued=0,touched=false
    const show=()=>{
      queued=0;const q=Number(rail.value)/1000,n=q?reel.begun(q):0
      reel.show(q);canvas.style.opacity=String(Math.min(1,q/.03))
      out.textContent=n===0?'The empty sheet':n>=steps?`All ${say(steps)} steps`:`Step ${say(n)} of ${say(steps)}`
      rail.setAttribute('aria-valuetext',out.textContent);frame.style.setProperty('--q',String(q))
    }
    const to=(q:number)=>{rail.value=String(Math.round(Math.max(0,Math.min(1,q))*1000));queued||=requestAnimationFrame(show)}
    rail.disabled=false;show();frame.classList.add('ready')
    const stop=()=>{touched=true}
    rail.addEventListener('pointerdown',stop);rail.addEventListener('keydown',stop);rail.oninput=()=>{stop();queued||=requestAnimationFrame(show)}
    // The picture itself can be dragged as well. Up and down still scrolls the page.
    let from:{x:number,q:number}|undefined
    canvas.addEventListener('pointerdown',e=>{stop();from={x:e.clientX,q:Number(rail.value)/1000};canvas.setPointerCapture(e.pointerId)})
    canvas.addEventListener('pointermove',e=>{if(from)to(from.q+(e.clientX-from.x)/canvas.clientWidth)})
    canvas.addEventListener('pointerup',()=>{from=undefined});canvas.addEventListener('pointercancel',()=>{from=undefined})
    if(still.matches||scrollY>innerHeight*.5)return
    // Once, by itself: back to the empty sheet, a breath, and up again.
    const ease=(x:number)=>x*x*(3-2*x),back=1500,rest=350,up=3600
    let began=0
    const run=(now:number)=>{
      if(touched)return
      began||=now;const t=now-began-700
      if(t<0){requestAnimationFrame(run);return}
      to(t<back?1-ease(t/back):t<back+rest?0:ease(Math.min(1,(t-back-rest)/up)))
      if(t<back+rest+up)requestAnimationFrame(run)
    }
    requestAnimationFrame(run)
  }
  void begin()
}
