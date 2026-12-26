import type {Step} from '../../overture/shaders.ts'
import hand from './hand.json' with {type:'json'}

// Handwriting with a hand in it. The letters are Caveat's. `hand.json` knows in
// which order a pen makes each of them: strokes in thousandths of the type
// size, baseline at 0, y down. tools/ending/hand.py takes them from the font.
type Glyph={s:number[][]}
const glyphs=hand as Record<string,Glyph>
type Dot=[x:number,y:number,time:number,down:boolean]
export interface Script{
  canvas:HTMLCanvasElement
  // For every spot of the picture at half its size: when the pen is there.
  when:Float32Array<ArrayBuffer>,whenW:number,whenH:number
  px:number,left:number,base:number,wide:number,tall:number
  at(u:number):{x:number,y:number,down:boolean}
}
const face=(px:number)=>`700 ${px}px Caveat, cursive`
interface How{width:number,rows?:readonly string[],align?:'left'|'center',px?:number}
export function script(text:string,o:How):Script{
  const all=scripting(text,o)
  for(;;){const next=all.next();if(next.done)return next.value}
}
// The same in small steps, for a preparation while something else is playing.
export function* scripting(text:string,{width,rows,align='left',px=150}:How):Generator<Step,Script>{
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true})!
  c.font=face(px)
  const list=[...rows??[]]
  if(!list.length)for(const word of text.split(' ')){
    const last=list[list.length-1]
    if(last!==undefined&&c.measureText(last+' '+word).width<=width*px)list[list.length-1]+=' '+word
    else list.push(word)
  }
  const pad=Math.round(px*.35),lead=px*.92,widths=list.map(r=>c.measureText(r).width),wide=Math.max(...widths)
  // Some graphics cards take no picture wider than this. A longer row is written a little smaller.
  if(wide+pad*2>4096)return yield* scripting(text,{width,rows:list,align,px:Math.floor(px*4090/(wide+pad*2))})
  canvas.width=Math.ceil(wide+pad*2);canvas.height=Math.ceil(lead*(list.length-1)+px*1.35+pad)
  c.font=face(px);c.fillStyle='#f00';c.textBaseline='alphabetic'
  const base=pad*.5+px*.92,dots:Dot[]=[]
  let time=0
  const go=(x:number,y:number,down:boolean)=>{
    const last=dots[dots.length-1]
    if(last)time+=Math.hypot(x-last[0],y-last[1])/px*(down?1:.42)+(down?0:.05)
    dots.push([x,y,time,down])
  }
  yield 'work'
  for(const [i,row] of list.entries()){
    const left=pad+(align==='center'?(wide-widths[i])/2:0),y=base+i*lead
    c.fillText(row,left,y)
    let done=''
    for(const g of row){
      // Measured with what stands before it, so that kerning is right.
      const next=done+g,x=left+c.measureText(next).width-c.measureText(g).width
      done=next
      if(g===' '){time+=.10;continue}
      const w=c.measureText(g).width/px*1000
      const strokes=glyphs[g]?.s??[[w*.1,-420,w*.35,-40,w*.6,-420,w*.9,-20]]
      for(const s of strokes)for(let j=0;j<s.length;j+=2)go(x+s[j]*px/1000,y+s[j+1]*px/1000,j>0)
    }
    yield 'work'
  }
  const all=time||1
  for(const d of dots)d[2]/=all
  yield 'work'
  // Each spot belongs to the stroke that passes nearest.
  const W=Math.ceil(canvas.width/2),H=Math.ceil(canvas.height/2),when=new Float32Array(W*H).fill(-1),near=new Float32Array(W*H).fill(1e9)
  const r=Math.ceil(px*.085)
  for(let i=0;i<dots.length;i++){
    if(i%60===59)yield 'work'
    const [bx,by,bt,down]=dots[i],[ax,ay,at]=down?dots[i-1]:dots[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/4))
    for(let j=1;j<=n;j++){
      const k=j/n,x=(ax+(bx-ax)*k)/2,y=(ay+(by-ay)*k)/2,t=at+(bt-at)*k
      const x0=Math.max(0,Math.floor(x-r)),x1=Math.min(W-1,Math.ceil(x+r)),y0=Math.max(0,Math.floor(y-r)),y1=Math.min(H-1,Math.ceil(y+r))
      for(let v=y0;v<=y1;v++)for(let h=x0;h<=x1;h++){
        const d=(h-x)**2+(v-y)**2,q=v*W+h
        // A later stroke has to be clearly nearer to take a spot from an earlier.
        if(d<near[q]*.8-.5){near[q]=d;when[q]=t}
      }
    }
  }
  return {canvas,when,whenW:W,whenH:H,px,left:pad,base,wide,tall:lead*list.length,
    at(u){
      let a=0,b=dots.length-1
      if(b<0)return {x:pad,y:base,down:false}
      while(b-a>1){const m=(a+b)>>1;if(dots[m][2]<=u)a=m;else b=m}
      const p=dots[a],q=dots[b],k=Math.max(0,Math.min(1,(u-p[2])/(q[2]-p[2]||1)))
      return {x:p[0]+(q[0]-p[0])*k,y:p[1]+(q[1]-p[1])*k,down:q[3]&&u>0&&u<1}
    }}
}
