// Skunky's head as the painter left it, and the same head with what the film's own code adds.
import {head,type Gaze} from '../../src/overture/face.ts'
import type {Paints} from '../../src/overture/paint.ts'
import cel from '../../public/overture/head.webp?url'

const still=matchMedia('(prefers-reduced-motion:reduce)')
export function face(){
  const box=document.getElementById('face')!,canvas=box.querySelector('canvas')!,line=box.querySelector('input')!,c=canvas.getContext('2d')!
  const image=new Image();image.src=cel
  let side=0,ratio=1,near=false,look=-.2,down=.1,aimX=-.2,aimY=.1,blinkAt=2400,smile=.5
  const size=()=>{side=canvas.clientWidth;ratio=Math.min(devicePixelRatio||1,2);canvas.width=canvas.height=Math.round(side*ratio)}
  new ResizeObserver(()=>{size();if(!near)paint(0)}).observe(canvas)
  new IntersectionObserver(([e])=>{const was=near;near=e.isIntersecting;if(near&&!was)requestAnimationFrame(run)}).observe(canvas)
  addEventListener('pointermove',e=>{
    if(!near)return
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-r.width*.4)/innerWidth*2.4,y=(e.clientY-r.top-r.height*.55)/innerHeight*2
    aimX=Math.max(-1,Math.min(.9,x));aimY=Math.max(-.55,Math.min(1,y))
  },{passive:true})
  line.addEventListener('input',()=>{box.style.setProperty('--n',String(Number(line.value)/100));aimX=Number(line.value)/50-1;if(!near||still.matches)paint(0)})
  function paint(now:number){
    if(!image.complete||!image.naturalWidth||!side)return
    const cut=Number(line.value)/100*side,k=side/900,blink=now>blinkAt?Math.max(0,1-Math.abs(now-blinkAt-90)/90):0
    if(now>blinkAt+180)blinkAt=now+1800+2600*Math.abs(Math.sin(now))
    const gaze:Gaze={look,down,blink,wide:.15,glint:.35,smile,snap:0,quirk:.12}
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,side,side)
    c.save();c.beginPath();c.rect(0,0,cut,side);c.clip();c.translate(40*k,48*k);c.drawImage(image,0,0,820*k,820*k);c.restore()
    c.save();c.beginPath();c.rect(cut,0,side-cut,side);c.clip()
    // head() hangs him on his neck and draws him at .409 of the cel's own size.
    c.translate(40*k,48*k);c.scale(k/.409,k/.409);head(c,{head:image} as unknown as Paints,0,410*.409,768*.409,0,true,false,undefined,gaze);c.restore()
  }
  function run(now:number){
    if(!near)return
    look+=(aimX-look)*.12;down+=(aimY-down)*.12;smile+=((aimY<.2?.75:.35)-smile)*.05
    paint(now);if(!still.matches)requestAnimationFrame(run)
  }
  image.decode().then(()=>paint(0),()=>{})
}
