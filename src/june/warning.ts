import {type C,ease,glow,mix,oval,paint,type} from '../overture/paint.ts'
import {capitals,lean,letter,lift,nameplate,project,radius,spin} from './earth.ts'
import {waves} from './timing.ts'
import routes from './attacks.json' with {type:'json'}

const rad=Math.PI/180
type V=[number,number,number]
const vector=(lon:number,lat:number):V=>[Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad),Math.cos(lat*rad)*Math.cos(lon*rad)]

// tools/june-attacks.mjs chose the places. Nobody is accused: every attack
// appears over open sea, from any direction. And nobody is spared: they land
// all over the land in view, also in the countries that give the warning.
export const attacks=waves.map((wave,i)=>{
  const [a,b,c,d]=routes[i],from=vector(a,b),to=vector(c,d)
  return {...wave,from,to,reach:Math.acos(from[0]*to[0]+from[1]*to[1]+from[2]*to[2])}
})
export type Attack=typeof attacks[number]
// A point of the flight, a little above the ground, as the camera sees it.
export function flight({from,to,reach}:Attack,u:number,turn:number,pitch=0){
  const a=Math.sin((1-u)*reach)/Math.sin(reach),b=Math.sin(u*reach)/Math.sin(reach)
  const h=radius*(1+.062*Math.sin(Math.PI*u)),s=Math.sin(turn*rad),k=Math.cos(turn*rad)
  const sp=Math.sin(pitch*rad),cp=Math.cos(pitch*rad)
  const [x,y,z]=from.map((v,i)=>(v*a+to[i]*b)*h),near=x*s+z*k
  return {x:x*k-z*s,y:near*sp-y*cp,z:near*cp+y*sp}
}

function strike(c:C,t:number,turn:number,pitch:number,p:Attack){
  const {at,span}=p
  const head=Math.min(1,(t-at+span)/span),tail=ease(at-span*.45,at+.24,t)*.999
  if(head<=0)return
  if(tail<.99){
    const line=new Path2D()
    let drawn=false
    for(let i=0;i<=22;i++){
      const q=flight(p,mix(tail,head,i/22),turn,pitch)
      // Whatever flies behind the globe stays hidden until it clears the rim.
      if(q.z<0&&Math.hypot(q.x,q.y)<radius){drawn=false;continue}
      if(drawn)line.lineTo(q.x,q.y);else line.moveTo(q.x,q.y)
      drawn=true
    }
    const a=flight(p,tail,turn,pitch),b=flight(p,head,turn,pitch)
    const g=c.createLinearGradient(a.x,a.y,b.x,b.y)
    // It has no visible beginning. Only where it is going can be seen.
    g.addColorStop(0,'#ff3a2000');g.addColorStop(.55,'#ff482a78');g.addColorStop(1,'#ff8a5c')
    c.globalAlpha=.3;paint(c,line,null,7.4,g)
    c.globalAlpha=1;paint(c,line,null,2.3,g)
    if(b.z>0||Math.hypot(b.x,b.y)>radius){
      c.globalAlpha=1-ease(at,at+.12,t)
      glow(c,b.x,b.y,9,9,'#ffe0c4','#ff5a33b0','#ff2a1000')
    }
  }
  const lit=ease(at-.02,at+.17,t)
  if(lit>0){
    const {x,y,z}=flight(p,1,turn,pitch)
    // A hit stays. Its glow only ever grows. It covers the land beneath it, so
    // it is as red on the bright north as over the dark south.
    c.globalAlpha=lit*ease(0,.24*radius,z)
    const r=10+8*(1-Math.exp(-(t-at)/1.6))
    if(c.globalAlpha>.004){
      glow(c,x,y,r,r,'#ff3a22f5','#ea1f147a','#d2100800')
      oval(c,x,y,2.6,2.6,'#ffcdb8')
    }
  }
}

function countries(c:C,t:number,turn:number,pitch:number){
  for(const [lon,lat,at,name] of capitals){
    const {x,y,z:front}=project(lon,lat,turn,pitch),z=front*radius,lit=ease(at-.24,at+.03,t)
    if(z<=0||lit===0)continue
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=lit*ease(0,.16*radius,z)
    glow(c,x,y,12.5,12.5,'#fffaf0','#fff0cfa6','#ffe2a400')
    oval(c,x,y,3.1,3.1,'#fffdf6');c.restore()
    const p=nameplate(name,x,y,z)
    c.save();c.globalAlpha*=lit*p.alpha
    if(c.globalAlpha>.004){
      c.rotate(-lean);c.lineJoin='round';c.lineWidth=3.6;c.strokeStyle='#071a2ae6'
      c.textAlign=p.side<0?'right':'left';c.textBaseline='alphabetic';c.font='600 '+letter+'px Jet'
      c.strokeText(name,p.u,p.v)
      type(c,name,p.u,p.v,letter,'#fff7e6','600 Jet',p.side<0?'right':'left')
    }
    c.restore()
  }
}

export const landed=(t:number)=>waves.reduce((n,{at})=>n+ease(at,at+.4,t),0)/waves.length
// Drawn in the tilted frame of the globe, over its surface.
export function warning(c:C,t:number,turn=spin(t),pitch=lift(t)){
  c.save()
  for(const p of attacks)if(t>p.at-p.span)strike(c,t,turn,pitch,p)
  c.restore()
  countries(c,t,turn,pitch)
}
