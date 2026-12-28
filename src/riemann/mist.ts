import {finish} from '../overture/steps.ts'
import {type C,ease,sheet,tint} from '../overture/paint.ts'
import {painted} from '../overture/kept.ts'
import {type Art} from './art.ts'
import {type View,dissolve} from './light.ts'
import {type Flight} from './causeway.ts'
import {rand} from '../stage/math.ts'

export type Vapor={x:number,y:number,north:number,width:number,style:number,tilt:number,late:number}
// The first bank sits just beyond the crown of the causeway. Pass
// through its layers in depth as the airship joins the formation. The middle
// ones leave a lane, so that the city's spire stays in sight.
export const banks:Vapor[]=[]
for(const [x,y,north,width,id] of [
  [-33,47,573,112,0],[60,51,607,101,1],[-6,55,621,51,0],
  [72,78,647,72,1],[-27,89,660,84,0],[-4,87,667,43,1],
  [48,93,686,39,0],[-14,106.36,678,41.7,1],[64,109,694,29,0],[35,99,701,40,0],[-68,84,736,117,1],[109,113,758,112,1],
  [-60,104,799,119,0],[-89,117,887,148,1],[222,96,918,196,1],
  [-287,88,1014,257,0],[207,54,1024,211,0],[-181,46,1098,156,1],
  [366,85,1139,168,1],[-237,47,1364,163,0],
  // Between the climbing camera and two towers that would show as splinters.
  [143,86,903,96,0],[-72,73,704,82,0]
]){
  for(let k=0;k<3;k++){
    // This one stood half behind the round garden, and only a cut scrap of it showed.
    if(north===1024&&k===1)continue
    const f=north+537*k
    const size=width*(k===0?1:.392+.42*rand(f*5))
    banks.push({
      x:x+(k===0?0:width*(rand(f*13)-.5)*.739),y:y+(k===0?0:width*(rand(f*73)-.87)*.086),
      north:north+(k===0?0:width*(rand(f*31)-.5)*.292),width:size,
      style:k===0?id:k%2,tilt:(rand(f*877)-.5)*.219,late:.31*rand(f*211)
    })
  }
}
banks.sort((a,b)=>b.north-a.north)

// A bank doesn't fade in. It billows up from its thickest parts, and what has
// formed hides whatever stands behind it.
export const misty=133.65
export const swelling=1.2
export const grown=(p:Vapor,t:number)=>ease(misty+p.late,misty+p.late+swelling,t)

// How thick a bank is at every point of its painting. It ends in round billows,
// never along the painting's own edge. The two kinds of bank are red and green
// here; the shader reads the same picture.
export const relief={w:144,h:91,most:1.6}
// Round puffs of about one size, one in each square.
function puffs(n:number,m:number,seed:number){
  const at=Array.from({length:n*m},(_,i)=>[i%n+.16+.68*rand(i*3.7+seed),Math.floor(i/n)+.16+.68*rand(i*5.3+seed*1.7)])
  return (u:number,v:number)=>{
    const x=u*n,y=v*m,a=Math.floor(x),b=Math.floor(y)
    let near=.74
    for(let j=Math.max(0,b-1);j<=Math.min(m-1,b+1);j++)for(let i=Math.max(0,a-1);i<=Math.min(n-1,a+1);i++){
      const [p,q]=at[j*n+i]
      near=Math.min(near,(p-x)**2+(q-y)**2)
    }
    return 1-near/.74
  }
}
let billows:Uint8Array<ArrayBuffer>|undefined
export function* gathering():Generator<void>{
  if(billows)return
  const {w,h,most}=relief,made=new Uint8Array(w*h*4)
  for(let id=0;id<2;id++){
    const large=puffs(6,4,id*41+7),small=puffs(13,8,id*59+3)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!x&&y%64===0)yield
      const u=(x+.5)/w,v=(y+.5)/h
      const out=(Math.abs(2*u-1)**2.3+Math.abs(2*v-.92)**2.3)**(1/2.3)
      const k=Math.min(1,Math.max(0,(.87-out)*1.75))
      const edge=.6*(large(u,v)-.62)+.24*(small(u,v)-.62)
      made[4*(y*w+x)+id]=Math.round(255/most*Math.min(most,Math.max(0,k+edge*ease(.02,.3,k))))
    }
  }
  billows=made
}
export function bodies(){finish(gathering());return billows!}
// The two places in the painting the banks are cut from.
export const cuttings=[[0,.079,.46,.665],[.493,.212,.458,.665]] as const
export const warmth=['#ffe4a043','#ffd2976a','#f0a76328','#f3ddcf31']
// Thickness at which a formed bank starts to show, and at which it is solid.
export const veil=.17,solid=.45
export const shape={left:.476,top:.139,tall:.6295}

// The last metres. Up here a bank lies in front of the birds, who are painted
// after the city: it goes over from the city's picture to this one.
export const beside=7.15,handover=8.6,ahead=10
// Close to the lens a bank is an even, bright mist: no light and shadow to
// flicker while the camera flies through it.
export const mist={colour:'#f8d5b3',most:.74,near:10,far:50}

let painting:Art[string]
const cloudlets=painted(name=>{
  const close=name.endsWith('close'),id=parseInt(name),input=painting,c=sheet(880,554),[u,v,w,h]=cuttings[id]
  c.drawImage(input,u*input.width,v*input.height,input.width*w,input.height*h,0,0,880,554)
  c.globalCompositeOperation='source-atop'
  c.fillStyle=tint(c,0,3,0,554,...warmth)
  c.fillRect(0,0,880,554)
  if(close){c.globalAlpha=mist.most;c.fillStyle=mist.colour;c.fillRect(0,0,880,554);c.globalAlpha=1}
  c.globalCompositeOperation='destination-in'
  const {w:wide,h:tall,most}=relief,body=bodies()
  const mask=sheet(wide,tall),pixels=mask.createImageData(wide,tall)
  for(let i=0;i<wide*tall;i++)pixels.data[4*i+3]=255*ease(veil,solid,body[4*i+id]/255*most)
  mask.putImageData(pixels,0,0)
  c.drawImage(mask.canvas,0,0,880,554)
  return c.canvas
})
export function bank(a:Art,id:number,close:boolean){
  painting=a.highcloud
  return cloudlets(id+(close?'close':''))
}
// The banks beside the camera, and all of them where there is no WebGL.
export function clouds(c:C,v:View,t:number,g:Flight,a:Art,front:boolean){
  if(t<misty)return
  for(const puff of banks){
    const {x,y,north,width,style,tilt}=puff
    const j=puff.x*.145
    const p=g.world([x+.56*Math.sin(j+t*.17),y+.382*Math.cos(t*.3+j),-north])
    if(front?p.z<=1.34||p.z>=ahead:p.z<=beside)continue
    const w=g.f*width/p.z,h=w*shape.tall
    const xi=w*shape.left
    if(p.x+xi<-.14*w||p.x-xi>v.w+.14*w||p.y>v.h+.24*h||p.y+h<0)continue
    const near=front?ease(1.38,handover,p.z)*(1-ease(handover,ahead,p.z)):ease(beside,handover,p.z)
    dissolve(c,near*grown(puff,t),()=>{
      c.translate(p.x,p.y)
      c.rotate(g.bank+tilt)
      if(x>0)c.scale(-1,1)
      c.drawImage(bank(a,style,front),-xi,-shape.top*h,w,h)
    })
  }
}
