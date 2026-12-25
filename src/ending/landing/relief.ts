import {type C,type Point,spot} from '../../overture/paint.ts'
import type {Step} from '../../overture/shaders.ts'
import {rand,sat} from '../../stage/math.ts'
import {dotSize,dots,pressed,size} from './page.ts'
import {flat,pixels,rest} from './slice.ts'

// The paper as a landscape. Last year's pencil went through and left the word
// in it: every letter of the opening's own type, filled stroke by stroke along
// the opening's own pen path. Slopes go to the light shader, colours don't.
const strokes:Point[][][]=[
  [[[42,-83],[32,-83],[26,-80],[22,-72],[22,-11]],[[10,-58],[39,-58]]],
  [[[64,-55],[74,-59],[90,-59],[101,-55],[107,-48],[107,-34],[107,-10]],[[104,-33],[91,-35],[75,-34],[66,-28],[65,-19],[71,-12],[81,-9],[94,-12],[105,-20]]],
  [[[177,-54],[166,-59],[150,-60],[141,-56],[138,-48],[143,-41],[154,-37],[168,-33],[175,-28],[176,-21],[172,-14],[163,-10],[149,-9],[136,-15]]],
  [[[212,-75],[212,-33],[212,-24],[215,-13],[226,-10],[232,-11]],[[198,-58],[231,-58]]],
  [[[261,-33],[304,-33],[301,-48],[292,-57],[278,-60],[266,-57],[257,-46],[255,-33],[259,-20],[269,-13],[280,-9],[296,-12],[304,-16]]],
  [[[337,-12],[337,-59],[337,-30],[344,-47],[357,-56],[365,-58]]],
  [[[383,-13],[383,-12]]],
  [[[410,-79],[410,-65],[406,-56],[400,-49]],[[442,-79],[442,-65],[438,-55],[432,-49]]]
]
// Texels for one unit of the page.
export const fine=2
type Field={w:number,h:number,v:Float32Array}
function *read(c:C):Generator<Step,Field>{
  const {width:w,height:h}=c.canvas,data=yield* pixels(c),v=new Float32Array(w*h)
  for(let i=0;i<v.length;i++){
    if((i&8191)===0)yield* rest()
    v[i]=data[i*4]/255
  }
  return {w,h,v}
}
// Three box blurs are as good as a bell curve, and the same in every browser.
export function *soften(f:Field,r:number):Generator<Step,Field>{
  const {w,h}=f
  let a=f.v,b=new Float32Array(a.length)
  const n=Math.max(1,Math.round(r))
  for(let pass=0;pass<3;pass++){
    for(let y=0;y<h;y++){
      let s=0;const o=y*w
      for(let x=-n;x<=n;x++)s+=a[o+Math.min(w-1,Math.max(0,x))]
      for(let x=0;x<w;x++){b[o+x]=s/(2*n+1);s+=a[o+Math.min(w-1,x+n+1)]-a[o+Math.max(0,x-n)]}
      if((y&15)===0)yield* rest()
    }
    const d=new Float32Array(a.length)
    for(let x=0;x<w;x++){
      let s=0
      for(let y=-n;y<=n;y++)s+=b[Math.min(h-1,Math.max(0,y))*w+x]
      for(let y=0;y<h;y++){d[y*w+x]=s/(2*n+1);s+=b[Math.min(h-1,y+n+1)*w+x]-b[Math.max(0,y-n)*w+x]}
      if((x&15)===0)yield* rest()
    }
    a=d
  }
  return {w,h,v:a}
}

// The word alone, on a field a little larger than itself.
export const wordBox=(phone:boolean)=>{
  const {x,y,size:s}=pressed(phone),k=s/127
  return {x:x-22*k,y:y-122*k,w:520*k,h:152*k}
}
export function *word(phone:boolean):Generator<Step,ImageData>{
  const box=wordBox(phone),{x,y,size:s}=pressed(phone),k=s/127,q=phone?4.2:3
  const W=Math.ceil(box.w*q),H=Math.ceil(box.h*q)
  const page=()=>{
    const c=flat(W,H);c.fillStyle='#000';c.fillRect(0,0,W,H)
    c.scale(q,q);c.translate(x-box.x,y-box.y);c.scale(k,k)
    c.font='900 127px Gotham, sans-serif';c.textBaseline='alphabetic';c.lineCap=c.lineJoin='round'
    return c
  }
  // Only the hard passes of the point went through to this page: round every
  // letter once and a bit more, then the quick lines that filled it.
  const round=page()
  round.strokeStyle='#ffffffe0';round.lineWidth=1.35;round.strokeText('faster.”',0,0)
  round.strokeStyle='#ffffff60';round.lineWidth=.9;round.strokeText('faster.”',1.5,-1.1)
  // Nobody presses evenly.
  round.globalCompositeOperation='multiply'
  for(let i=0;i<150;i++){
    const px=-12+495*rand(i*1.7),py=-108+122*rand(i*2.9),r=9+20*rand(i*4.1)
    spot(round,px,py,r,r,'rgba(0,0,0,'+(.25+.5*rand(i*5.3))+')','rgba(0,0,0,0)')
    yield* rest()
  }
  const solid=page()
  solid.fillStyle='#fff';solid.fillText('faster.”',0,0)
  yield 'work'
  const furrows=page()
  for(const [i,letter] of strokes.entries())for(const [j,path] of letter.entries()){
    const n=i===6?1:5
    for(let l=0;l<n;l++){
      const c=furrows,seed=i*31+j*7+l*3.3,off=((l+.5)/n-.5)*(i===6?15:21)+1.6*(rand(seed+4)-.5)
      c.strokeStyle='rgba(255,255,255,'+(.12+.7*rand(seed)**1.8)+')';c.lineWidth=i===6?7:1.1+1.1*rand(seed+1)
      c.setLineDash([40+90*rand(seed+2),5+30*rand(seed+3)]);c.lineDashOffset=40*rand(seed+5)
      const line=path.map(([px,py],m):Point=>{
        const [ax,ay]=path[Math.max(0,m-1)],[bx,by]=path[Math.min(path.length-1,m+1)]
        const d=Math.hypot(bx-ax,by-ay)||1,wob=2.6*(rand(seed+m*2.1)-.5)
        return [px-(by-ay)/d*(off+wob),py+(bx-ax)/d*(off+wob)]
      })
      // One movement of the wrist, round every corner.
      c.beginPath();c.moveTo(...line[0])
      for(let m=1;m<line.length-1;m++)c.quadraticCurveTo(...line[m],(line[m][0]+line[m+1][0])/2,(line[m][1]+line[m+1][1])/2)
      c.lineTo(...line[line.length-1]);c.stroke()
      yield* rest()
    }
  }
  furrows.setLineDash([]);furrows.globalCompositeOperation='multiply';furrows.setTransform(1,0,0,1,0,0)
  yield 'wait'
  for(let y=0;y<H;y+=32){furrows.drawImage(solid.canvas,0,y,W,Math.min(32,H-y),0,y,W,Math.min(32,H-y));yield* rest()}
  const edge=yield* soften(yield* read(round),.42*q),lines=yield* soften(yield* read(furrows),.55*q)
  const bed=yield* soften(yield* read(solid),3.4*q)
  const total=new Float32Array(W*H)
  // A pencil never repeats a printed letter to the hair: the whole trace sways.
  const whole=new Float32Array(W*H)
  for(let i=0;i<whole.length;i++){
    if((i&8191)===0)yield* rest()
    whole[i]=1.1*edge.v[i]+.24*lines.v[i]*(1-.6*edge.v[i])+.09*bed.v[i]
  }
  yield 'work'
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const a=i/q,b=j/q
    const sx=Math.min(W-1.001,Math.max(0,i+q*(.55*Math.sin(b*.10+a*.021+1.1)+.25*Math.sin(b*.27+a*.05))))
    const sy=Math.min(H-1.001,Math.max(0,j+q*(.5*Math.sin(a*.075+.4)+.25*Math.sin(a*.19+b*.04+2))))
    const X=Math.floor(sx),Y=Math.floor(sy),u=sx-X,v=sy-Y,o=Y*W+X
    total[j*W+i]=(whole[o]*(1-u)+whole[o+1]*u)*(1-v)+(whole[o+W]*(1-u)+whole[o+W+1]*u)*v
    if(i===W-1&&(j&7)===0)yield* rest()
  }
  return yield* slopes({w:W,h:H,v:total},q)
}
// Slopes in red and green, the depth itself in blue.
const gain=.62
function *slopes({w,h,v}:Field,q:number):Generator<Step,ImageData>{
  const out=new ImageData(w,h),d=out.data
  for(let y=0;y<h;y++){
    if((y&7)===0)yield* rest()
    for(let x=0;x<w;x++){
    const i=y*w+x,l=v[x?i-1:i],r=v[x<w-1?i+1:i],a=v[y?i-w:i],b=v[y<h-1?i+w:i]
    d[i*4]=255*sat(.5+(r-l)*q*gain);d[i*4+1]=255*sat(.5+(b-a)*q*gain)
    d[i*4+2]=255*sat(v[i]/1.3);d[i*4+3]=255
    }
  }
  return out
}
// Fibres and tooth of the paper, as a tile.
export function *fibres():Generator<Step,ImageData>{
  const n=512,c=flat(n,n)
  c.fillStyle='#777';c.fillRect(0,0,n,n);c.lineCap='round'
  for(let i=0;i<2600;i++){
    const x=rand(i*1.3)*n,y=rand(i*2.1)*n,a=rand(i*3.7)*6.28,l=5+26*rand(i*4.9),b=(rand(i*6.1)-.5)*.9
    c.strokeStyle=rand(i*7.3)>.5?'#fff':'#000';c.globalAlpha=.05+.16*rand(i*8.9);c.lineWidth=.8+1.9*rand(i*9.7)
    if((i&15)===0)yield* rest()
    for(const ox of [-n,0,n])for(const oy of [-n,0,n]){
      if(x+ox<-40||x+ox>n+40||y+oy<-40||y+oy>n+40)continue
      c.beginPath();c.moveTo(x+ox,y+oy)
      c.quadraticCurveTo(x+ox+l*.5*Math.cos(a),y+oy+l*.5*Math.sin(a),x+ox+l*Math.cos(a+b),y+oy+l*Math.sin(a+b));c.stroke()
    }
  }
  const f=yield* soften(yield* read(c),1),out=new ImageData(n,n),d=out.data,at=(x:number,y:number)=>f.v[((y+n)%n)*n+(x+n)%n]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(!x&&(y&7)===0)yield* rest()
    const i=(y*n+x)*4
    d[i]=255*sat(.5+2.2*(at(x+1,y)-at(x-1,y)));d[i+1]=255*sat(.5+2.2*(at(x,y+1)-at(x,y-1)));d[i+2]=255*at(x,y);d[i+3]=255
  }
  return out
}
export {dotSize,dots,size}
