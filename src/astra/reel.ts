import {CanvasTexture,DoubleSide,Mesh,PerspectiveCamera,Scene,ShaderMaterial,Texture} from 'three'
import {sheet,type as word} from '../overture/paint.ts'
import {rand,smooth} from '../stage/math.ts'
import type {Night} from './night.ts'
import {aim,axle,feed,format,loopLength,pitch,rack,radius,speed} from './roller.ts'
import {drive,flatbed,threading} from './projector.ts'
import {vertexShader,fragmentShader} from './stock.ts'

function numbering(c=sheet(1024,512)){
  c.fillStyle='#000';c.fillRect(0,0,1024,512)
  for(let j=0;j<8;j++){
    const y=32*j+22
    const n=String(24+j).padStart(3,'0')
    for(let side=0;side<2;side++){
      const row=y+side*256
      const label=side?'A A T F    •    2 0 2 6':'A S T R A    •    1 2    1 1'
      word(c,label,38,row,18,'#fff','600 Jet')
      word(c,'◀   '+n,961,row,20,'#fff','600 Jet','right')
      for(let k=0;k<49;k++){
        const w=rand(131*k+j*11)>.624?5:2
        c.fillRect(363+k*6,row-14,w,14)
      }
      c.beginPath();c.moveTo(705,row-7);c.lineTo(835,row-7)
      c.lineWidth=3;c.strokeStyle='#ddd';c.stroke()
    }
  }
  return c.canvas
}

function picture(img:HTMLImageElement){
  const tex=new Texture(img)
  tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true
  return tex
}

// An adjoining scene can continue the physical strip beyond frame seven.
// The original master and its loop do not supply an archive.
export type ArchivePass={
  image:HTMLCanvasElement,travel:number,speed:number,blur:number,scan:number,
  aim:(camera:PerspectiveCamera,ratio:number)=>void
}
export class Reel{
  private paper?:CanvasTexture
  private scene=new Scene()
  private camera=new PerspectiveCamera(30,1,.08,64)
  private material:ShaderMaterial
  private drums:Mesh[]=[]
  private aspect=0
  private plate:CanvasTexture
  private plateWidth=0
  private plateHeight=0
  private wide:Texture
  private tall:Texture
  private archive:Texture
  private label=new CanvasTexture(numbering())
  private city:Night
  constructor(city:Night,live:HTMLCanvasElement,wide:HTMLImageElement,tall:HTMLImageElement,archive:HTMLImageElement){
    this.city=city
    this.plate=new CanvasTexture(live)
    this.plate.flipY=false
    this.plate.anisotropy=4
    this.label.flipY=false
    this.wide=picture(wide)
    this.tall=picture(tall)
    this.archive=picture(archive)
    this.material=new ShaderMaterial({vertexShader,fragmentShader,side:DoubleSide,uniforms:{
      grain:city.uniforms.paper,live:{value:this.plate},indexPrint:{value:this.wide},looping:{value:0},
      broadsheet:{value:this.archive},lensFocus:{value:-1},scan:{value:-1},
      intaglio:{value:this.archive},edges:{value:this.label},pull:{value:0},tall:{value:0},shutter:{value:0},travel:{value:0},extent:{value:1},row:{value:1}
    }})
  }
  // After a stop of the graphics process its canvas is empty too.
  relabel(){
    const c=this.label.image.getContext('2d')!
    // Its settings are lost as well, until it gets another width (kept.ts).
    const {canvas}=c,{width}=canvas
    canvas.width=1;canvas.width=width;numbering(c)
    this.label.needsUpdate=true
  }
  // Advance the live texture only while the desk on the film changes.
  // Once the stock moves, the same exposure runs through the machine.
  expose(){
    // Unlike a 2D canvas, a WebGL texture has immutable storage. A phone
    // can rotate between the rehearsal and the first frame on the stock.
    const live=this.plate.image as HTMLCanvasElement
    if(live.width!==this.plateWidth||live.height!==this.plateHeight){
      if(this.plateWidth)this.plate.dispose()
      this.plateWidth=live.width
      this.plateHeight=live.height
    }
    this.plate.needsUpdate=true
  }
  private clear(){
    for(const m of this.scene.children)(m as Mesh).geometry.dispose()
    this.scene.clear()
    this.drums.length=0
  }
  private fit(aspect:number){
    this.clear()
    const {edge,row,picture,tall}=format(aspect)
    const u=this.material.uniforms
    u.extent.value=picture;u.tall.value=Number(tall);u.row.value=row
    u.indexPrint.value=tall?this.tall:this.wide
    this.aspect=aspect
    this.scene.add(new Mesh(flatbed(edge),this.material))
    for(const side of [-1,1]){
      const shaft=new Mesh(drive(row),this.material)
      shaft.position.set(axle*side,0,-radius)
      this.scene.add(shaft)
      this.drums.push(shaft)
    }
    this.scene.add(new Mesh(threading(edge),this.material))
  }
  // The same for the film stock, once it has the shape of the frame.
  view(w:number,h:number){
    if(this.aspect!==w/h)this.fit(w/h)
    return [this.scene,this.camera,this.city.lens.exposure] as const
  }
  get prints(){return [this.label,this.material.uniforms.indexPrint.value as Texture,this.archive]}
  render(t:number,w:number,h:number,low:boolean,loop=false,extra?:ArchivePass){
    const {city,scene,camera}=this
    const {renderer,lens}=city
    if(this.aspect!==w/h)this.fit(w/h)
    city.resize(w,h)
    const loader=aim(camera,t,w/h,low,loop)
    const {pull,travel,shutter,looping,broadsheet,lensFocus,scan}=this.material.uniforms
    lensFocus.value=extra?.blur??-1
    scan.value=extra?.scan??-1
    if(extra){
      if(this.paper?.image!==extra.image){
        this.paper?.dispose()
        const p=this.paper=new CanvasTexture(extra.image)
        p.flipY=false;p.anisotropy=4
        broadsheet.value=p
      }
      extra.aim(camera,w/h)
    }
    looping.value=Number(loop)
    pull.value=loader
    travel.value=extra?.travel??feed(t,low,loop)
    shutter.value=(extra?.speed??speed(t,low,loop))/96
    for(const drum of this.drums)drum.rotation.y=(pitch/2-travel.value)/radius
    renderer.info.reset()
    renderer.setRenderTarget(lens.exposure)
    renderer.render(scene,camera)
    const emulsion=smooth(rack-.15,rack+.55,t)*(loop?1-smooth(loopLength-.81,loopLength,t):1)
    lens.finish(renderer,0,Math.min(w,h)*.0038*loader,emulsion)
    return city.canvas
  }
  dispose(){
    this.clear()
    this.plate.dispose();this.wide.dispose();this.tall.dispose();this.archive.dispose()
    this.label.dispose();this.paper?.dispose();this.material.dispose()
  }
}
