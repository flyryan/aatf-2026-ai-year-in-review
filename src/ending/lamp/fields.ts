import {rand,sat} from '../../stage/math.ts'
import type {Step} from '../../overture/shaders.ts'
import {pressed,size} from '../landing/page.ts'
import {soften,wordBox} from '../landing/relief.ts'
import {flat,pixels,rest} from '../landing/slice.ts'

// The nine tries of December 25, 11:43 AM, in the order of the sheet: how much of an outline,
// of his quick lines, and how far the whole letter gave way.
type Look={edge?:number,lines?:number,bed?:number,round?:number,pen?:readonly[wide:number,even:number],rub?:number,much?:number}
export const looks:readonly Look[]=[
  {edge:1.1,lines:.24,bed:.09,much:.87},{edge:.62,lines:.24,bed:.09,much:.56},{edge:.22,lines:.40,bed:.08,much:.41},
  {lines:.75,bed:.10,much:.88},{lines:.58,bed:.06,much:.46},{lines:.04,bed:.9,round:2.3,much:.48},
  {pen:[1.75,.55],much:.6},{pen:[1.1,.12],much:.67},{edge:.30,lines:.9,bed:.75,round:1.4,rub:.9,much:.1}
]
type P=readonly[number,number]
const strokes:P[][][]=[
  [[[42,-83],[32,-83],[26,-80],[22,-72],[22,-11]],[[10,-58],[39,-58]]],
  [[[64,-55],[74,-59],[90,-59],[101,-55],[107,-48],[107,-34],[107,-10]],[[104,-33],[91,-35],[75,-34],[66,-28],[65,-19],[71,-12],[81,-9],[94,-12],[105,-20]]],
  [[[177,-54],[166,-59],[150,-60],[141,-56],[138,-48],[143,-41],[154,-37],[168,-33],[175,-28],[176,-21],[172,-14],[163,-10],[149,-9],[136,-15]]],
  [[[212,-75],[212,-33],[212,-24],[215,-13],[226,-10],[232,-11]],[[197,-54],[214,-58],[232,-63]]],
  [[[261,-33],[304,-33],[301,-48],[292,-57],[278,-60],[266,-57],[257,-46],[255,-33],[259,-20],[269,-13],[280,-9],[296,-12],[304,-16]]],
  [[[337,-12],[337,-59],[337,-30],[344,-47],[357,-56],[365,-58]]],
  [[[383,-13],[383,-12]]],
  [[[410,-79],[410,-65],[406,-56],[400,-49]],[[442,-79],[442,-65],[438,-55],[432,-49]]]
]
const gain=2.48
export function* fields(phone:boolean):Generator<Step,ImageData[]>{
  const box=wordBox(phone),{x,y,size:s}=pressed(phone),k=s/127,q=phone?4.2:3,W=Math.ceil(box.w*q),H=Math.ceil(box.h*q)
  const page=()=>{
    const c=flat(W,H);c.fillStyle='#000';c.fillRect(0,0,W,H);c.font='900 127px Gotham, sans-serif'
    const wide=c.measureText('faster.”').width*k,narrow=phone?Math.min(1,(size(phone)[0]-67)/wide):1
    c.scale(q,q);c.translate(x-box.x,y-box.y);c.scale(k*narrow,k);c.lineCap=c.lineJoin='round';return c
  }
  // The station before is still playing, so the long sums rest now and then (slice.ts).
  const rows=function*(row:(from:number,j:number)=>void):Generator<Step>{for(let j=0;j<H;j++){if((j&7)===0)yield* rest();row(j*W,j)}}
  const read=function*(c:CanvasRenderingContext2D){const d=yield* pixels(c),v=new Float32Array(W*H);yield* rows(n=>{for(let i=n;i<n+W;i++)v[i]=d[i*4]/255});return {w:W,h:H,v}}
  const round=page();round.strokeStyle='#ffffffe0';round.lineWidth=1.35;round.strokeText('faster.”',0,0);round.strokeStyle='#ffffff60';round.lineWidth=.9;round.strokeText('faster.”',1.5,-1.1);yield 'work'
  const solid=page();solid.fillStyle='#fff';solid.fillText('faster.”',0,0);yield 'work'
  const draw=(c:CanvasRenderingContext2D,only:boolean,wide:number,even:number)=>{
    for(const [i,letter] of strokes.entries())for(const [j,path] of letter.entries()){
      const n=i===6||only?1:5
      for(let l=0;l<n;l++){
        const seed=i*31+j*7+l*3.3,off=only?0:((l+.5)/n-.5)*(i===6?15:21)+1.6*(rand(seed+4)-.5)
        c.strokeStyle='rgba(255,255,255,'+(only?even+.35*rand(seed):.12+.7*rand(seed)**1.8)+')';c.lineWidth=only?wide*(i===6?3.6:1.5):i===6?7:1.1+1.1*rand(seed+1)
        c.setLineDash(only?[]:[40+90*rand(seed+2),5+30*rand(seed+3)]);c.lineDashOffset=40*rand(seed+5)
        const line=path.map(([px,py],m):P=>{const [ax,ay]=path[Math.max(0,m-1)],[bx,by]=path[Math.min(path.length-1,m+1)],d=Math.hypot(bx-ax,by-ay)||1,to=off+2.6*(rand(seed+m*2.1)-.5);return [px-(by-ay)/d*to,py+(bx-ax)/d*to]})
        c.beginPath();c.moveTo(...line[0]);for(let m=1;m<line.length-1;m++)c.quadraticCurveTo(...line[m],(line[m][0]+line[m+1][0])/2,(line[m][1]+line[m+1][1])/2)
        c.lineTo(...line[line.length-1]);c.stroke()
      }
    }
  }
  const furrows=page();draw(furrows,false,1,1);furrows.setLineDash([]);furrows.globalCompositeOperation='multiply';furrows.setTransform(1,0,0,1,0,0);furrows.drawImage(solid.canvas,0,0);yield 'work'
  const E=yield* soften(yield* read(round),.42*q),L=yield* soften(yield* read(furrows),.55*q),beds=new Map<number,Float32Array>(),out:ImageData[]=[]
  // No line of the letters is quite straight. All nine bend the same way, so it is worked out once.
  const place=new Uint32Array(W*H),right=new Float64Array(W*H),down=new Float64Array(W*H)
  yield* rows((from,j)=>{for(let i=0;i<W;i++){
    const a=i/q,b=j/q,sx=Math.min(W-1.001,Math.max(0,i+q*(.55*Math.sin(b*.10+a*.021+1.1)+.25*Math.sin(b*.27+a*.05)))),sy=Math.min(H-1.001,Math.max(0,j+q*(.5*Math.sin(a*.075+.4)+.25*Math.sin(a*.19+b*.04+2)))),X=Math.floor(sx),Y=Math.floor(sy)
    place[from+i]=Y*W+X;right[from+i]=sx-X;down[from+i]=sy-Y
  }})
  for(const o of looks){
    const v=new Float32Array(W*H)
    if(o.pen){const c=page();draw(c,true,...o.pen);const p=yield* soften(yield* read(c),.42*q);yield* rows(n=>{for(let i=n;i<n+W;i++)v[i]=.8*p.v[i]})}
    else{
      const r=o.round??3.4;if(!beds.has(r))beds.set(r,(yield* soften(yield* read(solid),r*q)).v)
      const B=beds.get(r)!,e=o.edge??0
      yield* rows(n=>{for(let i=n;i<n+W;i++)v[i]=e*E.v[i]+(o.lines??0)*L.v[i]*(1-.6*E.v[i]*Math.min(1,e))+(o.bed??0)*B[i]})
    }
    yield 'work'
    const img=new ImageData(W,H),d=img.data,put=(g:number)=>128+127*Math.max(-1,Math.min(1,g*q*gain/2))
    const total=new Float32Array(W*H);yield* rows(from=>{for(let i=from;i<from+W;i++){const n=place[i],u=right[i],w=down[i];total[i]=(v[n]*(1-u)+v[n+1]*u)*(1-w)+(v[n+W]*(1-u)+v[n+W+1]*u)*w}})
    yield 'work'
    yield* rows((from,j)=>{for(let i=0;i<W;i++){
      const n=from+i;d[n*4]=put(total[i<W-1?n+1:n]-total[i?n-1:n]);d[n*4+1]=put(total[j<H-1?n+W:n]-total[j?n-W:n]);d[n*4+2]=255*sat(total[n]/1.3);d[n*4+3]=255
    }})
    out.push(img);yield 'work'
  }
  return out
}
