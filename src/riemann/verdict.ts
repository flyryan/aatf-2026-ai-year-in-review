import {type C,spot,ease,mix,windowed,pulse,TAU} from '../overture/paint.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import {rand} from '../stage/math.ts'
import {aisle} from './lightfield.ts'
import {constellation,particleSize,eye,span,flyThrough,rosettePan,type Impression} from './inscription.ts'
import type {Cel} from './art.ts'
import {windowGlass} from './rosette.ts'

export {lockup,positionInWord} from './inscription.ts'

const stars=Array.from({length:416},(_,i)=>({
  a:TAU*rand(i*99),dist:rand(271*i),size:rand(319*i)**8,phase:328*i
}))
export function afterimage(c:C,v:View,t:number){
  const {w,h}=v,r=Math.min(w,h)
  const x=.5*w+rosettePan(v,t),y=.5*h
  const bloom=pulse(t,97.91,.294)
  const shadow=windowed(t,97.85,98.83,103.65,104.23)
  c.save()
  c.translate(x,y)
  // The window goes blue behind the lettering. Keep its circular plan
  // and the shafts of light on either side of the inscription visible.
  dissolve(c,shadow,()=>{
    const g=c.createRadialGradient(0,0,0,0,0,Math.hypot(w,h)*.6)
    g.addColorStop(0,'#020d23f7')
    g.addColorStop(.15,'#02132fee')
    g.addColorStop(.42,'#031c429e')
    g.addColorStop(.78,'#021536b8')
    g.addColorStop(1,'#061636da')
    c.fillStyle=g;c.fillRect(-x,-y,w,h)
    spot(c,w/2-x,0,w*.92,Math.min(.39*w,.437*h),'#020a20f1','#041331ec','#05153386','#01102900')
  })
  c.globalCompositeOperation='screen'
  dissolve(c,bloom,()=>{
    halo(c,0,0,1.26*r,1.3*r)
    halo(c,0,0,w*1.06,r*.105)
    halo(c,0,0,r*.081,h)
    halo(c,0,0,.46*r,.46*r,'white')
  })
  if(t>98.05&&t<104.51){
    const age=t-99.53
    const reach=1+.026*age+.56*ease(103,104.6,t)
    const grow=windowed(t,98.05,99.7,103.75,104.51)
    for(const s of stars){
      const a=s.a-.019*age
      const d=r*(.12+s.dist*1.13)*reach
      const dx=d*Math.cos(a),dy=d*Math.sin(a)
      const hot=Math.cos(s.phase+t*2.39)**4
      const l=1+r*.024*s.size
      c.globalAlpha=grow*(.15+.64*hot)*(.34+.69*s.dist)
      if(l>3){
        halo(c,dx,dy,1.7*l,1.7*l,s.phase%3?'gold':'white')
        sparkle(c,dx,dy,l*.53,t*.07)
      }else{
        c.fillStyle=s.phase%5?'#ffec99':'#bce8ff'
        c.fillRect(dx,dy,l,l)
      }
    }
  }
  if(t>97.75&&t<99.94){
    const shift=ease(97.75,99.95,t)
    for(let i=0;i<184;i++){
      const a=TAU*rand(972*i)+.16*shift,z=shift-.074*rand(i*787)
      if(z<0)continue
      const d=(1-(1-z)**4)*r*(.27+1.11*rand(i*302))
      const dx=d*Math.cos(a),dy=d*Math.sin(a)
      const width=.34+1.84*rand(i*35)
      const ratio=1-.47*(1-shift)**3
      c.globalAlpha=(1-shift)*(.25+.73*rand(i*49))
      line(c,[dx*ratio,dy*ratio],[dx,dy],width,'#ffe79c')
      if(i%4===0)sparkle(c,dx,dy,width*7,a)
    }
  }
  c.restore()
}

// The choir sustains while the letters catch a second reflection.
// The O opens directly onto the rose window as the camera moves forward.
export const headingShade=97.49,clearTitle=104.27
export const inkAt=(t:number)=>windowed(t,98.31,98.849,103.642,clearTitle)
type Rose={glass:Cel,radius:number}
function lens(c:C,v:View,t:number,r:number,source:Rose){
  const d=r*1.006
  const reveal=ease(99.27,99.92,t)*(1-ease(104.18,104.262,t))
  const light=pulse(t,100.94,.53)
  const depth=ease(103.24,104.18,t)
  const levels=windowGlass(source.glass)
  const glass=levels.findLast(p=>p.width>=d*2*v.q)??levels[0]
  c.save()
  c.globalAlpha=reveal
  c.beginPath();c.arc(0,0,r,0,TAU)
  c.save();c.clip();c.drawImage(glass,-d,-d,2*d,2*d);c.restore()
  c.lineWidth=.031*r;c.strokeStyle='#ffe9b7';c.stroke()
  c.globalCompositeOperation='screen'
  dissolve(c,.62+.35*light,()=>{
    halo(c,0,0,r*2.56,r*2.56)
    halo(c,0,0,r*3.7,r*.067,'white')
    halo(c,0,0,r*.079,r*3.84,'gold')
    halo(c,0,0,r*.63,r*.63,'white')
    sparkle(c,0,0,r*(.57+.58*light))
  })
  dissolve(c,.33*depth,()=>{
    halo(c,0,0,r*1.71,r*1.71)
    halo(c,0,0,r*.17,r*2.63)
    halo(c,0,0,r*3.3,r*.054,'white')
  })
  c.restore()
}

const light=['#af5621','#d37026','#ed9235','#ffac45','#ffc660','#ffdc7a','#ffefac','#fff6d0','#fffdf2','#ffffff']
export function verdict(c:C,v:View,t:number,m:Impression,source?:Rose){
  const {x,y,k,r}=flyThrough(v,t,source?.radius??v.w)
  const age=t-99.79
  const enter=ease(97.67,98.37,t)
  if(enter<=0)return
  const rows=v.portrait?21:32
  const motion=constellation(m,rows)
  const cam=aisle(v,Math.min(t,98.11))
  const {seed,xyz}=m.stars
  const paths=light.map(()=>new Path2D())
  const wave=(t-99.74)/(102.711-99.74)
  const step=100/rows,burst=ease(103.39,104.12,t)
  const lit=inkAt(t)
  const shimmer=windowed(t,98.74,99.51,103.16,103.93)
  c.save()
  c.translate(x,y)
  if(source&&t>99.27)lens(c,v,t,r,source)
  for(const i of motion){
    const sx=m.px[i]*100,sy=m.py[i]*100
    const a=sx/span+.5,s=seed[i],b=seed[(i+913)%seed.length]
    const ph=TAU*b
    const depth=(s-.5)*2
    const dz=1+burst*depth*.17
    const dx=(sx+span/2-eye)*dz+step*(.64*Math.sin(age*.94+sy*.019)+.032*depth*Math.sin(age*1.26))
    const dy=sy*dz+step*(.67*Math.cos(sx*.017+age*1.35)+.026*Math.sin(age*1.32+ph))
    let X=k*dx,Y=k*dy
    const stop=98.54+1.004*a+.189*b
    const u=ease(97.43+.524*s,stop,t)
    if(u<1){
      const gain=cam.focal/Math.max(cam.distance+xyz[3*i+2],19)
      const spread=Math.min(v.w,v.h)*u*(1-u)*(1.21+s*.81)
      X=mix(cam.x-x+xyz[3*i]*gain,X,u)+spread*Math.cos(ph+.68*u)
      Y=mix(cam.y-y-xyz[3*i+1]*gain,Y,u)+spread*Math.sin(ph+.68*u)
    }
    if(Math.abs(X+x-v.w/2)>v.w/2+58||Math.abs(Y)>v.h/2+58)continue
    const heat=pulse(t,stop,.146)+pulse(wave,a,.075)
    const twinkle=Math.cos(ph*7+age*(2.6+s*2.2))
    const intensity=3.21+3.37*b+2.06*twinkle+heat*4.5+2.17*burst
    const pitch=k*step*dz*particleSize(m,i)
    const radius=Math.min(5.32,pitch*(.342+.024*b+.022*twinkle+.021*heat))
    const path=paths[Math.max(0,Math.min(light.length-1,Math.round(intensity)))]
    if(burst>.01){
      // A short trail points back toward the rose as we overtake the
      // sparks. Wind it like the disc so it can't cut a hole in the core.
      const ray=burst*(.029+s*.087)
      const d=radius/Math.max(1,Math.hypot(X,Y))
      path.moveTo(X-Y*d,Y+X*d)
      path.lineTo(X*(1-ray),Y*(1-ray))
      path.lineTo(X+Y*d,Y-X*d)
    }
    path.moveTo(X+radius,Y)
    path.arc(X,Y,radius,0,TAU)
    // Tiny diffraction spikes catch the moving light individually.
    // There is no bloom pass on the word, even at the crest of the choir.
    const glint=shimmer*heat*twinkle**4
    if(s>.78&&glint>.21)sparkle(c,X,Y,Math.min(pitch*.45,radius*(1+glint)),.178*age+ph)
  }
  c.globalAlpha=enter*(.6+.4*lit)
  for(let i=0;i<paths.length;i++){
    c.fillStyle=light[i];c.fill(paths[i])
  }
  c.restore()
}
