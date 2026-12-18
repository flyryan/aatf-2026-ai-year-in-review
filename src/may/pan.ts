import {type C,mix,tint} from '../overture/paint.ts'
const bevel=['#60452e','#b69665','#e2c390','#79634e','#594734','#2c2632']

// Two physical sets share a near column. The incoming stage is already in
// position when the column uncovers it. No superimposed background plates.
export function passingPier(c:C,w:number,h:number,p:number,old:()=>void,next:()=>void,dir=-1){
  if(p<=0){old();return}
  if(p>=1){next();return}
  const s=Math.min(.148*w,Math.max(w*.084,h*.105)),q=p*p*(3-2*p),x=mix(-1.55*s,w+1.55*s,dir>0?q:1-q)
  for(const prior of [true,false]){
    const right=prior===(dir>0)
    c.save()
    c.beginPath();c.rect(right?x-1:-2,-2,right?w-x+3:x+4,h+4);c.clip()
    if(prior)old();else next()
    c.restore()
  }
  c.save();c.translate(x,0);c.scale(s/100,s/100)
  const height=h*100/s
  c.fillStyle=tint(c,-140,0,140,0,'#08132100','#08132159','#071321ef','#08131f53','#120e1900')
  c.fillRect(-140,0,280,height)
  c.fillStyle=tint(c,-79,0,83,0,'#0d1620','#1e2932','#41434a','#1c2530','#10202a','#060f17')
  c.fillRect(-76,0,152,height)
  for(const a of [-69,-56,31,62]){
    c.fillStyle=tint(c,a,0,a+7,0,...bevel);c.globalAlpha=.57;c.fillRect(a,0,7,height)
  }
  c.globalAlpha=1
  c.fillStyle=tint(c,0,0,0,height,'#13182944','#0b121a99','#070f1af4');c.fillRect(-76,0,152,height)
  c.restore()
}
