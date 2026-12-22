import {type C,oval,paint,tint} from '../overture/paint.ts'
import {lidView,radius,skirt} from './reach.ts'

const ink='#251d20'
type View=ReturnType<typeof lidView>

// The handle and both mounting feet ride on the cap, even as the far
// side disappears behind the rim.
function pull(c:C,{point,depth,angle}:View){
  const at=(x:number,h:number)=>point(x,0,skirt+h)
  const p=new Path2D()
  p.moveTo(...at(-5,0))
  p.lineTo(...at(-5,2.86))
  p.quadraticCurveTo(...at(-5,5),...at(-3,5))
  p.lineTo(...at(3,5))
  p.quadraticCurveTo(...at(5,5),...at(5,2.86))
  p.lineTo(...at(5,0))
  if(depth>0){
    const shadow=new Path2D()
    for(const [x,h] of [[-5,0],[-5,5],[5,5],[5,0]])shadow.lineTo(...point(x-.62*h,.67*h,skirt))
    paint(c,shadow,null,Math.min(1.67,depth*.48),'#24483b66')
    for(const side of [-5,5]){
      oval(c,...at(side,0),2.35,depth/radius*2.35,'#875832',angle,.56,ink)
    }
  }
  paint(c,p,null,3.1,ink)
  paint(c,p,null,1.7,tint(c,...at(-5,4),...at(5,4),'#ae7139','#ffeca6','#e0a257','#ffe7a1'))
}

export function cover(c:C,open:number){
  const v=lidView(open)
  const {point,depth,cap,wall}=v
  if(depth<=0)pull(c,v)
  c.save()
  const [cx,cy]=point(0,0,0)
  c.translate(cx,cy)
  c.rotate(v.angle)
  const curve=Math.abs(depth),r=radius
  const path=new Path2D()
  path.ellipse(0,-wall,r,curve,0,Math.PI,2*Math.PI)
  path.lineTo(r,0)
  path.ellipse(0,0,r,curve,0,0,Math.PI)
  path.closePath()
  const enamel=tint(c,-r,0,r,0,'#173e39','#538873','#9eccac','#b3dec2','#72ab94','#37665b','#183d38')
  paint(c,path,enamel,1.05,ink)
  // A line around the cylinder can only be seen on the half facing
  // the camera. The two tangents stay joined as the front half changes.
  function trim(y:number,weight:number,color:string){
    const p=new Path2D()
    const start=depth<0?Math.PI:0
    p.ellipse(0,y,r-.31,curve,0,start+.045,start+Math.PI-.045)
    paint(c,p,null,weight,color)
  }
  trim(-wall*.17,1,'#ffe5a7')
  trim(-wall*.74,.42,'#285748a1')

  if(depth>0){
    oval(c,0,cap,r,curve,tint(c,-17,cap-7,21,cap+7,'#639886','#c7e8ca','#8cc2a8','#35695d'),0,.96,ink)
    oval(c,0,cap,20.7,curve*.862,'#a9d3b73d',0,.56,'#407863')
  }else if(depth<0){
    // Inside the rolled lip, the rubber seal surrounds a pressed metal
    // panel set back into the skirt. Clip the recess against the lip.
    oval(c,0,0,r,curve,tint(c,-21,0,20,0,'#295247','#92b89b','#4d8778','#254f47'),0,1,ink)
    const gasket=oval(c,0,0,21.6,curve*.9,'#132e2b',0,.59,'#d3d6a4')
    c.clip(gasket)
    const panel=-wall*.27
    const metal=tint(c,0,panel-curve,0,panel+curve,'#23453f','#579181','#33695d','#153731')
    oval(c,0,panel,19.75,curve*.823,metal,0,.83,'#0c2222')
    oval(c,0,panel,16,curve*2/3,'#0f343129',0,.53,'#a6d4b8')
    oval(c,0,panel-.42,15.54,curve*.647,'#0e31291c',0,.55,'#254e46')
    // The two studs on the recessed panel line up with the handle feet.
    c.rotate(-v.angle)
    c.translate(-cx,-cy)
    for(const x of [-5,5]){
      oval(c,...point(x,0,.27*skirt),1.45,curve/r*1.45,'#93ae95',v.angle,.48,'#183633')
    }
  }
  c.restore()
  if(depth>0)pull(c,v)
}
