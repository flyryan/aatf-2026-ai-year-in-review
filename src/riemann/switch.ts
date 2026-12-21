import edit from '../../art/riemann/edit.json' with {type:'json'}
import {type C,ease,tint,windowed} from '../overture/paint.ts'
import {type View,dissolve,halo,line} from './light.ts'

export const contact=edit.switchOff

// The vertical sweep dies first. Horizontal deflection sustains a single
// scan line for a few frames, leaving just a point of hot phosphor.
export function raster(t:number){
  const u=t-contact
  const y=(1-ease(0,.211,u))**1.48
  const x=(1-.063*ease(.031,.194,u))*(1-ease(.214,.377,u))
  const beam=windowed(u,.086,.208,.321,.393)
  const ember=windowed(t,contact+.262,contact+.379,contact+.428,edit.cuts.black)
  return {x,y,beam,ember}
}

export function television(c:C,v:View,t:number,draw:()=>void){
  if(t<=contact){draw();return}
  const {w,h}=v,{x,y,beam,ember}=raster(t)
  const a=w/2,b=h/2
  c.save()
  c.translate(a,b)
  if(y>.003){
    c.save()
    c.scale(x,y);c.translate(-a,-b)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    draw()
    c.restore()
  }
  c.globalCompositeOperation='screen'
  if(beam>.001&&x>.001){
    const r=x*a,edge=Math.min(1.5,h*.00195)
    dissolve(c,beam,()=>{
      halo(c,0,0,1.51*r,h*.088,'cyan')
      halo(c,0,0,1.28*r,16,'white')
      const burn=tint(c,-r,0,r,0,'#8cefff00','#bcefff','#fff','#fff','#fff','#bcefff','#8cefff00')
      line(c,[-r,0],[r,0],edge*2.12,burn)
      halo(c,-.886*r,0,18,6,'cyan')
      halo(c,.886*r,0,18,6,'cyan')
    })
  }
  dissolve(c,ember,()=>{
    const r=9+ember*9
    halo(c,0,0,5*r,3*r,'cyan')
    halo(c,0,0,r,r,'white')
    halo(c,0,0,r*.61,r*.61,'white')
  })
  c.restore()
}
