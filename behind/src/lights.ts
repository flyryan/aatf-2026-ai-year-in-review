// The last scene: the proof's 175,187 files as lights, with the film's own code and camera.
// Scrolling is the clock.
import {Lights,aisle} from '../../src/riemann/lightfield.ts'
import {view} from '../../src/riemann/light.ts'

export function lights(){
  const section=document.getElementById('lights')!,canvas=section.querySelector('canvas')!,c=canvas.getContext('2d')!
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  let field:Lights|undefined,near=false,wide=0,tall=0,ratio=1,at=0
  const size=()=>{wide=canvas.clientWidth;tall=canvas.clientHeight;ratio=Math.min(devicePixelRatio||1,2,1600/wide);canvas.width=Math.round(wide*ratio);canvas.height=Math.round(tall*ratio)}
  const goal=()=>{const r=section.getBoundingClientRect();return still.matches?.8:Math.max(0,Math.min(1,-r.top/Math.max(1,r.height-innerHeight)))}
  function draw(now:number){
    if(!near)return
    at+=(goal()-at)*.09
    // From the first wave of light to the rose window, with a slow breath at the end of the way.
    const t=74.6+17.2*at+(still.matches?0:.25*Math.sin(now/2600)),v=view(canvas.width,canvas.height)
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#03080f';c.fillRect(0,0,canvas.width,canvas.height)
    c.setTransform(v.q,0,0,v.q,0,0);field!.draw(c as never,v,t,aisle(v,t))
    if(!still.matches)requestAnimationFrame(draw)
  }
  new ResizeObserver(()=>{size();if(near&&still.matches)draw(0)}).observe(canvas)
  new IntersectionObserver(([e])=>{
    const was=near;near=e.isIntersecting;if(!near||was)return
    field??=new Lights();at=goal();requestAnimationFrame(draw)
  },{rootMargin:'40% 0px'}).observe(section)
}
