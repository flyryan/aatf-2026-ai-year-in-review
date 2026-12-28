import {unpack} from '../../overture/plates.ts'
import {CanvasTexture,LinearFilter,WebGLRenderTarget,type BufferGeometry,type Camera,type Scene,type Texture,type WebGLRenderer} from 'three'
import {Night} from '../../astra/night.ts'
import {Listening} from '../../astra/listen.ts'
import {titles} from '../../astra/titles.ts'
import {assets,safari,sheet,type Paints} from '../../overture/paint.ts'
import {loadCels} from '../../overture/stream.ts'
import type {Kit} from '../station.ts'
import {compile,proof,type Step,type View} from '../../overture/shaders.ts'
import {Loan} from './light.ts'
import {fill} from './fill.ts'
import {raise} from '../../december/raise.ts'

const plates=['winter','facades','ornament'] as const
type Plates=Record<typeof plates[number],HTMLImageElement>
export interface Art{desk:Paints,city:Plates}
export async function pictures({surely}:Pick<Kit,'surely'>):Promise<Art>{
  const [desk,city]=await Promise.all([loadCels('overture',assets),loadCels('astra',plates)])
  await Promise.all([...Object.values(desk),...Object.values(city)].map(i=>surely.decode(i)))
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
  // The body of its whale, for the one that swims out of the picture.
  body!:BufferGeometry
  private small='';
  *prepare(r:WebGLRenderer,{desk,city}:Art):Generator<Step>{
    // Nothing on it is see-through, so this changes no value and saves a pass.
    this.painted.generateMipmaps=false;this.painted.minFilter=LinearFilter;this.painted.premultiplyAlpha=true
    // Safari unpacks a picture when it is first drawn, which takes the time of
    // several frames. These four are unpacked now, away from the page. It has dropped
    // what it unpacked while they were loaded, so there each is asked for once more.
    const paints={...desk} as unknown as Record<string,HTMLImageElement|ImageBitmap>
    for(const name of ['head','tail','torso','studio'] as const){
      let done=false
      ;(safari?desk[name].decode().catch(()=>{}):Promise.resolve()).then(()=>unpack(desk[name])).then(b=>{if(this.gone)return b.close();this.unpacked.push(b);paints[name]=b;done=true},()=>{done=true})
      while(!done)yield 'wait'
    }
    this.room=new Listening(paints as unknown as Paints)
    const loan=new Loan(r),night=this.night=loan.use(g=>new Night(g,city.winter,city.facades,city.ornament))
    loan.back(night.renderer)
    // At first it draws its passes one at a time, each in a step of its own.
    const to=this.to;let pass=0,turn:number|undefined
    // It draws through the hall's renderer, and its last pass into our texture.
    ;(night as unknown as {renderer:unknown}).renderer={info:{reset(){}},setSize(){},capabilities:r.capabilities,
      setRenderTarget:(t:WebGLRenderTarget|null)=>r.setRenderTarget(t??to),render:(s:Scene,c:Camera)=>{if(turn===undefined||turn===pass)r.render(s,c);pass++}}
    yield 'work'
    for(const t of (night as unknown as {plates:Texture[]}).plates)if(t.image instanceof HTMLImageElement)yield* fill(r,t)
    this.body=(yield* raise(night))!
    // Its last pass goes to the screen in the film and into our texture here, which
    // takes another shader.
    const views=night.views.map(([scene,camera,at,without]):View=>[scene,camera,at??to,without])
    night.resize(48,27);to.setSize(48,27)
    yield* compile(r,views);yield* proof(r,views)
    // Three.js settles the order of see-through parts at their first draw. This
    // is the order the film itself has.
    for(const t of [10.41,32.45,35.75,46.82]){
      night.prepare(t,48,27);yield 'work'
      for(turn=0;;turn++){pass=0;night.render(t,48,27);r.setRenderTarget(null);yield 'work';if(turn>=pass-1)break}
    }
    turn=undefined
    // Chrome sends a painting to the card when a canvas that it was drawn on is read, and
    // keeps the size it was drawn in first. So each is drawn once where the film has it.
    // Safari would only have more to paint before it can send the first picture.
    const c=this.desk,{canvas}=c,real=c.drawImage as (...a:unknown[])=>void;canvas.width=480;canvas.height=270
    if(!safari)try{
      for(let n=0,all=1;n<all;n++){
        let i=0;c.drawImage=(...a:unknown[])=>{if(i++===n)real.apply(c,a)}
        this.paint(0,480,270);all=i;real.call(c,canvas,0,0,1,1,0,0,1,1);yield 'work'
      }
    }finally{delete (c as Partial<typeof c>).drawImage}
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
        const {canvas}=this.desk,step=t-this.last,even=step>0&&step<.05&&Math.abs(step-this.pace)<.006,runs=step>0&&step<.1
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;this.painted.dispose();this.ahead=NaN}
        // A picture a fraction of a frame off is this one. After a jump there is none. If a picture
        // came late, the one that was meant for its place is shown: to paint another and send it at
        // once takes Safari 15 to 35 ms, so that the next is late as well, and so on for seconds.
        if(!(Math.abs(this.ahead-t)<(runs||isNaN(step)?.02:.009)))this.paint(t,w,h)
        this.painted.needsUpdate=true;r.initTexture(this.painted)
        const next=even?step:runs?Math.min(step,this.pace>0?this.pace:step,.034):NaN
        this.ahead=NaN;this.pace=step;this.last=t
        if(t+next<inside)this.paint(this.ahead=t+next,w,h)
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
