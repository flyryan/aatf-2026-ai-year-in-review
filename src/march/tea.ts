import {type C, type Paints, TAU, ease, mix, pulse, windowed, tint, paint, oval, spot, type as lettering} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {brew,prepareBrew} from './teaBrew.ts'

type Surface=HTMLImageElement|ImageBitmap|HTMLCanvasElement
const textures=new WeakMap<HTMLImageElement,ImageBitmap>()
const distant=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
const onDesk=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
const tabletop=new WeakMap<Surface,HTMLCanvasElement>()

function defocus(image:HTMLImageElement,width:number){
  if(distant.has(image))return
  const surface=document.createElement('canvas')
  surface.width=width;surface.height=Math.round(width*image.height/image.width)
  const c=surface.getContext('2d',{willReadFrequently:true})!
  c.imageSmoothingQuality='high'
  c.filter='blur(.7px)'
  c.drawImage(image,0,0,surface.width,surface.height)
  distant.set(image,surface)
}

function wood(im:Surface){
  if(tabletop.has(im))return
  const surface=document.createElement('canvas')
  surface.width=Math.min(im.width,1050)
  surface.height=Math.ceil(surface.width*.45)
  const c=surface.getContext('2d',{willReadFrequently:true})!
  // Project the foreground boards toward the viewer. Scaling this strip
  // straight down would introduce an elbow in the grain below the saucer.
  const {width:w,height:h}=surface
  c.drawImage(im,0,.864*im.height,im.width,.136*im.height,0,0,w,h)
  const pixels=c.getImageData(0,0,w,h),data=pixels.data
  // Sample toward the far edge in place. One readback for the entire
  // tabletop avoids hundreds of separate texture transfers in WebKit.
  for(let y=0;y<h;y++){
    const k=1/(1+2.18*y/h)
    for(let x=0;x<w-1;x++){
      const u=(w-1)*(1-k)+x*k
      const i=Math.floor(u),a=4*(y*w+i),b=4*(y*w+x)
      for(let j=0;j<3;j++)data[b+j]=mix(data[a+j],data[a+j+4],u-i)
    }
  }
  c.putImageData(pixels,0,0)
  tabletop.set(im,surface)
}

export async function prepareTea(kitchen:HTMLImageElement,specs:HTMLImageElement,cup:HTMLImageElement){
  prepareBrew()
  defocus(kitchen,620)
  defocus(cup,204)
  // Bake a separate half-size texture for the distant desk. The closeup
  // in the glasses needs the original image at its full resolution.
  if(!onDesk.has(cup)){
    const small=document.createElement('canvas')
    small.width=cup.width/2;small.height=cup.height/2
    const q=small.getContext('2d',{willReadFrequently:true})!
    q.imageSmoothingQuality='high'
    q.drawImage(cup,0,0,small.width,small.height)
    onDesk.set(cup,small)
  }
  if(typeof createImageBitmap==='function')await Promise.all([kitchen,specs,cup].map(async image=>{
    if(textures.has(image))return
    try{
      const bitmap=await createImageBitmap(image)
      textures.set(image,bitmap)
    }catch{ /* Fall back to drawing the decoded WebP. */ }
  }))
  wood(textures.get(kitchen)??kitchen)
  wood(distant.get(kitchen)!)
}

// A second shot can keep the saucer, tag and steam together. The origin is
// the water surface, width is the red ceramic body excluding its handle.
export function drawTeaCup(c:C,cup:HTMLImageElement,x:number,y:number,width:number,t:number){
  // Keep the wide shot's texture independent of the magnified lens.
  // Chromium can reuse a different mip level after a jump to the closeup.
  brew(c,onDesk.get(cup)??cup,x,y,width,t+9,2.66+t)
}

const left=new Path2D('M115 353 C108 290 139 271 199 262 C259 251 328 246 380 263 C430 279 447 307 432 364 L410 443 Q399 508 299 515 Q194 531 155 490 Q126 459 115 353Z')
const right=new Path2D('M552 314 Q543 254 625 230 C673 214 779 198 840 218 Q898 235 879 371 C867 447 844 464 791 478 C685 504 603 479 588 412 Q570 368 552 314Z')
const lenses=new Path2D()
lenses.addPath(left);lenses.addPath(right)

function backdrop(c:C,im:Surface,top:number,bottom:number,tall:boolean){
  const f=im.height/562.5
  c.drawImage(im,0,0,1000,562.5)
  // The upper cabinets and foreground tabletop can extend independently
  // on tall screens. Keep the kettle and the table edge at their real size.
  if(top<0)c.drawImage(im,0,0,im.width,83*f,0,top,1000,83-top)
  if(bottom>562.5){
    const near=tall&&tabletop.get(im)
    if(near)c.drawImage(near,0,486,1000,Math.max(450,bottom-486))
    else c.drawImage(im,0,486*f,im.width,im.height-486*f,0,486,1000,bottom-486)
  }
  if(top< -40){
    c.fillStyle=tint(c,0,top,0,140,'#10212fde','#23243652','#53362300')
    c.fillRect(0,top,1000,140-top)
  }
  if(bottom>600){
    c.fillStyle=tint(c,0,491,0,bottom,'#361c1100','#27161aa9')
    c.fillRect(0,491,1000,bottom-491)
  }
}

function sunlight(c:C,t:number){
  spot(c,759,180,296,315,'#fff4b245','#ffe67a21','#ffcd5400')
  for(let i=0;i<24;i++){
    const j=i*8
    const x=488+rand(j)*490+t*(rand(j+1)*3-1.5)
    const y=20+rand(j+2)*352+Math.cos(.88*t+i)*4-t*(1+rand(j+3)*2)
    const size=.38+.95*rand(j+4)
    const k=.5+.5*Math.sin(1.48*t+i)
    oval(c,x,y,size,size,'rgba(255,249,193,'+(.12+.44*k)+')')
  }
}

function ask(c:C,t:number,phone:boolean){
  const alpha=windowed(t,2.15,2.335,5.55,5.74)
  if(alpha<.006)return
  c.save()
  c.globalAlpha*=alpha
  // Both lenses are visible on a wide screen. In portrait the wearer is
  // already looking through the right lens, so place the voice above the cup.
  c.clip(phone?right:left)
  if(phone){
    c.fillStyle=tint(c,0,231,0,358,'#0a2033e8','#0b1f32eb','#0e2538e8','#14223400')
    c.fillRect(540,190,355,170)
  }else{
    c.fillStyle=tint(c,0,234,0,593,'#0c2136ad','#0a2034eb','#0c2338e1','#10223900')
    c.fillRect(100,210,350,335)
  }
  c.translate(phone?713:275,(phone?282:390)+4*(1-alpha))
  // The cadence is a reminder spoken through the glasses, not a replica
  // of the manufacturer's display. Keep the whole question on screen.
  const age=t-2.15
  const words=pulse(age,.23,.17)+pulse(age,.52,.11)+pulse(age,.84,.16)+pulse(age,1.21,.11)+pulse(age,1.52,.18)+pulse(age,1.93,.18)
  const heights=[3,6,10,7,13,8,10,5,2]
  const tone='#ffd17b'
  for(let i=0;i<heights.length;i++){
    const h=heights[i]*(.61+.72*words*(.65+.35*Math.sin(24*t-i*2.42)))
    const x=(i-4)*5.7,y=phone?-33:-44
    c.beginPath();c.moveTo(x,y-h);c.lineTo(x,y+h)
    c.lineWidth=3.1;c.lineCap='round';c.strokeStyle=tone;c.stroke()
  }
  const size=phone?23.5:26
  lettering(c,'Have you added',0,0,size,'#fff7e3','700 Gotham','center',246)
  lettering(c,'the tea bag?',0,size*1.18,size,'#fff7e3','700 Gotham','center',238)
  c.restore()
}

function reflections(c:C,t:number,phone:boolean,velocity:number){
  c.save();c.clip(lenses)
  c.fillStyle=tint(c,0,200,0,530,'#c6e8fd3c','#96cfef0a','#28526616')
  c.fillRect(96,190,802,350)
  // Reflections travel in the opposite direction to the turning frame.
  c.translate(14*Math.cos(t*1.35)+109*velocity,0)
  for(const x of [145,584]){
    c.save();c.translate(x,0)
    paint(c,'M-31 439 L49 193 L113 187 L4 427Z M18 431 L120 181 L137 180 L29 415Z',
      tint(c,0,197,0,437,'#f1fbff4e','#d6ebfa1f','#fff9e900'))
    c.restore()
  }
  c.restore()
  ask(c,t,phone)
}

function indicator(c:C,t:number){
  const lit=windowed(t,1.96,2.18,4.64,5.35)
  if(lit){
    const breath=lit*(.78+.22*Math.cos((t-2.21)*TAU*1.43))
    c.save();c.globalAlpha*=breath
    spot(c,900,227,22,22,'#ffd769d9','#ffc56966','#ffd18400')
    oval(c,900,227,5.2,5.2,'#fff9cf')
    c.restore()
  }
}

export function drawTea(c:C,w:number,h:number,t:number,reduced:boolean,_p:Paints,
                        kitchen:HTMLImageElement,specs:HTMLImageElement,cup:HTMLImageElement){
  const aspect=w/h,phone=aspect<1.12
  // Three still compositions preserve the timing of the prompt and dip.
  const time=reduced?(t<2.15?1.95:t<6.34?3.69:8.75):t
  const raise=ease(-.23,1.625,time)
  const approach=ease(5.55,6.22,time)
  const push=ease(5.22,6.47,time)
  const settle=ease(7.18,9.23,time)
  const wide=ease(1.775,2.62,aspect)
  const lift=1-raise
  const frame=phone?Math.max(w/504,Math.min(w/420,h/498)):w*.001045
  const base=phone?Math.max(w*.00193,frame*.812):w*.001013
  const optic=1+.027*(1-approach)
  const close=phone?Math.min(w*.00371,h*.00224):Math.max(w*.00120,Math.min(w*.001927,h*.00317))
  const s=mix(base*(1+.019*ease(-1,4.91,time)),close*(1-.143*settle),push)
  const ax=mix(w*(phone?.46:.709),w*(phone?.432:.657)-w*.028*settle,push)
  const horizon=phone?mix(.617,.665,ease(.42,.89,aspect)):.598-.048*wide
  const ay=mix(h*horizon,
    h*((phone?.592:.465)+.054*settle),push)+s*4*lift
  const x=Math.min(704*s,Math.max(ax,w-289*s))
  const y=ay+Math.sin(time*1.37)*s
  const sharp=textures.get(kitchen)??kitchen
  const mug=textures.get(cup)??cup
  // Fix the height of the cabinet and tabletop extensions for the whole
  // shot, including the closest framing as the glasses reach the face.
  const top=326-Math.max(h*horizon/base,h*.65/(close*.857))
  const bottom=341+Math.max(h*(1-horizon)/base,h*.536/(close*.857))
  const width=phone?128:136
  const room=(plate:Surface,scale:number,vessel:Surface=mug)=>{
    c.save()
    c.translate(x,y);c.scale(scale,scale);c.translate(-707,-335)
    backdrop(c,plate,top,bottom,aspect<.83)
    sunlight(c,time)
    brew(c,vessel,707,335,width,time,time-6.34,456*y/(s*width))
    c.restore()
  }
  if(approach===1){room(sharp,s);return}

  room(distant.get(kitchen)??sharp,s,distant.get(cup)??mug)
  c.save()
  c.fillStyle='#12264121';c.fillRect(0,0,w,h)
  const wobble=3.47*Math.sin(2.15*time)+3.8*pulse(time,1.74,.285)
  const a=-.079*lift+.014*pulse(time,1.62,.31)+.006*Math.sin(1.607*time)
  const fx=mix(x+(6*lift+2.12*Math.sin(time*1.65))*frame,w*.535,approach)
  const fy=mix(y+.636*h*lift-frame*wobble,h*.5,approach)
  const zoom=frame*(1+.017*lift)/(1-.884*approach)
  const tm=c.getTransform()
  c.translate(fx,fy);c.rotate(a);c.scale(zoom,zoom)
  c.translate(-706,-mix(phone?370:335,350,approach))
  c.save();c.clip(lenses);c.setTransform(tm)
  room(sharp,s*optic)
  c.restore()
  c.save();c.globalAlpha*=1-approach
  reflections(c,time,phone,lift-approach)
  c.restore()
  c.drawImage(textures.get(specs)??specs,0,0,1000,562.5)
  indicator(c,time)
  c.restore()
}
