import {type C,ease,mix,sheet} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {halo} from './light.ts'

// The edge of the shadow reaches the beginning of the quote first.
// Distances are in page coordinates, shared by the paper and the ink.
function lamp(w:number,h:number){
  const dx=.261*w,dy=.762*w
  const near=Math.hypot(dx,dy),far=Math.hypot(dx+w,dy+h)
  const soft=.131*(far-near)
  return {cx:w+dx,cy:h+dy,from:far+soft,span:far-near+2*soft,soft}
}

export function inkAt(c:C,x:number,y:number,w:number,h:number,t:number){
  const {cx,cy,from,span,soft}=lamp(w,h)
  const radius=from-span*t+.082*soft
  // Each phrase has its own local origin in the PDF. Invert the thin
  // strokes over a much tighter band than the paper beneath them.
  return (x0:number,y0:number,k:number)=>{
    const u=(x-w/2+cx-x0)/k,v=(y-h/2+cy-y0)/k,d=radius/k
    const g=c.createRadialGradient(u,v,d-.026*soft/k,u,v,d+.026*soft/k)
    g.addColorStop(0,'#000');g.addColorStop(1,'#fff')
    return g
  }
}

// Long sums, a part at a time. What they give is the same however often they rest.
function* parts(n:number,most:number,each:(i:number)=>void,from=0):Generator<void>{
  const some=(a:number,b:number)=>{for(let i=a;i<b;i++)each(i)}
  for(let a=from;a<n;a+=most){some(a,Math.min(n,a+most));yield}
}
// Sample a fixed grain at several scales. Only the points at the
// intersections of the grid need random values, even on a cold seek.
function* fibres(w:number,h:number,scale:number,salt:number):Generator<void,(x:number,y:number)=>number>{
  const cols=Math.ceil(w/scale)+1,rows=Math.ceil(h/scale)+1
  const values=new Float64Array(cols*rows)
  yield* parts(values.length,8000,i=>{values[i]=rand(i%cols+1501*Math.floor(i/cols)+salt)})
  return (x:number,y:number)=>{
    const u=x/scale,v=y/scale,a=Math.floor(u),b=Math.floor(v),i=a+cols*b
    const du=ease(0,1,u-a),dv=ease(0,1,v-b)
    return 2*mix(mix(values[i],values[i+1],du),mix(values[i+cols],values[i+cols+1],du),dv)-1
  }
}

// Damp the broken edge and the spray close to the actual glyphs, even
// after reflow. The type itself is drawn once on the full size canvas.
function* clearance(p:Uint8ClampedArray,w:number,h:number):Generator<void,Float32Array>{
  const mask=new Float32Array(w*h)
  yield* parts(mask.length,50000,i=>{mask[i]=p[4*i+3]>30?0:100})
  yield* parts(mask.length,50000,i=>{mask[i]=Math.min(mask[i],1+mask[i-1],1+mask[i-w],1.414+mask[i-w-1],1.414+mask[i-w+1])},w+1)
  const last=mask.length-w-2
  yield* parts(last+1,50000,k=>{const i=last-k;mask[i]=Math.min(mask[i],1+mask[i+1],1+mask[i+w],1.414+mask[i+w-1],1.414+mask[i+w+1])})
  return mask
}

export type PaperLight=ReturnType<typeof paperLight> extends Generator<unknown,infer Light>?Light:never
export function* paperLight(ratio:number,imprint:(c:C,x:number,y:number,w:number)=>void){
  // Overscan leaves no hairline of paper behind on fractional pixels.
  const w=704,h=Math.round(w*ratio),m=4,W=w+m*2,H=h+m*2
  const surface=sheet(W,H)
  imprint(surface,W*.5,H*.5,w)
  yield
  const plate=surface.getImageData(0,0,W,H)
  const p=plate.data,n=W*H
  const {cx,cy,from,span,soft}=lamp(w,h),interval=soft/span
  yield
  const safe=yield* clearance(p,W,H)
  const rise=new Float32Array(n),field=new Float32Array(n)
  const coarse=yield* fibres(W,H,38,2217),mid=yield* fibres(W,H,9,78314)
  const small=yield* fibres(W,H,3,7100),fine=yield* fibres(W,H,1.7,88413)
  yield* parts(n,5000,i=>{
    const x=i%W+.5,y=Math.floor(i/W)+.5
    const d=Math.hypot(x-cx-m,y-cy-m)
    const f=.331*coarse(x,y)+.313*mid(x,y)+.39*small(x,y)+.26*fine(x,y)+.37*(rand(24*i)-.5)
    const u=ease(.95,21,safe[i])
    safe[i]=u
    field[i]=f*u*.822
    rise[i]=(from-d)/span
    p[i*4+3]=255
  })
  // Every fleck lifts from its own place at the moment that patch of
  // paper disappears. Analytic trajectories also work on reverse seeks.
  const particles:Array<{
    x:number,y:number,birth:number,duration:number,radius:number,phase:number,
    a:number,travel:number,color:string,bright:number,tilt:number
  }>=[]
  yield* parts(15901,1000,j=>{
    const x=m+rand(j*9)*w,y=m+rand(j*39)*h
    const i=Math.floor(y)*W+Math.floor(x)
    if(safe[i]<.22)return
    const deep=rand(71*j),duration=.104+.21*deep
    const birth=rise[i]+interval*(.108-field[i]+(rand(29*j)-.5)*.115)
    const radius=.52+rand(j*99)**3.7*2.61+1.8*rand(j*63)**38
    const palette=rand(j*213)
    const drift=.26*Math.sin(y*.023+x*.018)+.122*Math.cos(x*.051-y*.017)
    particles.push({x,y,birth,duration,radius,
      a:2.06+rand(51*j)*.99+drift,phase:rand(18*j)*6.28,
      travel:w*(.085+.315*deep**1.6)*(.39+.65*rand(j*469)),
      color:palette>.69?'#fffae2':palette>.3?'#ffdb93':palette>.097?'#e5b072':'#fff',
      bright:(.41+.57*rand(117*j)**.55)*(.66+.34*safe[i]),tilt:Math.cos(j*13.17)})
  },1)
  return {
    page(c:C,x:number,y:number,ww:number,hh:number,time:number){
      const fracture=ease(0,.129,time)*(1-ease(.887,1,time))
      for(let i=0;i<n;i++){
        const j=i*4,d=(time-rise[i])/interval
        if(d<-2){p[j]=p[j+1]=p[j+2]=255;continue}
        if(d>2){p[j]=p[j+1]=p[j+2]=0;continue}
        const u=safe[i]*fracture
        const a=d+field[i]*fracture
        const t=mix(ease(-.731,.782,d),ease(-.225,.425,a),u)
        const dusk=1-t,heat=t*dusk
        p[j]=255*dusk+heat*mix(196,356,u)
        p[j+1]=255*dusk+heat*mix(106,129,u)
        p[j+2]=255*dusk+heat*mix(43,-82,u)
      }
      surface.putImageData(plate,0,0)
      c.globalCompositeOperation='multiply'
      c.drawImage(surface.canvas,x-ww*.5-m*ww/w,y-hh*.5-m*hh/h,ww*W/w,hh*H/h)
    },
    dust(c:C,x:number,y:number,ww:number,hh:number,time:number){
      c.save()
      c.translate(x,y);c.scale(ww/w,hh/h);c.translate(-W/2,-H/2)
      const end=ease(0,.127,time)*(1-ease(.831,1,time))
      for(const q of particles){
        const u=(time-q.birth)/q.duration
        if(u<=0||u>=1)continue
        const roll=Math.sin(q.phase+u*2.9)
        const a=q.a+u*(.27*roll-.18)
        const travel=q.travel*u*(.6+.4*u)
        const px=q.x+Math.cos(a)*travel,py=q.y-Math.sin(a)*travel
        const f=px>=1&&px<W-1&&py>1&&py<H-1?.037+.963*ease(.02,.6,safe[Math.floor(py)*W+Math.floor(px)]):1
        const alpha=end*q.bright*(1-ease(.11,1,u))*ease(0,.04,u)*f
        if(alpha<.015)continue
        const size=q.radius*(1-.32*u)
        c.globalAlpha=alpha
        c.fillStyle=q.color
        if(size>2.51&&q.tilt>-.31){
          c.globalAlpha=alpha*.26
          halo(c,px,py,size*4,size*4)
          c.globalAlpha=alpha
        }
        if(size<1.24)c.fillRect(px-size*.5,py-size*.5,size,size)
        else{
          c.beginPath()
          c.ellipse(px,py,size*.79,size*(.17+.32*Math.abs(roll)),a+u*q.tilt*7,0,6.29)
          c.fill()
        }
      }
      c.restore()
    }
  }
}
