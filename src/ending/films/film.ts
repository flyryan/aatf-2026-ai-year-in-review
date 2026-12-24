import {unpack} from '../../overture/plates.ts'
import {BufferGeometry,CanvasTexture,LinearFilter,Mesh,WebGLRenderTarget,type Camera,type ShaderMaterial,type Scene,type Texture,type WebGLRenderer} from 'three'
import {Night} from '../../astra/night.ts'
import type {Build} from '../../astra/build.ts'
import {Listening} from '../../astra/listen.ts'
import {titles} from '../../astra/titles.ts'
import {assets,sheet,type Paints} from '../../overture/paint.ts'
import {decode,loadCels} from '../../overture/stream.ts'
import {compile,proof,type Step} from '../../overture/shaders.ts'
import {Loan} from './light.ts'
import {fill} from './fill.ts'

const none=new BufferGeometry()
const plates=['winter','facades','ornament'] as const
type Plates=Record<typeof plates[number],HTMLImageElement>
export interface Art{desk:Paints,city:Plates}
export async function pictures():Promise<Art>{
  const [desk,city]=await Promise.all([loadCels('overture',assets),loadCels('astra',plates)])
  await Promise.all([...Object.values(desk),...Object.values(city)].map(decode))
  return {desk,city}
}
// Astra's film leaves the desk here. Its own code does the same.
const inside=9.6
// Astra's film by its own code, for the pane. The desk is painted on a canvas.
// The city is drawn by the hall's renderer into a texture: a canvas that goes
// from one renderer to the other takes longer than everything else in a frame.
// The desk has to go that way. The card is done painting a moment later, and a
// canvas sent before that holds up the page. So each frame sends the picture
// that was painted during the last one, and paints the next.
export class Answer{
  private readonly desk=sheet(2,2)
  private readonly painted=new CanvasTexture(this.desk.canvas)
  private room!:Listening
  private night!:Night
  private to=new WebGLRenderTarget(2,2,{depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  private shows=NaN
  private readonly unpacked:ImageBitmap[]=[]
  // Which moment is on the canvas already, when the last one was, and how far apart they are.
  private ahead=NaN
  private last=NaN
  private pace=0
  private gone=false
  private small='';
  *prepare(r:WebGLRenderer,{desk,city}:Art,calm:()=>Generator<Step>):Generator<Step>{
    // Nothing on it is see-through, so this changes no value and saves a pass.
    this.painted.generateMipmaps=false;this.painted.minFilter=LinearFilter;this.painted.premultiplyAlpha=true
    // Safari unpacks a picture when it is first drawn, which takes the time of
    // several frames. These four are unpacked now, away from the page.
    const paints={...desk} as unknown as Record<string,HTMLImageElement|ImageBitmap>
    for(const name of ['head','tail','torso','studio'] as const){
      let done=false
      unpack(desk[name]).then(b=>{if(this.gone)return b.close();this.unpacked.push(b);paints[name]=b;done=true},()=>{done=true})
      while(!done)yield 'wait'
    }
    this.room=new Listening(paints as unknown as Paints)
    const loan=new Loan(r),night=this.night=loan.use(g=>new Night(g,city.winter,city.facades,city.ornament))
    loan.back(night.renderer)
    const to=this.to
    // It draws through the hall's renderer, and its last pass into our texture.
    ;(night as unknown as {renderer:unknown}).renderer={info:{reset(){}},setSize(){},capabilities:r.capabilities,
      setRenderTarget:(t:WebGLRenderTarget|null)=>r.setRenderTarget(t??to),render:(s:Scene,c:Camera)=>r.render(s,c)}
    yield 'work'
    for(const t of (night as unknown as {plates:Texture[]}).plates)if(t.image instanceof HTMLImageElement)yield* fill(r,t)
    // Its sets are drawn up by its own code, one building at a time. What the
    // card needs of each comes afterwards, in steps of its own, unless that code
    // looks at it first.
    const drawn:Mesh[]=[],open=night as unknown as {part:Night['part'],paint:ShaderMaterial}
    open.part=(b:Build,parent=night.scene)=>{
      const m=new Mesh(none,open.paint),as={configurable:true,enumerable:true}
      Object.defineProperty(m,'geometry',{...as,get(){const value=b.geometry();Object.defineProperty(m,'geometry',{...as,writable:true,value});return value}})
      parent.add(m);drawn.push(m);return m
    }
    try{
      const has=night as unknown as {current?:unknown,singer?:unknown}
      for(let more=true;more;){
        // The whale comes next. It is one piece of about 30 ms and can't be divided.
        if(has.current&&!has.singer)yield* calm()
        more=night.build();yield 'work'
        for(let next=drawn.shift();next;next=drawn.shift())if(next.geometry.index)yield 'work'
      }
    // Somebody has jumped on: what is not drawn up yet never has to be.
    }finally{for(const m of drawn)Object.defineProperty(m,'geometry',{writable:true,value:none})}
    const views=night.views
    night.resize(48,27);to.setSize(48,27)
    yield* compile(r,views);yield* proof(r,views)
    // Three.js settles the order of see-through parts at their first draw. This
    // is the order the film itself has.
    for(const t of [10.41,32.45,35.75,46.82]){night.render(t,48,27);r.setRenderTarget(null);yield 'work'}
    this.desk.canvas.width=480;this.desk.canvas.height=270
    this.paint(0,480,270);this.ahead=0;yield 'work'
    for(const till=performance.now()+20;performance.now()<till;)yield 'wait'
  }
  private paint(t:number,w:number,h:number){
    const {desk:c}=this
    c.fillStyle='#071426';c.fillRect(0,0,w,h)
    this.room.draw(c,t,false);titles(c,t)
  }
  // `t` on the film's own clock. The same moment is not drawn twice.
  at(r:WebGLRenderer,t:number,w:number,h:number):Texture{
    const city=t>=inside,same=this.shows===t&&this.small===w+'x'+h
    if(!same){
      this.shows=t;this.small=w+'x'+h
      if(city){
        if(this.to.width!==w||this.to.height!==h)this.to.setSize(w,h)
        this.night.render(t,w,h);r.setRenderTarget(null)
      }else{
        const {canvas}=this.desk,step=t-this.last,even=step>0&&step<.05&&Math.abs(step-this.pace)<.006
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;this.painted.dispose();this.ahead=NaN}
        // A picture a fraction of a frame off is this one. After a jump there is none.
        if(!(Math.abs(this.ahead-t)<.009))this.paint(t,w,h)
        this.painted.needsUpdate=true;r.initTexture(this.painted)
        this.ahead=NaN;this.pace=step;this.last=t
        if(even&&t+step<inside)this.paint(this.ahead=t+step,w,h)
      }
    }
    return city?this.to.texture:this.painted
  }
  dispose(){
    this.gone=true;this.painted.dispose();this.desk.canvas.width=this.desk.canvas.height=1;this.to.dispose()
    for(const b of this.unpacked)b.close()
    if(!this.night)return
    ;(this.night as unknown as {renderer:unknown}).renderer={dispose(){}}
    this.night.dispose()
  }
}
