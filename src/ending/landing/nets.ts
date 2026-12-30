import {address} from '../../overture/stream.ts'
import type {Step} from '../../overture/shaders.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import {through} from './through.ts'
import {levers,leverShape} from './lever.ts'
import {whole} from '../surely.ts'
import {press} from './eve.ts'

// Skunky while he moves. Every part of him is painted on a net, and the nets are bent anew for
// every picture: record.py and pack.py wrote down how. A net's ways are a few shapes that are
// added up, each with a number for every picture, sixty a second; between two pictures the
// numbers go evenly. Units are pixels of his drawings, seen from the front of the stool's seat.
// Where his right paw lies on the keys, in the units of the room: left of the first his fingers go all the way, right of the second nothing moves.
const wrist=[572,652] as const
type Head={
  sheets:[number,number][],lengths:number[]
  pieces:{n:number,ways:number,step:number,rows:number,ink?:number,size?:[number,number],cells?:string,box?:[x:number,y:number,w:number,h:number],page?:1,tint?:number[],tone?:1,whole?:1,behind?:1}[]
  streams:{shape:'wide'|'tall',light:'day'|'dark',from:number,many:number[],seat:[x:number,y:number,scale:number,deep:number][]}[]
}
type Piece={n:number,ways:number,step:number,mean:Int16Array,basis:Int16Array,way:Int16Array,ink:boolean,uv:number,first:number,count:number,box:readonly number[],page:number,tint:readonly number[],tone:number,tinted:boolean,whole:number,behind:number,apart:number}
type Stream={from:number,last:number,starts:Int32Array,seat:Head['streams'][number]['seat']}
export type Light='day'|'dark'
const rate=60
// So many pixels of its own lie round every piece on the sheet (pack.py).
export const gutter=4
// Where he is small the card reads a small copy of the sheet, and there one pixel is many of the
// sheet's: beside a piece the next one is in it. For the pieces where that shows (him.ts, apart): whether what is read at `at`, along one side of
// the sheet, stays with the piece, which goes from `a` to `b`; `one`: how long a pixel of the copy
// is. The shader and the test take the same line.
export const stays=`floor(at/one-.5)*one>=a-${gutter}.&&floor(at/one+1.5)*one<=b+${gutter}.`
const bends=`#version 300 es
layout(location=0) in vec2 corner;layout(location=1) in vec2 paint;
uniform vec4 lies,box,tint;uniform vec2 sheet,tones;uniform vec3 seat;out vec2 on,uv,shade,unit;
void main(){on=paint*.125;uv=(on+box.xy)/sheet;shade=(on*tint.xy+tint.zw)/tones;unit=seat.xy+corner*seat.z;gl_Position=vec4(corner*lies.xy+lies.zw,0.,1.);}`
// One piece of him. Its paint may take the colours of the drawing before, and what the lamp adds; a
// mask leaves only what lies on another piece, or beside it; and what hooks round the lever is behind it.
const piece=`#version 300 es
precision highp float;
in vec2 on,uv,shade,unit;out vec4 color;
uniform sampler2D paints,shades,masks;uniform vec4 box,pick;uniform float side,share,much,whole,behind,only,apart;
`+through+leverShape+/* glsl */`
bool stays(float at,float one,float a,float b){return ${stays};}
void main(){
  vec4 c=texture(paints,uv);
  // Where the next piece on the sheet would show: the smallest copy in which that one is still apart.
  vec2 at=on+box.xy,gx=dFdx(at),gy=dFdy(at),size=vec2(textureSize(paints,0));
  int least=min(int(ceil(.5*log2(max(max(dot(gx,gx),dot(gy,gy)),1.)))),int(log2(max(size.x,size.y)))),copy=least;
  if(apart>0.)for(;copy>1;copy--){vec2 one=size/vec2(textureSize(paints,copy));if(stays(at.x,one.x,box.x,box.x+box.z)&&stays(at.y,one.y,box.y,box.y+box.w))break;}
  if(copy<least)c=textureLod(paints,uv,float(copy));
  // A net reaches past its paint, and there the next one on the sheet begins.
  vec2 e=min(on,box.zw-on);c*=clamp(min(e.x,e.y)+.5,0.,1.);
  // While one drawing goes over into the next: how much lighter or darker the paint still has to be, or, where that differs too much, how it looks then.
  if(much>0.){vec3 g=texture(shades,shade).rgb;c.rgb=whole>0.?mix(c.rgb,g*c.a,much):c.rgb*mix(vec3(1.),g*g*4.,much);}
  if(side!=0.){float m=dot(texelFetch(masks,ivec2(gl_FragCoord.xy),0),pick);c*=side>0.?m:clamp((1.-m)*20.,0.,1.);}
  // The collar that the lever stands in is as near as the lever.
  if(behind>0.)c*=1.-max(inLever(unit),piece(unit,3.,0.).a);
  color=only>0.?vec4(c.a):c*share;
}`
// The outline along the bridge of his nose while the far side of his face comes out from behind it.
const inkBends=`#version 300 es
layout(location=0) in vec4 corner;uniform vec4 lies;out vec2 across;
void main(){across=corner.zw;gl_Position=vec4(corner.xy*lies.xy+lies.zw,0.,1.);}`
const ink=`#version 300 es
precision highp float;
in vec2 across;out vec4 color;
void main(){float a=clamp(across.x+.5,0.,1.)-clamp(across.x-across.y+.5,0.,1.);color=vec4(.016,.014,.018,1.)*a;}`

// The file is packed, for not every server packs one of this kind on its way. Safari unpacks
// by itself from 16.4 on. For an older one there is a script, which only it asks for.
export async function unpacked(r:Response):Promise<ArrayBuffer>{
  if(typeof DecompressionStream!=='undefined')return portions(new Uint8Array(await r.arrayBuffer()))
  const [packed,{gunzipSync}]=await Promise.all([r.arrayBuffer(),import('three/examples/jsm/libs/fflate.module.js')])
  return gunzipSync(new Uint8Array(packed)).slice().buffer as ArrayBuffer
}
// The browser unpacks on the page's own thread, and it would take all of it in one go. So it gets
// a little at a time, and the film has its picture in between. Nobody waits in a hidden page.
async function portions(packed:Uint8Array<ArrayBuffer>){
  const {writable,readable}=new DecompressionStream('gzip'),to=writable.getWriter(),whole=new Response(readable).arrayBuffer()
  const give=async()=>{
    for(let i=0,since=performance.now();i<packed.length;i+=32768){
      await to.write(packed.subarray(i,i+32768))
      if(performance.now()-since>4&&!(typeof document!=='undefined'&&document.hidden)){await new Promise(go=>setTimeout(go));since=performance.now()}
    }
    await to.close()
  }
  return (await Promise.all([whole,give()]))[0]
}
export class Nets{
  static compile(glass:Glass){glass.compile('piece',piece,bends);glass.compile('ink',ink,inkBends)}
  // The card builds a program when it first draws with it. So each draws a point of nothing beforehand.
  static proof(glass:Glass,into:WebGLFramebuffer,clear:Texture){
    const {gl}=glass,points=gl.createBuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER,into);gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(12),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribDivisor(0,0);gl.vertexAttribDivisor(1,0)
    for(const mode of ['none','over'] as const){
      glass.blend(mode);glass.use('piece',{lies:[1,1,0,0],sheet:[1,1],tones:[1,1],seat:[0,0,1],paints:clear,shades:clear,masks:clear,lever1:clear,flies:0,lens:[1,0,0],leverBox:[0,0,1,1],leverAt:[0,0,0,0],leverPick:[0,0,0],behind:1})
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
    }
    gl.disableVertexAttribArray(1);glass.use('ink',{lies:[1,1,0,0]});gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)
    gl.deleteBuffer(points);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  private pieces:Piece[]=[]
  private streams=new Map<string,Stream>()
  private uses!:Int16Array[]
  private sheets:Head['sheets']=[]
  private paints:Texture[]=[]
  private ready=false
  private uv?:WebGLBuffer
  private index?:WebGLBuffer
  private moving?:WebGLBuffer
  private at=new Float32Array(0)
  private raw?:ArrayBuffer
  private again=Infinity
  constructor(private glass:Glass,private file:string,private apart:readonly number[]=[],private keys?:number,after=0){
    // With time to spare the files come one after another: all at once they hold up a frame.
    if(after)setTimeout(()=>{if(!this.asked)this.ask()},after);else this.ask()
  }
  // Lost on its way, the file is asked for again, every two seconds, for as long as somebody needs him.
  // One that falls silent without an error is asked for again when somebody presses Play or jumps.
  private asked=false
  private ask(){
    this.asked=true;this.again=Infinity
    whole(address(this.file)).then(b=>unpacked(new Response(b))).then(b=>{this.raw=b},()=>{this.again=performance.now()+2000})
  }
  get here(){return this.ready}
  *bring(sheets:readonly HTMLImageElement[]):Generator<Step>{
    if(!this.streams.size){
      while(!this.raw){if(!this.asked||performance.now()>=this.again)this.ask();yield 'wait'}
      yield* this.read(this.raw);this.raw=undefined
    }
    const {gl}=this.glass
    this.uv=gl.createBuffer()!;gl.bindBuffer(gl.ARRAY_BUFFER,this.uv);gl.bufferData(gl.ARRAY_BUFFER,this.corners,gl.STATIC_DRAW)
    this.index=gl.createBuffer()!;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.triangles,gl.STATIC_DRAW)
    this.moving=gl.createBuffer()!
    yield 'work'
    for(const s of sheets)this.paints.push(yield* this.glass.send(s))
    this.ready=true
  }
  drop(){
    const {gl}=this.glass
    for(const p of this.paints)gl.deleteTexture(p.texture);for(const b of [this.uv,this.index,this.moving])gl.deleteBuffer(b??null)
    this.paints=[];this.ready=false;this.uv=this.index=this.moving=undefined
  }
  private corners!:Int16Array<ArrayBuffer>
  private triangles!:Uint16Array<ArrayBuffer>
  private *read(raw:ArrayBuffer):Generator<Step>{
    const long=new DataView(raw).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,long))) as Head,parts:Int16Array<ArrayBuffer>[]=[]
    let from=4+long
    for(const n of head.lengths){parts.push(new Int16Array(raw.slice(from,from+n*2)));from+=n*2}
    const [uv,mean,basis,way,uses]=parts,add=(v:Int16Array,at:number,rows:number,wide:number)=>{for(let i=at+wide;i<at+rows*wide;i++)v[i]+=v[i-wide]}
    const triangles:number[]=[];let u=0,m=0,b=0,w=0
    this.sheets=head.sheets;this.pieces=[]
    for(const p of head.pieces){
      add(mean,m,p.n,2);for(let k=0;k<p.ways;k++)add(basis,b+k*p.n*2,p.n,2)
      add(way,w,p.rows,p.ways)
      const first=triangles.length,at=u
      if(p.ink){const n=p.ink;for(let i=0;i<n-1;i++)triangles.push(i,i+1,n+i,n+i+1,n+i,i+1)}
      else{
        // Which cells of the net are painted; the corners of the others aren't there.
        const [ny,nx]=p.size!,wide=nx-1,on=Uint8Array.from({length:(ny-1)*wide},(_,i)=>parseInt(p.cells![i>>2],16)>>(3-(i&3))&1),name=new Int32Array(ny*nx),has=(y:number,x:number)=>y>=0&&x>=0&&y<ny-1&&x<wide&&on[y*wide+x]>0
        let n=0
        for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(has(y,x)||has(y-1,x)||has(y,x-1)||has(y-1,x-1))name[y*nx+x]=n++
        for(let y=0;y<ny-1;y++)for(let x=0;x<wide;x++)if(has(y,x)){const a=y*nx+x;triangles.push(name[a],name[a+1],name[a+nx],name[a+nx+1],name[a+nx],name[a+1])}
        add(uv,u,p.n,2);u+=p.n*2
      }
      this.pieces.push({n:p.n,ways:p.ways,step:p.step,mean:mean.subarray(m,m+=p.n*2),basis:basis.subarray(b,b+=p.ways*p.n*2),way:way.subarray(w,w+=p.rows*p.ways),ink:!!p.ink,uv:at*2,first:first*2,count:triangles.length-first,box:p.box??[0,0,0,0],page:p.page??0,tint:p.tint??[0,0,0,0],tone:p.tone??0,tinted:!!p.tint,whole:p.whole??0,behind:p.behind??0,apart:+this.apart.includes(this.pieces.length)})
      if(this.pieces.length%16===0)yield 'work'
    }
    this.corners=uv;this.triangles=new Uint16Array(triangles)
    const many=uses.length/6;this.uses=Array.from({length:6},(_,i)=>uses.subarray(i*many,(i+1)*many))
    let start=0
    for(const s of head.streams){
      const starts=new Int32Array(s.many.length+1);s.many.forEach((n,i)=>{starts[i]=start;start+=n});starts[s.many.length]=start
      this.streams.set(s.shape+s.light,{from:s.from,last:s.many.length-1,starts,seat:s.seat})
    }
    yield 'work'
  }
  private when(tall:boolean,light:Light,t:number){
    const s=this.streams.get((tall?'tall':'wide')+light)
    if(!s)return
    // The nearest picture, and on from there towards the one on the other side of t. What can't be bent, such as a lid on its way, is so never more than half a picture off.
    const x=Math.max(0,Math.min(s.last,(t-s.from)*rate)),i=Math.round(x),u=Math.abs(x-i);return {s,i,to:x<i?i-1:i+1,u:u<.01?0:u}
  }
  // Whether there is a picture of him in this light then.
  shows(tall:boolean,light:Light,t:number){
    const s=this.streams.get((tall?'tall':'wide')+light);return !!s&&t>s.from-.5/rate&&t<s.from+(s.last+1)/rate
  }
  // The seat in the units of the room's painting, how many of them one of the drawings' pixels is, and how deep in the room it stands.
  seat(tall:boolean,light:Light,t:number):readonly number[]{
    const {s,i,to,u}=this.when(tall,light,t)!,a=s.seat[i],b=u?s.seat[to]:a;return a.map((v,k)=>v+(b[k]-v)*u)
  }
  // Draws him in one light into `into`, which is w by h: `lies` puts his units there, `fine` is how many of its pixels one of them is.
  draw(tall:boolean,light:Light,t:number,into:WebGLFramebuffer,masks:{into:WebGLFramebuffer}&Texture,lies:readonly [number,number,number,number],fine:number,lever:Texture){
    const {glass,pieces,uses:[which,row,share,much,cut,clip]}=this,{gl}=glass,{s,i,to:other,u}=this.when(tall,light,t)!,from=s.starts[i],to=s.starts[i+1],next=u?[s.starts[other],s.starts[other+1]]:[0,0]
    let size=0
    for(let k=from;k<to;k++){const p=pieces[which[k]];size+=p.n*(p.ink?4:2)}
    if(this.at.length<size)this.at=new Float32Array(Math.ceil(size*1.3))
    const {at}=this,starts:number[]=[],then:number[]=[];let o=0
    for(let k=from;k<to;k++){
      const p=pieces[which[k]];let j=-1
      for(let q=next[0];q<next[1];q++)if(which[q]===which[k]){j=q;break}
      starts.push(o);then.push(j)
      const a=row[k]*p.ways,b=j<0?a:row[j]*p.ways,n=p.n*2,base=o
      for(let c=0;c<n;c++)at[o+c]=p.mean[c]/8
      for(let w=0;w<p.ways;w++){
        const f=(p.way[a+w]+(p.way[b+w]-p.way[a+w])*u)/32767*p.step,d=w*n;if(!f)continue
        for(let c=0;c<n;c++)at[o+c]+=f*p.basis[d+c]
      }
      o+=n
      if(p.ink){
        // Two rows, the outer and the inner side. A pixel more on both, and how far across one is.
        const half=p.n/2,q=new Float32Array(p.n*4)
        for(let c=0;c<half;c++){
          const x0=at[base+c*2],y0=at[base+c*2+1],x1=at[base+(half+c)*2],y1=at[base+(half+c)*2+1],l=Math.hypot(x1-x0,y1-y0)||1e-6,wide=l*fine,ex=(x1-x0)/l/fine,ey=(y1-y0)/l/fine
          q.set([x0-ex,y0-ey,-1,wide],c*4);q.set([x1+ex,y1+ey,wide+1,wide],(half+c)*4)
        }
        at.set(q,base);o=base+p.n*4
      }
    }
    const [x,y,scale]=this.seat(tall,light,t),high=this.keys===undefined?0:press(t),paw=high?which.subarray(from,to).indexOf(this.keys!):-1
    if(paw>=0){
      // He presses a key: the fingers go up and down, the wrist lies still, the thumb hardly moves.
      const [a,b]=wrist,n=pieces[this.keys!].n*2,first=starts[paw]
      for(let c=first;c<first+n;c+=2){
        const u=Math.max(0,Math.min(1,(b-x-at[c]*scale)/(b-a))),low=Math.max(0,Math.min(1,(y+at[c+1]*scale-446)/16))
        at[c+1]-=high*u*u*(3-2*u)*(1-.75*low)/scale
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,this.moving!);gl.bufferData(gl.ARRAY_BUFFER,at.subarray(0,o),gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index!)
    // All pictures with every piece: `use` hands out their places anew each time.
    const one=(k:number,mask:boolean)=>{
      const p=pieces[which[k]],j=then[k-from],mix=(v:Int16Array)=>j<0?v[k]/255:(v[k]+(v[j]-v[k])*u)/255,m=Math.abs(cut[k])
      glass.use('piece',{paints:paints[p.page],shades:paints[p.tone],masks:mask?paints[0]:masks,lever1:lever,sheet:sheets[p.page],tones:sheets[p.tone],box:p.box,tint:p.tint,pick:[+(m===1),+(m===2),+(m===3),+(m===4)],side:mask?0:Math.sign(cut[k]),share:mix(share),only:+mask,much:p.tinted?mix(much):0,whole:p.whole,behind:p.behind,apart:p.apart})
      gl.bindBuffer(gl.ARRAY_BUFFER,this.moving!);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,starts[k-from]*4)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.uv!);gl.vertexAttribPointer(1,2,gl.SHORT,false,0,p.uv)
      gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,p.first)
    }
    const {paints,sheets}=this,all={lies,seat:[x,y,scale],flies:0,lens:[1,0,0],...levers(t)}
    gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribDivisor(0,0);gl.vertexAttribDivisor(1,0)
    // The masks first, each into a channel of its own.
    let some=false
    for(let k=from;k<to;k++)if(clip[k]){
      if(!some){some=true;gl.bindFramebuffer(gl.FRAMEBUFFER,masks.into);glass.clear();glass.blend('none');glass.use('piece',all)}
      const c=clip[k];gl.colorMask(c===1,c===2,c===3,c===4);one(k,true)
    }
    if(some)gl.colorMask(true,true,true,true)
    gl.bindFramebuffer(gl.FRAMEBUFFER,into);glass.clear();glass.blend('over');glass.use('piece',all)
    for(let k=from;k<to;k++){
      if(clip[k])continue
      const p=pieces[which[k]]
      if(!p.ink){one(k,false);continue}
      gl.disableVertexAttribArray(1);glass.use('ink',{lies});gl.bindBuffer(gl.ARRAY_BUFFER,this.moving!);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,starts[k-from]*4)
      gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,p.first);gl.enableVertexAttribArray(1)
    }
    gl.disableVertexAttribArray(1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
  }
}
