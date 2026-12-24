import {type C,type Point,TAU,paint,spot,oval,tint,ease,mix,pulse,type as text} from '../overture/paint.ts'
import {edge,star,rand} from '../september/stage.ts'
import {type Camera} from './cupola.ts'
import {type Paper,manuscript,problems} from './catalogue.ts'

// Three printed proofs come down on three desks, each with its own sound.
export const recognize=[65.74,66.57,67.44]
// Then the three results Neunhäuserer recognized in the launch index. Keep
// their individual trajectories all the way from the October 6 rush.
export const three=[72.55,72.85,73.15]
export function focus(cam:Camera,t:number,p:Paper,leaf:ReturnType<typeof manuscript>){
  const i=problems.indexOf(p.id)
  if(i<0||t<70||t>75.7)return 0
  const meet=three[i]
  const arrive=ease(meet-1.15,meet,t)
  const lift=ease(73.2+.3*i,75.2+.24*i,t)
  const u=arrive*(1-ease(.38,1,lift))
  if(u<=0)return 0
  // The camera already looks up here. The three stay with the view until
  // each one leaves for the opening.
  const phase=t*1.48+i*3.93
  const ledge=pulse(t,meet-.44,.39)
  const x=cam.cx+cam.k*([-.183,.183,.003][i]+.011*Math.sin(phase))
  const y=cam.cy+cam.k*([-.183,-.177,.175][i]+.016*Math.cos(phase)+ledge*.04-.62*lift)
  const scale=[.332,.332,.362][i]+.043*ledge
  const depth=[3.73,3.74,3.18][i]+.079*Math.sin(phase)
  const target=cam.unproject(x,y,depth)
  leaf.x=mix(leaf.x,target.x,u)
  leaf.y=mix(leaf.y,target.y,u)
  leaf.z=mix(leaf.z,target.z,u)
  leaf.alpha=mix(leaf.alpha,1,u)
  leaf.width=mix(leaf.width,depth*cam.k*scale*(1-.68*lift)/cam.f,u)
  leaf.pitch=mix(leaf.pitch,-cam.pitch+.081*Math.cos(phase),u)
  leaf.yaw=mix(leaf.yaw,-cam.axis+.124*Math.cos(phase),u)
  leaf.bend=mix(leaf.bend,.032*Math.sin(phase-.41),u)
  // Meet the clockwise orbit on its nearest revolution.
  const turns=Math.round((p.spin+(meet-43)*(.67+.29*rand(p.seed+8))+2.34)/TAU)
  leaf.roll=mix(leaf.roll,turns*TAU+[-.119,.109,-.018][i]+.037*Math.cos(phase)-cam.bank,u)
  return ease(.11,.65,u)
}
type Surface=(x:number,y:number)=>Point

// Three different moving illustrations engraved on the sheets. These are
// visual signatures of the subjects, not reproductions of the proofs.
function torus(c:C,pos:Surface,r:number,t:number){
  const a=(t-three[0])*.62,cp=Math.cos(a),sp=Math.sin(a)
  const surface=(u:number,v:number)=>{
    const x=(.229+.091*Math.cos(u))*Math.cos(v)
    const y=(.229+.091*Math.cos(u))*Math.sin(v),z=.091*Math.sin(u)
    const xx=x*cp-y*sp,yy=x*sp+y*cp
    return pos(xx+.112*yy,.037-.121*xx+.421*yy+.77*z)
  }
  for(let pass=0;pass<2;pass++){
    const p=new Path2D()
    for(let i=0;i<(pass?28:11);i++){
      for(let j=0;j<=46;j++){
        const u=pass?j/46:i/11,v=pass?i/28:j/46
        const [x,y]=surface(TAU*u,TAU*v)
        if(!j)p.moveTo(x,y);else p.lineTo(x,y)
      }
    }
    paint(c,p,null,r*(pass?.004:.006),pass?'#0c394d97':'#0d5968ac')
  }
  const path=new Path2D()
  for(let i=0;i<74;i++){
    const u=t-i*.012
    path.lineTo(...surface(u*6,u*1.95))
  }
  paint(c,path,null,.013*r,'#c4412a')
  star(c,...surface(t*6,t*1.95),r*.042)
}

function branches(c:C,pos:Surface,r:number,t:number){
  const b=.54+.04*Math.sin(t*1.91)
  function fork(x:number,y:number,a:number,k:number,j:number){
    const xx=x+k*Math.cos(a),yy=y+.76*k*Math.sin(a)
    edge(c,pos(x,y),pos(xx,yy),r*(.013-j*.0017),j<3?'#663525':'#14695e')
    if(j<6){
      fork(xx,yy,a-b,k*.713,j+1)
      fork(xx,yy,a+b,k*.713,j+1)
    }else if(Math.sin(x*44+t*2)>.25)oval(c,...pos(xx,yy),r*.009,r*.009,'#ab4d1d')
  }
  fork(0,.226,-Math.PI/2,.168,0)
}
function distribution(c:C,pos:Surface,r:number,t:number){
  const n=80
  const height=(x:number)=>.345*Math.exp(-16*x*x)*(.59+.27*Math.cos(38*x+t*3.33)+.14*Math.sin(126*x-t*4.2))
  const shape=new Path2D()
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*.694
    const h=height(x)
    shape.moveTo(...pos(x,.203));shape.lineTo(...pos(x,.196-h))
  }
  paint(c,shape,null,r*.0068,tint(c,...pos(0,.225),...pos(0,-.126),'#123953','#408e8a','#dd683c'))
  edge(c,pos(-.36,.209),pos(.36,.209),r*.008,'#5b3725')
  const u=.242*Math.cos(2*t)
  star(c,...pos(u,.196-height(u)),.031*r)
}

export function illustration(c:C,f:Surface,p:Paper,r:number,t:number){
  const i=problems.indexOf(p.id)
  if(i<0)return
  const [x,y]=f(0,-.298),[a,b]=f(.35,-.298),[d,e]=f(0,-.152)
  const illum=pulse(t,three[i],.374)
  c.save()
  c.transform((a-x)/35,(b-y)/35,(d-x)/18.25,(e-y)/18.25,x,y)
  text(c,p.id,0,0,16,'#7c3421','600 Jet','center')
  c.restore()
  for(const b of [-.419,-.246,.267])edge(c,f(-.411,b),f(.411,b),r*.0061,'#ac753c')
  for(let j=0;j<4;j++){
    const v=.314+.035*j
    edge(c,f(-.38,v),f(j===3?.17:.372,v),r*.011,'#78463467')
  }
  if(i===0)torus(c,f,r,t)
  else if(i===1)branches(c,f,r,t)
  else distribution(c,f,r,t)
  if(illum>.01){
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha*=illum*.67
    spot(c,x,y,r*.61,r*.31,'#ffdd76aa','#ef5d0000')
    star(c,...f(.382,-.407),r*.095*illum)
    c.restore()
  }
}
