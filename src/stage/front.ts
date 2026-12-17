import {glow,type Frame} from './frame.ts'
import {rand,TAU,fract} from './math.ts'
export function dust(f:Frame){
 const {ctx:c,w,h,u,t,input,mobile}=f
 const cx=w*(mobile?.51:.647),cy=h*(mobile?.553:.46),s=mobile?w*.54:Math.min(h*.44,w*.26)
 c.globalCompositeOperation='lighter'
 for(let i=0;i<86;i++){
   const p=fract(rand(i)+t*(.09+.17*rand(i+134))),a=i*2.4+p*.21+t*.028
   const speed=rand(i+7)**3
   const r=s*(.66+.68*p+.65*speed),length=(i%5===0?speed*62+6:2+speed*7)*u
   const x=cx+Math.cos(a)*r+input.x*speed*14*u,y=cy+Math.sin(a)*r+input.y*speed*18*u
   if(x<w*.38&&!mobile)continue
   c.globalAlpha=Math.sin(Math.PI*p)*.73
   c.strokeStyle=i%4===0?'#ffbf59':'#76dff5'
   c.lineWidth=u*(1+rand(i+25)*2)
   c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a+.19)*length,y+Math.sin(a+.19)*length);c.stroke()
 }
 c.globalAlpha=.11+.036*Math.sin(t*2)
 glow(c,cx,cy-s*.82,s*.55,'#33c4ff')
 c.globalAlpha=.24+.09*Math.sin(t*3.2)
 glow(c,mobile?w*.27:w*.55,h*(mobile?.763:.806),s*.3,'#ff5341')
 c.globalCompositeOperation='source-over';c.globalAlpha=1
}
