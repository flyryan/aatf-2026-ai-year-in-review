import {type C,type Point,ease,mix,paint,pulse,tint} from '../../overture/paint.ts'
import {alpha,source,star} from '../../september/stage.ts'

// Coordinates on the 1,000-unit painted cel. Start at the hinge attached
// to the bus and walk toward the tip. Each cell bank opens independently.
type Hinge=[Point,Point]
const wings:Hinge[][]=[
  [[[408,157],[347,249]],[[342,124],[281,216]],[[276,92],[215,184]],[[211,59],[150,151]]],
  [[[646,273],[586,379]],[[729,310],[669,416]],[[810,351],[750,457]],[[899,395],[839,501]]],
]
const centre=([[x,y],[u,v]]:Hinge):Point=>[(u+x)/2,(v+y)/2]
function outline(a:Hinge,b:Hinge){
  const p=new Path2D()
  p.moveTo(...a[0]);p.lineTo(...b[0]);p.lineTo(...b[1]);p.lineTo(...a[1]);p.closePath()
  return p
}

// Project each rigid solar panel about its long hinge. The next hinge
// inherits the previous panel's displacement, even during a backwards seek.
export function panels(t:number,side:number){
  const wing=wings[side]
  let dx=0,dy=0
  return wing.slice(0,-1).map((a,i)=>{
    const b=wing[i+1],origin=centre(a),tip=centre(b)
    const theta=1.39*(1-ease(2.85+i*.155+side*.054,3.53+i*.17+side*.054,t))
    const sx=tip[0]-origin[0],sy=tip[1]-origin[1]
    const hx=a[1][0]-a[0][0],hy=a[1][1]-a[0][1],det=sx*hy-sy*hx
    const fold=Math.cos(theta)-1,swing=.063*Math.sin(theta)*(i%2===0?1:-1)
    const x=fold*sx+swing*hx,y=fold*sy+swing*hy
    const affine={a,b,origin,dx,dy,xx:1+x*hy/det,xy:-x*hx/det,yx:y*hy/det,yy:1-y*hx/det,theta}
    dx+=x;dy+=y
    return affine
  })
}
export type Pose={x:number,y:number,scale:number,angle:number}
export function antenna({x,y,scale,angle}:Pose):Point{
  const dx=-106*scale,dy=69*scale
  return [x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dy*Math.cos(angle)+dx*Math.sin(angle)]
}
export function craft(c:C,p:Pose,t:number,cel:HTMLImageElement){
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale);c.translate(-493,-284)
  const pic=source(cel)
  const draw=()=>c.drawImage(pic,0,0,1000,562.5)
  if(t<3.94){
    const mask=new Path2D()
    mask.rect(118,45,810,478)
    for(const wing of wings)for(let i=0;i<3;i++)mask.addPath(outline(wing[i],wing[i+1]))
    c.save();c.clip(mask,'evenodd');draw();c.restore()
    for(let side=0;side<2;side++)for(const panel of panels(t,side)){
      const {a,b,origin:[x,y],dx,dy,xx,xy,yx,yy,theta}=panel
      c.save();c.translate(x+dx,y+dy);c.transform(xx,yx,xy,yy,0,0);c.translate(-x,-y)
      c.clip(outline(a,b));draw()
      alpha(c,theta*.36,()=>{c.fillStyle='#092240';c.fillRect(0,0,1000,563)})
      c.restore()
    }
  }else draw()
  const shimmer=ease(3.76,4.68,t)
  if(shimmer>0&&shimmer<1){
    const x=mix(103,955,shimmer)
    c.globalCompositeOperation='screen'
    c.fillStyle=tint(c,x-63,220,x+73,284,'#f7ffff00','#fffaef79','#e7c37e00')
    for(const a of wings)for(let i=0;i<3;i++)c.fill(outline(a[i],a[i+1]))
  }
  star(c,495,155,28*pulse(t,4.18,.163)+7*pulse(t,3.13,.15),.35)
  star(c,652,283,13*pulse(t,4.36,.084))
  c.restore()
}
