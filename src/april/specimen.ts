import {type C,sheet,paint,spot,oval,ease,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {glintTime,total} from './glassMotion.ts'
import {emptied} from '../overture/kept.ts'

// Coordinates are measured on the 1000 × 750 production drawing.
// Only the wings use the original glass drawing. The body is solid.
const upper='M0 18H393L389 211 L476 319 L473 362 L462 374 Q392 364 268 380 L143 394H0Z'
const lower='M133 715H469L476 455L473 425L468 398L465 378Q393 363 267 379L204 404L135 425Z'
type Pin={x:number,y:number,at:number}
export type Plate={im:HTMLCanvasElement,gloss:HTMLCanvasElement,x:number,y:number,w:number,h:number}
export type Wing=Plate&{sign:number,hind:boolean,pins:Pin[]}
export type Specimen={wings:Wing[],ready:boolean,prepare:()=>Generator<void>,dot:HTMLCanvasElement,flare:HTMLCanvasElement}

// Choose only clear panes. A point on a brass rim would look like a rivet.
// Each pass of the harp crosses the image in the opposite direction.
function* pinpoints(data:Uint8ClampedArray){
  const pins:Pin[]=[]
  const clear=(k:number)=>data[k+3]>209&&data[k+2]>143&&data[k+1]>145
  const ends=[0,1+Math.floor(180*(.16/3+.84/9)),1+Math.floor(180*(.32/3+.84*4/9)),total]
  const bounds=[85,192,346,603]
  for(let pass=0;pass<3;pass++){
    const band:Pin[]=[]
    const count=ends[pass+1]-ends[pass]
    for(let i=0;i<count;i++){
      if(i%16===15)yield
      let pick:Pin|undefined,best=-1
      for(let j=0;j<118;j++){
        const seed=200134*pass+130*i+j+31
        const x=Math.floor(66+868*rand(seed*2)),y=Math.floor(bounds[pass]+(bounds[pass+1]-bounds[pass])*rand(seed*2+1))
        const k=(y*1000+x)*4
        if(Math.abs(x-500)<56||Math.abs(y-377)<16||!clear(k))continue
        if(!clear(k-8)||!clear(k+8)||!clear(k-8000)||!clear(k+8000))continue
        let dist=2600
        for(const p of pins)dist=Math.min(dist,(x-p.x)**2+(y-p.y)**2)
        for(const p of band)dist=Math.min(dist,(x-p.x)**2+(y-p.y)**2)
        if(dist>best){best=dist;pick={x,y,at:0}}
        if(best>=2550)break
      }
      if(!pick)throw Error('Missing a transparent pane for light '+(pins.length+band.length))
      band.push(pick)
    }
    band.sort((a,b)=>(a.x-b.x)*(pass===1?-1:1))
    for(const pin of band){pin.at=glintTime(pins.length+1);pins.push(pin)}
  }
  return pins
}

// Render a featured glint at the current lens resolution. The particle
// system caches this same drawing at a small size for distant points.
export function drawFlare(c:C,x:number,y:number,r:number){
  c.save()
  c.translate(x,y);c.scale(r/64,r/64)
  spot(c,0,0,63,63,'#fff8ce','#ffc44e7c','#ffe09824','#ffd68400')
  paint(c,'M0 -63Q2 -2 44 0Q2 2 0 63Q-2 2 -44 0Q-2 -2 0 -63Z','#fff6cbef')
  oval(c,0,0,6,6,'#fffef6')
  c.restore()
}

function gleam(star:boolean){
  const c=sheet(128,128)
  if(star)drawFlare(c,64,64,64)
  else{
    spot(c,64,64,63,63,'#fff8ce','#ffc44e7c','#ffe09824','#ffd68400')
    oval(c,64,64,12,12,'#fffcef')
  }
  return c.canvas
}

// June borrows just the glints. Only the April and May flights need
// the full cutouts and the expensive per-pixel wing lighting map.
export function prepareSpecimen(im:HTMLImageElement):Specimen{
  let wings:Wing[]|undefined,dot=gleam(false),flare=gleam(true)
  emptied(()=>{wings=undefined;dot=gleam(false);flare=gleam(true)})
  function* prepare(){
    if(wings)return
    const cut=yield* cutWings(im)
    wings??=cut
  }
  return {get wings(){for(const _ of prepare());return wings!},get ready(){return !!wings},prepare,get dot(){return dot},get flare(){return flare}}
}

// How much of a pane is glass, by its blue and its green.
const blue=Float64Array.from({length:256},(_,v)=>ease(72,168,v)),green=Float64Array.from({length:256},(_,v)=>ease(86,174,v))
// Two steps a wing: it is cut out, and its glass is thinned. The lights take a few more.
function* cutWings(im:HTMLImageElement){
  const sample=sheet(1000,750)
  const scale=im.width/1000
  function* cut(x:number,y:number,w:number,h:number,path:string,sign:number):Generator<void,Plate>{
    const c=sheet(Math.ceil(w*scale),Math.ceil(h*scale))
    c.scale(c.canvas.width/w,c.canvas.height/h);c.translate(-x,-y)
    // Sample only what survives the cut. The bright tips of the painted
    // antennae would otherwise contribute lights that float in midair.
    for(const ctx of [c,sample]){
      ctx.save()
      if(sign===1){ctx.translate(1000,0);ctx.scale(-1,1)}
      ctx.clip(new Path2D(path))
      if(sign===1){ctx.translate(1000,0);ctx.scale(-1,1)}
      ctx.drawImage(im,0,0,1000,750)
      ctx.restore()
    }
    // Leave the brass opaque. The bluish, pale glass transmits the workshop.
    const pix=c.getImageData(0,0,c.canvas.width,c.canvas.height),a=pix.data
    yield
    for(let i=0;i<a.length;i+=4){
      if(!a[i+3])continue
      const glass=blue[a[i+2]]*green[a[i+1]]
      a[i+3]*=1-.42*glass
      a[i]*=1-.26*glass;a[i+1]*=1-.119*glass;a[i+2]*=1-.025*glass
    }
    c.putImageData(pix,0,0)
    const g=sheet(Math.ceil(w*.75),Math.ceil(h*.75))
    g.drawImage(c.canvas,0,0,g.canvas.width,g.canvas.height)
    g.globalCompositeOperation='source-in'
    g.fillStyle=tint(g,0,0,g.canvas.width,g.canvas.height,'#fff4b8','#9dddff','#ffdf7d')
    g.fillRect(0,0,g.canvas.width,g.canvas.height)
    return {im:c.canvas,gloss:g.canvas,x,y,w,h}
  }
  const wings:Wing[]=[]
  for(const sign of [-1,1])for(const hind of [true,false]){
    const part=yield* hind?cut(sign===1?523:130,360,347,355,lower,sign):
      cut(sign===1?523:20,38,457,366,upper,sign)
    wings.push({...part,sign,hind,pins:[]})
    yield
  }
  const lights=yield* pinpoints(sample.getImageData(0,0,1000,750).data)
  for(const w of wings)w.pins=lights.filter(p=>Math.sign(p.x-500)===w.sign&&(p.y>377)===w.hind)
  return wings
}

export function plate(c:C,p:Plate,shine=0){
  c.drawImage(p.im,p.x,p.y,p.w,p.h)
  if(shine>.003){
    c.save();c.globalAlpha*=shine;c.globalCompositeOperation='screen'
    c.drawImage(p.gloss,p.x,p.y,p.w,p.h);c.restore()
  }
}
