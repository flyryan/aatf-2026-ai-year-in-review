import {type C,sheet,spot,ease,tint,type as text,windowed,pulse,TAU} from '../overture/paint.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import {rand} from '../stage/math.ts'
import {fileCount} from './tracery.ts'

const word='Proved.'
const family='900 Gotham'
const em=336,mid=830
export type Impression={px:Float32Array,py:Float32Array,emWidth:number,emTop:number}
// Place the same 175,187 lights inside the drawn contours of the word.
// Sample the real film font, so the dots match the final ink on every
// device, including browsers with different text rasterizers.
export const positionInWord=(index:number)=>(index*65371)%fileCount
export function impression(){
  const c=sheet(mid*2,em)
  c.font='900 '+em+'px Gotham';c.textAlign='center'
  const m=c.measureText(word)
  const asc=m.actualBoundingBoxAscent
  const baseline=(em+asc)*.5
  c.fillText(word,mid,baseline)
  const pixels=c.getImageData(0,0,mid*2,em).data
  const filled=new Int32Array(pixels.length/4)
  let count=0
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>96)filled[count++]=i>>>2
  const px=new Float32Array(fileCount),py=new Float32Array(fileCount)
  for(let i=0;i<fileCount;i++){
    const n=filled[Math.floor(i*count/fileCount)],j=positionInWord(i)
    px[j]=((n%(mid*2))+.5-mid)/em
    py[j]=(Math.floor(n/(mid*2))+.5-em*.5)/em
  }
  return {px,py,emWidth:m.width/em,emTop:asc/em}
}

export function lockup(v:View,t:number,m:Impression){
  const {w,h,portrait:p}=v
  const s=Math.min(h*.317,w*(p?.84:.676)/m.emWidth)*(1+.025*(t-100))
  const x=w*.5,y=h*(p?.521:.523)
  const top=y-s*m.emTop*.5
  const bottom=y+s*m.emTop*.5
  return {x,y,s,top,bottom,width:s*m.emWidth}
}

export function afterimage(c:C,v:View,t:number){
  const {w,h}=v
  const shadow=windowed(t,97.85,98.82,103.66,104.92)
  const close=ease(97.15,98.14,t)
  const r=Math.min(w,h)
  const x=.5*w,y=.5*h
  const bloom=pulse(t,97.91,.294)
  c.save()
  c.translate(x,y)
  const k=v.portrait?1.16:.73
  c.scale(1,k)
  const g=c.createRadialGradient(0,0,.13*r,0,0,Math.max(w*.63,k*h*.45))
  g.addColorStop(0,'#030e20fa')
  g.addColorStop(.38,'#06122cf3')
  g.addColorStop(.61,'#071936ce')
  g.addColorStop(.93,'#0225484a')
  g.addColorStop(1,'#30292634')
  dissolve(c,shadow,()=>{
    c.fillStyle=g;c.fillRect(-x,-h,w,2*h)
  })
  c.globalCompositeOperation='screen'
  dissolve(c,bloom,()=>{
    halo(c,0,0,1.26*r,1.3*r)
    halo(c,0,0,w*1.06,r*.105)
    halo(c,0,0,r*.081,h)
    halo(c,0,0,.46*r,.46*r,'white')
  })
  if(t>98.05&&t<105.34){
    const grow=windowed(t,98.05,99.8,104.28,105.34)
    const t0=t-99.53
    for(let i=0;i<931;i++){
      const a=TAU*rand(i*99)-.03*t0,ds=rand(i*319),spread=rand(271*i)
      const d=r*(.26+spread*.84+.089*t0*ds)
      const dx=d*Math.cos(a),dy=d*Math.sin(a)
      const hot=Math.cos(i*328+t*3.8)**4
      const l=1+.105*r*(.01+ds**8)
      c.globalAlpha=grow*(.19+.63*hot)*(.21+.68*spread)
      if(l>2.3){
        halo(c,dx,dy,.71*l,.71*l,i%3?'gold':'white')
        if(i%3===1)sparkle(c,dx,dy,l*.412,t*.21)
      }else{
        c.fillStyle=i%5?'#ffec99':'#bce8ff'
        c.fillRect(dx,dy,l,l)
      }
    }
    dissolve(c,.37*grow,()=>{
      halo(c,0,0,w*.821,r*.37,'cyan')
      halo(c,0,r*.16,w*.643,21)
    })
  }
  if(t>97.75&&t<99.94){
    const shift=ease(97.75,99.95,t)
    for(let i=0;i<319;i++){
      const a=TAU*rand(972*i)+.16*shift,z=shift-.074*rand(i*787)
      if(z<0)continue
      const d=(1-(1-z)**4)*r*(.27+1.11*rand(i*302))
      const dx=d*Math.cos(a),dy=d*Math.sin(a)
      const width=.34+1.84*rand(i*35)
      const ratio=1-.47*(1-shift)**3
      c.globalAlpha=close*(1-shift)*(.25+.73*rand(i*49))
      line(c,[dx*ratio,dy*ratio],[dx,dy],width,'#ffe79c')
      if(i%4===0)sparkle(c,dx,dy,width*7,a)
    }
  }
  c.restore()
}

function gold(c:C,v:View,t:number,m:Impression){
  const {x,s,top,bottom,width,y}=lockup(v,t,m)
  const shimmer=ease(99.77,102.57,t)
  const xh=x+width*(shimmer-.5)*1.15
  const xi=s*.266
  c.font='900 '+s+'px Gotham'
  c.textAlign='center';c.textBaseline='alphabetic'
  const edge=tint(c,x,top,x,bottom,'#ffffcf','#fce298','#9b5929','#c17630','#fffbb3')
  const fill=tint(c,x,top,x,bottom,'#fffeda','#ffe183','#fac05d','#fdce67','#ffecb5')
  const burn=tint(c,xh-xi,y+xi*.38,xh+xi,y-xi*.38,'#ffcc3400','#ffe38922','#ffffd5e8','#ffe79826','#ffefba00')
  c.lineJoin='round'
  c.lineWidth=.032*s
  c.strokeStyle='#462114'
  c.strokeText(word,x,bottom+.009*s)
  c.lineWidth=.018*s
  c.strokeStyle=edge;c.strokeText(word,x,bottom)
  c.fillStyle=fill;c.fillText(word,x,bottom)
  c.fillStyle=burn;c.fillText(word,x,bottom)
}
// Leave the window unobstructed for a few frames before we go through it.
export const headingShade=98.192,clearTitle=104.27
export const inkAt=(t:number)=>windowed(t,98.31,98.849,103.642,clearTitle)
export function verdict(c:C,v:View,t:number,m:Impression){
  const {w,h,portrait:p}=v
  const stay=inkAt(t)
  const {x,y,s,top,bottom}=lockup(v,t,m)
  c.save()
  const size=Math.min(p?w*.078:w*.047,h*.076),lineH=size*1.096
  const above=top-size*.688
  const title=p?['The Riemann','hypothesis']:['The Riemann hypothesis']
  const below=bottom+size*1.147
  const label=p?['One of seven','Millennium Prize Problems']:['One of seven Millennium Prize Problems']
  const add=(word:string,at:number,sz:number,font:string,ink:string)=>{
    text(c,word,w/2,at+sz*.092,sz,'#05111cce',font,'center',w*.884)
    text(c,word,w/2,at,sz,ink,font,'center',w*.884)
  }
  // Only the small heading needs separation from the circling dust.
  // This falloff follows the type block as the camera moves forward.
  dissolve(c,windowed(t,headingShade,98.66,99.19,99.96),()=>{
    const midline=above-size*(p?.944:.366)
    spot(c,x,midline,Math.min(w*.634,size*12),size*(p?2.24:1.47),
      '#031127e0','#04122ec7','#061e3b82','#03142b00')
  })
  dissolve(c,stay,()=>{
    for(const [i,word] of title.entries())add(word,above+lineH*(i-title.length+1),size,'700 Gotham','#fff6e4')
  })
  dissolve(c,ease(99.53,100.19,t)*stay,()=>gold(c,v,t,m))
  dissolve(c,ease(100.04,100.76,t)*stay,()=>{
    for(const [i,word] of label.entries())add(word,below+lineH*.636*i,size*(p?.622:.604),'600 Jet','#fff3d3')
  })
  c.globalCompositeOperation='screen'
  dissolve(c,stay,()=>{
    for(let i=0;i<122;i++){
      const k=(6891*i)%fileCount
      const amp=pulse(t,99.51+(m.px[k]/m.emWidth+.5)*2.68+.39*rand(79*i),.192)
      if(amp<.073)continue
      const u=x+m.px[k]*s,z=y+m.py[k]*s
      c.globalAlpha=amp*.73*stay
      const r=s*(.04+rand(i*591)*.14)
      halo(c,u,z,r,r)
      if(i%4===1)sparkle(c,u,z,r,t*.31)
    }
  })
  c.restore()
}
