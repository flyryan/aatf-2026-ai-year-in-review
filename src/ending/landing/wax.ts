import type {Step} from '../../overture/shaders.ts'
import {rand,sat} from '../../stage/math.ts'
import {rest} from './slice.ts'

// A dot of red pencil. The point turns in small circles, and every circle leaves
// a stroke. Wax only stays where the paper is high, so the grain shows through,
// and most of all at the rim. The paper is the one of macro.ts, line for line:
// what one sees between the strokes is the same sheet that one sees around them.
const hash=(x:number,y:number)=>{
  let a=x*.1031,b=y*.1030;a-=Math.floor(a);b-=Math.floor(b)
  const d=a*(b+33.33)+b*(a+33.33);a+=d;b+=d
  const v=(a+b)*a;return v-Math.floor(v)
}
const smooth=(a:number,b:number,v:number)=>{const u=v<=a?0:v>=b?1:(v-a)/(b-a);return u*u*(3-2*u)}
function noise(x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1)
  return a+(b-a)*u+(c-a+(a-b-c+d)*u)*v
}
function threads(x:number,y:number,a:number,wide:number,n:number){
  const s=Math.sin(a),c=Math.cos(a),X=c*x-s*y;let Y=s*x+c*y
  Y+=1.6*Math.sin(X*.16+n)+3.6*(noise(X*.23+n,Y*.23+n)-.5)
  const r=1-Math.abs(2*noise(X*.085+n*3.1,Y*wide+n)-1)
  return r<.6?0:r**14*smooth(.35,.7,noise(X*.06+n*7,Y*.33+n*7))
}
export function height(x:number,y:number){
  const felt=noise(x*.55+3,y*.55+3)*.55+noise(x*1.35+9,y*1.35+9)*.30+noise(x*3.1,y*3.1)*.16
  const f=threads(x,y,.3,1.1,1)+.9*threads(x,y,1.35,1.3,5)+.8*threads(x,y,2.4,1.2,11)+.6*threads(x,y,-.35,1.9,17)
  return felt*.95+f*.40+.10*noise(x*8.5,y*8.5)
}
// Each dot is a small drawing of its own: where it starts, how many turns.
const hands=[{from:2.5,turns:3.5,seed:1.3},{from:3.6,turns:3.5,seed:4.0},{from:2.1,turns:4,seed:6.7}]
export const turns=(i:number)=>hands[i].turns
// Half as wide as the stroke of the blunt point, in radii of the dot.
export const broad=.20
const half=broad,round=Math.PI*2
const far=(u:number)=>.06+.74*Math.min(1,u*1.14)**.86-.035*Math.sin(u*13)
const lean=(i:number,k:number)=>[.06*Math.cos(k*2.1+hands[i].seed),.06*Math.sin(k*2.6+hands[i].seed*1.7)] as const
// Where the point is after the share u of its turns, in radii from the middle.
export function circle(i:number,u:number):readonly [number,number]{
  const h=hands[i],a=h.from-round*h.turns*u,[x,y]=lean(i,u*h.turns),r=far(u)
  return [x+r*Math.cos(a)*1.03,y+r*Math.sin(a)*.96]
}
// q: pixels for one unit of the page. X, Y: the dot's place on it.
// Seen from close by, a dot is a third of a second of sums. If the graphics stop, its canvas
// is empty. What came out stays in the page's own memory, so it is only laid down again.
const sums=new Map<string,ImageData>()
export function *crayon(r:number,i:number,q:number,X:number,Y:number):Generator<Step,{canvas:HTMLCanvasElement,n:number}>{
  const n=Math.ceil(r*1.36),key=[r,i,q,X,Y].join()
  let pixels=sums.get(key)
  if(!pixels)sums.set(key,pixels=yield* rub(r,i,q,X,Y,n))
  const c=document.createElement('canvas').getContext('2d')!;c.canvas.width=pixels.width;c.canvas.height=pixels.height
  c.putImageData(pixels,0,0)
  return {canvas:c.canvas,n}
}
function *rub(r:number,i:number,q:number,X:number,Y:number,n:number):Generator<Step,ImageData>{
  const h=hands[i],W=Math.ceil(2*n*q),T=new Float32Array(W*W),alongs=new Float32Array(W*W)
  const start=circle(i,0),end=circle(i,1)
  for(let y=0;y<W;y++){
    yield* rest()
    for(let x=0;x<W;x++){
      const px=(x+.5)/q-n,py=(y+.5)/q-n
      let dx=px/r,dy=py/r;const d0=Math.hypot(dx,dy)
      if(d0>1.3)continue
      // No hand draws a circle.
      dx+=.05*(noise(px*.21+h.seed*9,py*.21)-.5);dy+=.05*(noise(px*.21,py*.21+h.seed*7)-.5)
      const tooth=(height(X+px,Y+py)-.52)*.62+(noise((X+px)*2.7+11,(Y+py)*2.7)-.5)*.42+(noise((X+px)*6.1,(Y+py)*6.1+5)-.5)*.34,turn=((h.from-Math.atan2(dy/.96,dx/1.03))%round+round)%round
      let through=1
      const press=(off:number,a:number,k:number,ends:number)=>{
        const w=1-off*off
        if(w<=0)return
        // The point is worn on one side, so a stroke has its own fine lines.
        const line=noise(off*4+k*7.3+h.seed,a*1.3+k*3)*.5+noise(off*11+k*5.1,a*2.6+h.seed)*.5
        // It skips from one high place of the paper to the next.
        const p=w**.35*(.52+.50*line)*(.80+.34*noise(a*2.3+k*4,h.seed*3))*ends
        const t=smooth(.31,.60,p*.74+tooth)*(.52+.40*p)
        through*=1-t
        alongs[y*W+x]=line
      }
      for(let k=0;k<h.turns+1;k++){
        const u=(turn+round*k)/(round*h.turns)
        if(u>1)break
        const [lx,ly]=lean(i,u*h.turns),d=Math.hypot((dx-lx)/1.03,(dy-ly)/.96)
        press((d-far(u))/half,turn+round*k,k,1)
      }
      // Where the point came down and where it left.
      press(Math.hypot(dx-start[0],dy-start[1])/(half*.92),.4,.5,1.04);press(Math.hypot(dx-end[0],dy-end[1])/(half*.9),2.4,3.5,1.02)
      T[y*W+x]=1-through
    }
  }
  // Crumbs beside it, on the high places.
  for(let j=0;j<(q>8?40:12);j++){
    const a=rand(j*3.3+h.seed)*round,d=r*(.93+.30*rand(j*5.9+h.seed)**2.2),s=(.05+.13*rand(j*7.7+h.seed)**2)*q,cx=(d*Math.cos(a)+n)*q,cy=(d*Math.sin(a)*.97+n)*q
    for(let y=Math.max(0,Math.floor(cy-s-1));y<=Math.min(W-1,cy+s+1);y++)for(let x=Math.max(0,Math.floor(cx-s*1.5-1));x<=Math.min(W-1,cx+s*1.5+1);x++){
      const e=Math.hypot((x-cx)/1.4,y-cy),t=(.55+.4*rand(j*1.7))*sat(s-e+.6)*(.5+.8*noise(x/q*3.1,y/q*3.1))
      if(t>T[y*W+x])T[y*W+x]=Math.min(1,t)
    }
  }
  const out=new ImageData(W,W),D=out.data,step=Math.max(1,Math.round(q*.09))
  for(let y=0;y<W;y++){
    if((y&3)===0)yield* rest()
    for(let x=0;x<W;x++){
      const at=y*W+x,t=T[at]
      if(t<=.003)continue
      // The lamp stands at the upper left: a ridge has a lit side and a dark one.
      const l=T[y*W+Math.max(0,x-step)]+T[Math.max(0,y-step)*W+x],k=T[y*W+Math.min(W-1,x+step)]+T[Math.min(W-1,y+step)*W+x]
      const lit=Math.max(-1,Math.min(1,(k-l)*(q>8?.62:.35))),thick=smooth(.45,.98,t),line=alongs[at]-.5
      const shade=(a:number,b:number,g:number)=>Math.max(0,Math.min(255,(a+(b-a)*thick)*(1+.16*line)+(lit>0?lit*g:lit*46)))
      D[at*4]=shade(214,186,62);D[at*4+1]=shade(66,33,58);D[at*4+2]=shade(54,34,50)
      D[at*4+3]=255*Math.min(1,t*1.06)
    }
  }
  return out
}
