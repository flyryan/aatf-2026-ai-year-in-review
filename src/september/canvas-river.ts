// For devices without WebGL2, project the same bridge through the same lens.
// Clip beams in camera space so crossing the underside never flips a face.
import {PerspectiveCamera,Vector3} from 'three'
import {ease,mix,sheet,spot,tint,type C,type Point} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {bascule,type Panel} from './bascule.ts'
import {cameraAt,dart,reflected} from './crossing.ts'
import type {Vec} from './camera.ts'
import type {Art} from './art.ts'

type Surface={p:Vec[],panel:Panel,depth:number}
const near=.22
function interpolate(a:Vec,b:Vec,f:number):Vec{
  return [mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)]
}

function visible(p:Vec[]){
  if(p.every(v=>v[2]>=near))return p
  const out:Vec[]=[]
  let a=p[p.length-1]
  for(const b of p){
    if((a[2]<near)!==(b[2]<near))out.push(interpolate(a,b,(near-a[2])/(b[2]-a[2])))
    if(b[2]>=near)out.push(b)
    a=b
  }
  return out
}

const screen=([x,y,z]:Vec):Point=>[x/z,y/z]
function polygon(c:C,p:Vec[]){
  c.beginPath()
  for(const v of p)c.lineTo(...screen(v))
  c.closePath()
}

// Facades are subdivided along their depth. In particular, the long
// quayside cannot be drawn as one rectangular illustration.
function picture(c:C,image:HTMLImageElement,p:Vec[],uv:Panel['uv'],w:number,h:number){
  const im=source(image),[u,v,r,b]=uv
  const [lt,rt,rb,lb]=p
  const steps=Math.min(24,1+Math.ceil(10*Math.abs(lt[2]-rt[2])/Math.max(1,Math.min(lt[2],rt[2]))))
  for(let i=0;i<steps;i++){
    const left=i/steps,right=(i+1)/steps
    const a=interpolate(lt,rt,left),d=interpolate(lb,rb,left)
    const e=interpolate(lt,rt,right),f=interpolate(lb,rb,right)
    if(Math.min(a[2],d[2],e[2],f[2])<near)continue
    const [x,y]=screen(a),[X,Y]=screen(e),[end,base]=screen(d)
    if(Math.min(x,X,end)>w||Math.max(x,X,end)<0||Math.min(y,Y,base)>h||Math.max(y,Y,base)<0)continue
    const [xx,yy]=screen(f)
    const sx=(r-u)*im.width/steps
    c.save()
    // Share the upper and lower edge error to keep windows aligned.
    c.transform(X-x,Y-y,(end-x+xx-X)*.5,(base-y+yy-Y)*.5,x,y)
    c.drawImage(im,(u+(r-u)*left)*im.width,v*im.height,sx,(b-v)*im.height,0,0,1+Math.min(.01,.7/Math.max(1,Math.abs(X-x))),1)
    c.restore()
  }
}

const paints=new Map<number,string>()
function color(ink:number){
  let s=paints.get(ink)
  if(!s){s='#'+ink.toString(16).padStart(6,'0');paints.set(ink,s)}
  return s
}

export class CanvasRiver{
  private camera=new PerspectiveCamera()
  private panels=bascule().filter(f=>!f.fine||f.p[0][1]>25)
  private mirror?:C
  private sky?:HTMLCanvasElement

  private skyline(image:HTMLImageElement){
    if(!this.sky){
      const w=image.naturalWidth,h=image.naturalHeight,s=sheet(w,h)
      s.drawImage(source(image),0,0,w,h)
      s.globalCompositeOperation='destination-in'
      for(const [x,y] of [[w,0],[0,h]]){
        const fade=s.createLinearGradient(0,0,x,y)
        fade.addColorStop(0,'#0000');fade.addColorStop(.14,'#000')
        fade.addColorStop(.86,'#000');fade.addColorStop(1,'#0000')
        s.fillStyle=fade;s.fillRect(0,0,w,h)
      }
      this.sky=s.canvas
    }
    return this.sky
  }

  render(c:C,w:number,h:number,t:number,art:Art){
    const cam=this.camera,{focus,center,water}=cameraAt(cam,w,h,t)
    const m=cam.matrixWorldInverse.elements,cx=w*center,cy=h*water
    function project(x:number,y:number,z:number):Vec{
      const d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
      return [cx*d+focus*(m[0]*x+m[4]*y+m[8]*z+m[12]),
        cy*d-focus*(m[1]*x+m[5]*y+m[9]*z+m[13]),d]
    }

    const background=this.skyline(art.river)
    function distance(ctx:C,sign:number){
      const point=(u:number,v:number)=>screen(project((u-.558)*1760,(.6995-v)*990*sign,-1075))
      const [x,y]=point(.558,.6995),[dx,dy]=point(.658,.6995),[vx,vy]=point(.558,.7995)
      ctx.save()
      ctx.transform((dx-x)/.1,(dy-y)/.1,(vx-x)/.1,(vy-y)/.1,x,y)
      ctx.fillStyle=tint(ctx,0,-.94,0,.38,'#1b3659','#476689','#766b74','#d89a6c','#846958','#293c4c','#203646')
      ctx.fillRect(-12,-12,24,24)
      ctx.drawImage(background,-.558,-.6995,1,1)
      ctx.restore()
      const [sun,lift]=point(.649,.495)
      ctx.save();ctx.globalCompositeOperation='screen'
      spot(ctx,sun,lift,focus*.15,focus*.14,'#ffc567a0','#ffb43900')
      ctx.restore()
    }

    const city=(ctx:C,sign:number)=>{
      const ordered:Surface[]=[]
      for(const panel of this.panels){
        const [a,b]=panel.p
        if(panel.skin==='belfry'&&(a[2]-b[2])*(cam.position.x-a[0])+
          (b[0]-a[0])*(cam.position.z-a[2])<0)continue
        const p=panel.p.map(([x,y,z])=>project(x,y*sign,z))
        if(p.every(v=>v[2]<near)||p.every(v=>v[0]<0)||p.every(v=>v[1]<0)||
          p.every(v=>v[0]>w*v[2])||p.every(v=>v[1]>h*v[2]))continue
        // Sort at the water line. Sorting tall faces by their projected
        // midpoint would draw a support through the tower when pitching up.
        const middle=panel.p[2]
        const depth=-.5*(a[2]+middle[2])-
          (panel.skin==='belfry'?(a[2]===b[2]?1:3):0)
        ordered.push({p,panel,depth})
      }
      ordered.sort((a,b)=>b.depth-a.depth)
      ctx.lineWidth=.54;ctx.lineJoin='round'
      for(const {p,panel} of ordered){
        if(panel.skin!=='paint'){picture(ctx,art[panel.skin],p,panel.uv,w,h);continue}
        const clipped=visible(p)
        if(clipped.length<3)continue
        polygon(ctx,clipped)
        ctx.fillStyle=ctx.strokeStyle=color(panel.ink)
        ctx.fill();ctx.stroke()
      }
    }
    const mw=Math.ceil(w/2),mh=Math.ceil(h/2)
    if(this.mirror?.canvas.width!==mw||this.mirror.canvas.height!==mh)this.mirror=sheet(mw,mh)
    const sky=this.mirror
    sky.save();sky.scale(mw/w,mh/h)
    distance(sky,-1)
    city(sky,-1)
    const {position,rotation,span}=reflected(cam.position,dart(t))
    const points:Vec[]=[[.664,0,0],[-.536,.105,-.438],[-.454,-.196,0],[-.536,.105,.438]]
    const paper=points.map(v=>{
      const p=new Vector3(...v).multiplyScalar(span).applyQuaternion(rotation)
      return project(position.x+p.x,position.y-p.y,position.z+p.z)
    })
    polygon(sky,visible(paper))
    sky.fillStyle='#e55726';sky.fill()
    sky.restore()
    c.save()
    distance(c,1)
    c.save()
    // Water starts at the projected horizon. Its reflection follows the
    // piers as the camera rolls, including at the exact crossing.
    const floor=(z:number)=>{
      const a=screen(project(-50,0,z)),b=screen(project(50,0,z))
      const slope=(b[1]-a[1])/(b[0]-a[0])
      return (x:number)=>a[1]+slope*(x-a[0])
    }
    const lip=floor(-1075)
    c.beginPath();c.moveTo(0,lip(0));c.lineTo(w,lip(w));c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip()
    c.fillStyle=tint(c,0,cy,0,h,'#eab580','#526572','#112d41')
    c.fillRect(0,0,w,h)
    const im=source(art.river)
    c.globalAlpha=.6
    const surface=Math.min(lip(0),lip(w))
    c.drawImage(im,0,im.height*.708,im.width,im.height*.29,0,surface,w,h-surface)
    const start=Math.max(0,Math.floor(surface/2))
    for(let j=start;j<mh;j++){
      const depth=ease(start,mh,j),wave=Math.sin(t*2.7+2.1*j)+Math.sin(.37*j+3.5*t)
      const dx=wave*(.21+depth)*w*.0068
      const sy=Math.max(0,Math.min(mh-1,j+wave*depth*h*.004))
      c.globalAlpha=.68-.45*depth+.05*wave
      c.drawImage(sky.canvas,0,sy,mw,1,dx-w*.014,h*j/mh,w*1.028,h/mh+1)
    }
    c.globalAlpha=1
    const shade=1-ease(8.4,24,Math.abs(cam.position.z))
    if(shade>0){
      c.fillStyle='rgba(10,25,41,'+.48*shade+')'
      c.fillRect(0,0,w,h)
    }
    c.restore()
    city(c,1)
    c.restore()
  }
}
