import {type C,ease,mix,paint,spot,tint} from '../overture/paint.ts'
import {alpha,edge,star} from '../september/stage.ts'
import {point} from './cupola.ts'
import {type Sheet,leaf,arrival,departure} from './leaf.ts'
import {polygon} from './studio.ts'
import {panel} from './stacks.ts'
import {height} from './bindings.ts'

function crease(c:C,xy:Sheet,left:number,right:number,y:number,width:number,tone:string){
  const p=new Path2D()
  for(let j=0;j<=12;j++)p.lineTo(...point(xy(mix(left,right,j/12),y)))
  paint(c,p,null,width,tone)
}

// One continuous lift from the right-hand page. Ink, gold edging and
// contact shadows are attached to the same flexible surface.
export function lift(c:C,w:number,h:number,t:number){
  if(t>=arrival)return
  const {at,scale}=leaf(w,h,t)
  // Lying in the folder the page is seen at a low angle, and its lines are thin.
  const top=at(.5,0),foot=at(.5,1),low=Math.min(1,Math.hypot(foot.x-top.x,foot.y-top.y)/(height*.937*scale))
  const dim=.39*ease(departure,171.81,t)
  alpha(c,dim,()=>{
    c.fillStyle='#080d1c';c.fillRect(0,0,w,h)
  })
  for(let i=0;i<14;i++){
    const a=point(at(i/14,0)),b=point(at((i+1)/14,0))
    const d=point(at((i+1)/14,1)),e=point(at(i/14,1))
    const reverse=(b[0]-a[0])*(e[1]-a[1])<(b[1]-a[1])*(e[0]-a[0])
    const g=reverse?tint(c,...a,...e,'#dfa566','#fff7d4','#e8b25d'):
      tint(c,...a,...e,'#deb66c','#fff6b5','#eac879')
    polygon(c,[a,b,d,e],g,1.16,g)
    if(!reverse){
      for(let n=0;n<19;n++){
        const y=.117+n*.041,low=Math.max(.126,i/14)
        const high=Math.min(n%5===4?.59:.82,(i+1)/14)
        if(low<high)edge(c,point(at(low,y)),point(at(high,y)),scale*1.48*low,'#854321ab')
      }
    }
  }
  for(const v of [.026,.974])crease(c,at,.029,.971,v,1.41*scale*low,'#b66e2d')
  for(const u of [.029,.971])edge(c,point(at(u,.026)),point(at(u,.974)),1.41*scale,'#b66e2d')
  const glint=Math.sin(ease(171.83,172.58,t)*Math.PI)
  alpha(c,glint,()=>{
    c.globalCompositeOperation='screen'
    const p=at(.86,.17)
    spot(c,p.x,p.y,119*scale,119*scale,'#fff0a5','#d9782a00')
    star(c,p.x,p.y,23*scale)
  })
}

// Carry Genie's live camera, including its moving sails, on the reverse.
// At full magnification the crop and the incoming viewport coincide.
export function throughLeaf(c:C,next:C,w:number,h:number,t:number){
  if(t>=arrival){c.drawImage(next.canvas,0,0);return}
  const {at,px,py,sourceW,sourceH}=leaf(w,h,t)
  const margin=.04
  const n=t>=173.11?1:14,m=n===1?1:4
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const u=mix(margin,1-margin,i/n),v=mix(margin,1-margin,j/m)
    const dx=(1-2*margin)/n,dy=(1-2*margin)/m
    const a=at(1-u,v),b=at(1-u-dx,v),d=at(1-u-dx,v+dy),e=at(1-u,v+dy)
    panel(c,next.canvas,a,b,d,e,[px+sourceW*(u-.5),py+sourceH*(v-.5),sourceW*dx,sourceH*dy])
  }
}
