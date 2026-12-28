import {type C,ease,paint,sheet} from '../overture/paint.ts'
import type {PaintBreak} from '../overture/stream.ts'
import {rand} from '../stage/math.ts'
import {type Lens,camera} from './lens.ts'
import {type Meadow,meadow} from './meadow.ts'
import {mill} from './mill.ts'
import type {Plates} from './reel.ts'
import {halved} from '../overture/near.ts'
import {finish} from '../overture/steps.ts'
import {emptied} from '../overture/kept.ts'

function horizon(c:C,v:Lens,plate:HTMLImageElement,t:number){
  const {w,h,hy}=v
  // Align the sea horizon with the pinhole camera's vanishing line.
  const H=h*(1.285+.019*v.drift)*Math.max(1,w/h*.538),W=H*16/9
  const x=(w-W)*(.398+.014*v.drift),y=hy-.68*H
  c.drawImage(plate,x,y,W,H)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<79;i++){
    const cx=W*(rand(i*.56)*.44+.018)+x,cy=hy+H*(rand(i+56)*.315+.027)
    const phase=t*2.04+rand(i+.5)*17.1
    c.fillStyle='rgba(255,246,194,'+(.09+.084*Math.cos(phase))+')'
    c.fillRect(cx+H*.01*Math.sin(phase),cy,rand(13+i)*.024*H,Math.max(1,H*.002))
  }
  c.restore()
}
function gull(c:C,x:number,y:number,k:number,phase:number){
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(.18*Math.cos(phase*.42))
  const flap=7*Math.sin(phase)+4*Math.sin(phase*1.27)
  for(const s of [-1,1]){
    c.save()
    c.scale(s,1)
    const p=new Path2D()
    p.moveTo(-1,3);p.quadraticCurveTo(7,-12-flap,14,-11-flap*.87)
    p.lineTo(29,-6-flap*1.39);p.lineTo(14,-8-flap*.87)
    p.quadraticCurveTo(7,-6-flap,2,5);p.closePath()
    paint(c,p,s<0?'#fffef0':'#e7e2d7',.72,'#354453')
    c.restore()
  }
  paint(c,'M-12 1L-6 4Q-3 0 2 2L7 0L13 3L7 3Q3 9 -7 6Z','#fff7ec',.62,'#394656')
  c.restore()
}
// The tooth of the paper, 0 to 6. The bits have to lose their sign first: a negative
// remainder draws every other band of 211 rows lighter than its neighbours.
export const grain=(i:number)=>((i*6361^(i*12463>>>6))>>>0)%7
// Convert the first camera exposure to warm graphite before playback. Using
// this frame keeps every fence rail and sail registered through the bloom.
function* drawing(source:C){
  const {width:w,height:h}=source.canvas,c=sheet(w,h)
  // The page waits for what it reads back, and for all that the graphics card still has to paint
  // before it. So the picture is cut into strips first, one a step, and read when the card is done
  // with them. Each is read once: Chrome moves a sheet that is read again and again to main memory.
  const img=c.createImageData(w,h),rgba=img.data,strips:C[]=[]
  for(let y=0;y<h;y+=128){
    const strip=sheet(w,Math.min(128,h-y))
    strip.drawImage(source.canvas,0,-y);strips.push(strip);yield
  }
  for(const [i,strip] of strips.entries()){
    rgba.set(strip.getImageData(0,0,w,strip.canvas.height).data,i*128*w*4)
    yield
  }
  const field=new Float32Array(w*h)
  const d=Math.max(1,Math.round(h/520))
  // A line of pencil looks at the light to its left and above it, never below.
  const rows=(from:number,to:number)=>{for(let y=from;y<to;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    field[i]=rgba[i*4]*.3+rgba[i*4+1]*.58+rgba[i*4+2]*.12
    const edge=Math.abs(field[i]-field[x<d?i:i-d])+Math.abs(field[i]-field[Math.max(0,i-d*w)])
    const tone=(255-field[i])*.217-8
    const n=Math.min(188,Math.max(0,edge*1.45+tone+grain(i)+((x+y)%8===0?tone*.43:0)))
    rgba[i*4]=251-n;rgba[i*4+1]=234-n;rgba[i*4+2]=202-.94*n;rgba[i*4+3]=255
  }}
  for(let y=0;y<h;y+=32){rows(y,Math.min(h,y+32));yield}
  c.putImageData(img,0,0)
  return c.canvas
}
export class Coast {
  private ground?:Meadow
  private sketch?:HTMLCanvasElement
  private wash=sheet(1,1)
  private dimensions=''
  private plates:Plates
  constructor(plates:Plates){
    this.plates=plates
    // It stays to the end: drawing the sketch again would hold up a jump back here.
    emptied(me=>{me.ground=me.sketch=undefined},this)
  }
  // In parts for the seconds before it, all at once for a picture of the film.
  private *parts(c:C,w:number,h:number,t:number){
    const lens=camera(w,h,t)
    // The wash reaches the sails before they turn. Hold the far side of
    // the sketch until the color reaches it, so no contour doubles up.
    const theta=-.805-Math.max(0,t-2.36)**1.16*.726
    const wind=Math.max(0,t-3.12)
    horizon(c,lens,this.plates.coast,wind)
    yield
    yield* this.ground!.floor(c,lens,theta)
    yield
    const flight=wind*.063
    for(let i=0;i<3;i++){
      const x=w*(.091+flight-.066*i)
      const y=h*(.526+.045*Math.cos(wind*.83+i)+.042*i)
      gull(c,x,y,(i===0?.038:.022)*h/27,wind*3.52+i)
    }
    mill(c,lens,this.plates.plaster,theta)
    yield
    this.ground!.plants(c,lens,wind)
  }
  private scene(c:C,w:number,h:number,t:number){finish(this.parts(c,w,h,t))}
  // The six-megapixel field, camera exposure and pencil conversion can
  // each take a frame. Publish the sketch only after all three finish.
  private *layers(w:number,h:number,[grass,trail]:(HTMLImageElement|ImageBitmap)[]=[this.plates.meadow,this.plates.trail]){
    if(!this.ground){
      this.ground=yield* meadow(grass,trail)
      yield
    }
    const key=w+'x'+h
    if(!this.sketch||this.dimensions!==key){
      const factor=Math.min(1,1600/Math.max(w,h))
      const c=sheet(Math.round(w*factor),Math.round(h*factor))
      yield* this.parts(c,c.canvas.width,c.canvas.height,0)
      yield
      const sketch=yield* drawing(c)
      this.sketch=sketch;this.wash=c;this.dimensions=key
    }
    return this.sketch
  }
  async prepaint(w:number,h:number,pause:PaintBreak){
    const tiles=this.ground?undefined:await Promise.all([halved(this.plates.meadow),halved(this.plates.trail)]),layers=this.layers(w,h,tiles)
    try{while(!layers.next().done)await pause()}
    finally{for(const tile of tiles??[])if('close' in tile)tile.close()}
  }
  postcard(w:number,h:number){
    if(this.sketch&&this.dimensions===w+'x'+h)return this.sketch
    const layers=this.layers(w,h)
    let layer=layers.next()
    while(!layer.done)layer=layers.next()
    return layer.value
  }
  draw(c:C,w:number,h:number,t:number,reduced:boolean){
    const card=this.postcard(w,h)
    const color=reduced?+(t>=2.42):ease(1.69,3.61,t)
    if(!color){c.drawImage(card,0,0,w,h);return}
    this.scene(c,w,h,reduced?3.8:t)
    if(color<1){
      const q=this.wash,W=q.canvas.width,H=q.canvas.height
      const [x,y]=camera(W,H,0).p(-.55,8.7,27)
      const radius=Math.hypot(Math.max(W-x,x),Math.max(H-y,y))
      q.save();q.drawImage(card,0,0)
      const g=q.createRadialGradient(x,y,0,x,y,radius*color*1.62)
      g.addColorStop(0,'#000');g.addColorStop(.63,'#000')
      g.addColorStop(.86,'#00000061');g.addColorStop(1,'#00000000')
      q.globalCompositeOperation='destination-out';q.fillStyle=g;q.fillRect(0,0,W,H)
      q.restore();c.drawImage(q.canvas,0,0,w,h)
    }
  }
}
