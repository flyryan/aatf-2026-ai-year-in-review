import {type C,TAU,ease,pulse,windowed,oval,spot,tint,sheet} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {rand} from '../stage/math.ts'
import {chamber,type Chamber} from './chamber.ts'
import {witness,type WitnessArt} from './witness.ts'
import {star} from './entrance.ts'
import {settled} from './ascent.ts'
import type {Optics} from './optics.ts'

function gallery(c:C,q:Chamber,front:boolean){
  const {X,Y,S,railX:rx,railY:ry,railHeight:height,sun}=q
  const side=front?1:-1
  const rad=Math.min(2.36*S,.055*height)
  c.save()
  if(!front)c.globalAlpha*=.97
  const y=Y-height
  for(let i=0;i<14;i++){
    const a=(i+.5)*Math.PI/14,x=X+rx*Math.cos(a),v=y+side*ry*Math.sin(a)
    if(x<-rad*2||x>c.canvas.width+rad*2)continue
    const brass=tint(c,x-rad,v,x+rad,v,'#110f12','#b58347','#f4c26d','#734327','#2d1e1a')
    const edge=front?1:.77
    c.fillStyle=brass;c.fillRect(x-rad*edge,v,2*rad*edge,height)
    c.strokeStyle='#1d1413';c.lineWidth=.4*S;c.strokeRect(x-rad*edge,v,2*rad*edge,height)
    oval(c,x,v+height-rad*.5,rad*1.6,rad*.78,brass,0,.48*S,'#21191b')
    oval(c,x,v+rad*.99,rad*1.21,rad*1.66,brass,0,.29*S,'#281d16')
    if(!front){c.fillStyle='rgba(6,14,20,'+(.53+.19*sun)+')';c.fillRect(x-rad,v,2*rad,height)}
  }
  function strip(dy:number,width:number,stroke:string|CanvasGradient){
    c.strokeStyle=stroke;c.lineWidth=width
    c.beginPath();c.ellipse(X,y+dy,rx,ry,0,front?0:Math.PI,front?Math.PI:TAU);c.stroke()
  }
  strip(0,rad*3.28,'#171215')
  strip(.06*rad,rad*2.61,'#654327')
  const bar=tint(c,X-rx,y,X+rx,y,'#4c3424','#a4804d','#734522','#ab7934','#573921','#c29453','#644b2b')
  strip(-.37*rad,rad*1.49,bar)
  strip(-.72*rad,rad*.53,'#f2cc8b')
  // The far side is in the shadow of the sill with a narrow rim of gold.
  if(!front){
    strip(0,rad*3.36,'rgba(5,13,20,'+(.43+.27*sun)+')')
  }
  c.globalAlpha*=sun*(front?.82:.28);c.globalCompositeOperation='screen'
  strip(-.54*rad,rad*.87,tint(c,X-rx,y,X+rx,y,'#71360500','#ffc24c99','#fff1a9','#ffc24c63','#55230900'))
  c.restore()
}

// Form a broad, low-intensity halo from the current points themselves.
// Downsample in stages to keep very small lights from blinking on and off.
export class Reflections {
  private chain:C[]=[]
  private w=0
  private h=0
  paint(c:C,light:HTMLCanvasElement,q:Chamber){
    const w=light.width,h=light.height
    if(this.w!==w||this.h!==h){
      this.w=w;this.h=h
      this.chain=[2,4,8,16].map(k=>sheet(Math.ceil(w/k),Math.ceil(h/k)))
    }
    c.save()
    c.globalCompositeOperation='lighter'
    c.drawImage(light,0,0)
    c.globalCompositeOperation='screen'
    let previous=light
    for(const [i,g] of this.chain.entries()){
      const target=g.canvas
      g.globalCompositeOperation='copy'
      g.drawImage(previous,0,0,target.width,target.height)
      previous=target
      if(i<2)continue
      c.save();c.globalAlpha*=i===2?.39:.25
      c.drawImage(target,0,0,w,h);c.restore()
    }
    c.save()
    c.globalAlpha*=.53*q.sun
    c.beginPath();c.ellipse(q.X,q.Y,q.waterX,q.waterY,0,0,TAU);c.clip()
    c.translate(q.X,q.Y)
    c.scale(.94,-.115)
    c.drawImage(this.chain[1].canvas,-q.X,-q.Y,w,h)
    c.restore()
    c.restore()
  }
}

function atrium(c:C,w:number,h:number,q:Chamber,t:number,im:HTMLImageElement){
  const {X,Y,S,sun}=q
  const left=X-500*S,top=Y-468*S
  c.fillStyle='#071925';c.fillRect(0,0,w,h)
  c.drawImage(source(im),left,top,1000*S,563*S)
  // The painting's upper edge fades into the night. Sideways on a tablet it stays close
  // above the picture and comes near twice more, so the shade comes and goes gently.
  // The way up through the water, which hands over to this room, has none of it.
  const upper=ease(-.062,-.038,top/h)*ease(settled,settled+.6,t)
  if(upper>0){
    c.save();c.globalAlpha*=upper
    c.fillStyle=tint(c,0,top,0,top+h*.17,'#071925','#07192500')
    c.fillRect(0,top,w,h*.17)
    c.restore()
  }
  c.fillStyle='rgba(1,10,20,'+(.22+.415*sun)+')';c.fillRect(0,0,w,h)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.09+sun*.28
  spot(c,X,Y-106*S,344*S,259*S,'#ffcd7b7e','#f2811a33','#9a3f0f00')
  if(sun>.01){
    spot(c,X,Y+43*S,272*S,24*S,'#ffca855d','#ec88281c','#fc8d2300')
    for(let j=0;j<118;j++){
      const speed=rand(j+111)
      const x=X+S*(rand(721+j*17)-.5)*833
      const y=Y-((.2*speed*t+rand(17+j)*8)%3)*130*S
      const l=(.51+.49*Math.sin(j*19+.85*t))*sun
      c.globalAlpha=l*.61;c.fillStyle='#ffe1a0'
      c.fillRect(x,y,.94*S,.92*S)
    }
  }
  c.restore()
}

export interface RoomArt extends WitnessArt {dome:HTMLImageElement}

export function reservoir(c:C,w:number,h:number,t:number,art:RoomArt,world:Pick<Optics,'flow'|'pool'>,bloom:Reflections){
  const q=chamber(w,h,t)
  const {X,Y,S,turn,waterX,waterY,pawX,pawY,k,sun,flowY,size}=q
  c.save()
  atrium(c,w,h,q,t,art.dome)
  c.drawImage(world.pool(t,X,Y,waterX,waterY,turn),0,0)
  if(t>=29){
    gallery(c,q,false)
    if(sun>0){
      c.save()
      c.globalAlpha*=sun
      spot(c,X,flowY,.72*size,.64*size,'#04101aab','#050e18a4','#06142200')
      c.restore()
    }
    const energy=windowed(t,32.15,33.7,35.33,36.44)
    const catchLight=pulse(t,33.675,.3)
    c.save()
    c.globalAlpha*=energy
    c.globalCompositeOperation='lighter'
    spot(c,X,Y,112*S,14*S,'#ffefabbf','#ff842b44','#dc6d0500')
    star(c,X,Y,Math.max(0,4+10*catchLight)*S,t*.317)
    c.restore()
    if(size>.01&&q.pose.power>0){
      const sparks=world.flow(q.pose,X,flowY,size)
      bloom.paint(c,sparks,q)
    }
    if(t>45.68){
      const small=windowed(t,45.68,46.31,46.34,46.51)
      c.save()
      c.globalAlpha*=small
      star(c,X,flowY,Math.min(w,h)*(.022+.032*pulse(t,46.38,.192)),t*.34)
      c.restore()
    }
    gallery(c,q,true)
    if(pawX-k*38<w){
      c.save()
      c.translate(pawX,pawY);c.scale(k,k)
      witness(c,t,art,sun)
      c.restore()
    }
  }
  c.restore()
}
