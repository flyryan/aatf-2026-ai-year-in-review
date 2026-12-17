import {type C,type Point,ease,pulse,mix,oval,stops,tint,paint,spot} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

export function ping(c:C,x:number,y:number,r:number,impact=0,angle=0){
  c.save();c.translate(x,y);c.rotate(angle)
  c.scale(r*(1+.095*impact),r*(1-.142*impact))
  const celluloid=stops(c.createRadialGradient(.23,-.43,.09,.08,-.2,1.19),
    ['#fffff4','#fff9e7','#efe4ce','#c7b699','#998575'])
  oval(c,0,0,1,1,celluloid,0,.064,'#3c3035')
  paint(c,'M-.931 .02Q-.85 -.77 -.18 -.93Q-.72 -.75 -.931 .02Z','#fffdf9')
  oval(c,.36,-.55,.195,.109,'#fffefb9c',.61)
  c.restore()
}

// Keep the caught ball in exactly the same screen position on either
// side of the cut to the desk. The wrist leaves through the near edge.
export function catchPose(w:number,h:number,t:number){
  const a=w/h,portrait=a<1.12
  const r=Math.min(w*.194,h*.145)
  const rise=1-ease(3.743,4.04,t),give=pulse(t,4.141,.069),lower=ease(4.226,4.841,t)
  const x=(portrait?.649:.754)*w+r*(rise*3.42+.16*give+lower*4.44)
  const y=(portrait?.632:.645)*h+r*(rise*2.38+.16*give+lower*3.18-.2*ease(4.044,4.56,t))
  const angle=(portrait?-.48:.18)-.055*give+.136*lower+.09*rise
  return {x,y,r,angle}
}

// Quantize the fade to actual 8-bit opacity. WebKit can turn a radial
// gradient solid white at a tiny positive alpha just before zero.
export const releaseToPaw=(t:number)=>Math.round(255*ease(4.04,4.058,t))/255

// The empty palm rises a few frames ahead of the ball. Separate the
// front thumb from the back fingers at the natural ink boundary.
export function paw(c:C,im:HTMLImageElement,w:number,h:number,t:number,layer:'back'|'front'){
  if(t<3.743||t>4.841)return
  const {x,y,r,angle}=catchPose(w,h,t)
  const close=ease(3.963,4.058,t)
  const grip=releaseToPaw(t)
  if(layer==='front'&&grip===1)return
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r/64,r/64);c.translate(-195,-189)
  if(layer==='back'){
    c.drawImage(im,0,0,410,410)
    if(t<4.04){
      const radius=66-5*ease(3.997,4.04,t)
      oval(c,195,189,radius,radius,tint(c,144,134,246,251,'#5a4c42','#2d2726','#231e21'))
      spot(c,190,199,58,52,'#16121d','#221c1b00')
      for(let j=0;j<3;j++){
        const a=-.9+j*.58
        const path=new Path2D()
        path.moveTo(195-68*Math.cos(a),189+68*Math.sin(a))
        path.quadraticCurveTo(161,192,167,210+j*8)
        paint(c,path,null,1.28,'#130f1699')
      }
    }
  }else{
    const path=new Path2D('M202 196Q200 185 208 178Q215 171 228 180L261 198L291 219L254 262L224 225Q204 215 202 196Z')
    // The pad pivots in from the right while the wrist stays planted.
    c.translate(258,228);c.rotate(.41*(1-close));c.translate(-258,-228)
    c.clip(path);c.drawImage(im,0,0,410,410)
  }
  c.restore()
}

export function incoming(w:number,h:number,t:number,from:Point,r:number){
  const to=catchPose(w,h,Math.max(t,4.04))
  const u=sat((t-3.58)/.46)
  // Perspective magnifies the ball as it approaches the lens.
  const k=u/(1+2.7*(1-u))
  return {x:mix(from[0],to.x,k),y:mix(from[1],to.y,k)-.79*to.r*4*u*(1-u),r:mix(r,to.r,k)}
}
