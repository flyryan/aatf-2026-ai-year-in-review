import * as T from 'three'
import {LightField,particles,trailVertex,trailFragment,sparksVertex,sparksFragment} from './particles.ts'
import {segments,type FlowMap,type FlowPose} from './flow-map.ts'
import {center,screenVertex,tunnelFragment} from './entrance.ts'
import {Library} from './library.ts'
import {water} from './light.ts'
import {type Ascent,surfaceTime,homing} from './ascent.ts'
import {observatoryFragment} from './observatory.ts'
import {meniscus} from './breach.ts'
import {smooth} from '../stage/math.ts'
import {compile,proof,upload,type Step} from '../overture/shaders.ts'

type Uniforms=Record<string,T.IUniform>
type Layer=T.Mesh<T.BufferGeometry,T.ShaderMaterial>

// Inverse lookup turns the streamline clock into distance along the
// curve. A highlight accelerates as it approaches the axis and streams
// out along +z or −z, even on a frame reached by dragging the playhead.
export function inverseClock(map:FlowMap){
  const n=256,table=new Float32Array((n+1)*map.count)
  map.labels.forEach(({speed},j)=>{
    const offset=j*(segments+1)
    let p=0
    for(let i=0;i<=n;i++){
      const t=i/n*speed
      while(p<segments-1&&map.clocks[offset+p+1]<t) p++
      const a=map.clocks[offset+p],b=map.clocks[offset+p+1]
      table[j*(n+1)+i]=Math.min(1,(p+(t-a)/(b-a))/segments)
    }
  })
  return table
}
export function clockTexture(map:FlowMap){
  return new T.DataTexture(inverseClock(map),257,map.count,T.RedFormat,T.FloatType)
}

const poolFragment=water+`
varying vec2 xy;
uniform float seconds;
uniform vec4 pool;
uniform float turntable;
void main(){
  vec2 p=(xy-pool.xy)/pool.zw;
  p.y=-p.y;
  if(dot(p,p)>1.)discard;
  p=turn(turntable)*p;
  float elapsed=max(0.,seconds-29.);
  float now=29.+.079*elapsed+.737*(1.-exp(-1.25*elapsed));
  float quiet=smoothstep(29.2,33.1,seconds);
  float glow=smoothstep(33.68,36.48,seconds)*(1.-smoothstep(41.,46.2,seconds));
  float intensity=1.037-.97*quiet+.71*glow;
  vec3 color=whorl(p,now,.9,intensity);
  color*=1.-.73*quiet;
  vec3 lights=vec3(1.,.625,.21)*exp(-21.*p.x*p.x)*exp(-1.46*p.y*p.y);
  gl_FragColor=vec4(color+lights*(.24*glow),1.-smoothstep(.978,1.,length(p)));
}`

// The room and whoever is painted by hand in front of it, each pixel as it is.
const behind=`
varying vec2 xy;
uniform sampler2D scene;
uniform sampler2D figure;
void main(){
  vec4 near=texture2D(figure,xy*.5+.5);
  gl_FragColor=near+texture2D(scene,xy*.5+.5)*(1.-near.a);
}`

function sheer<X extends T.Texture>(s:X){
  s.minFilter=s.magFilter=T.LinearFilter;s.generateMipmaps=false;s.premultiplyAlpha=true
  return s
}
// Three allocates a texture once, at its first size. Release it so the next
// frame isn't squeezed into the old one.
function fit(s:T.Texture,w:number,h:number){
  const picture=s.image as {width:number,height:number}
  if(picture.width===w&&picture.height===h)return
  s.dispose();picture.width=w;picture.height=h;s.needsUpdate=true
}
function layer(g:T.BufferGeometry,uniforms:Uniforms,vertexShader:string,fragmentShader:string,
    order:number){
  const shine=order>1
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,
    depthWrite:false,transparent:true,side:T.DoubleSide,
    blending:shine?T.AdditiveBlending:T.NormalBlending})
  mat.forceSinglePass=true
  const item=new T.Mesh(g,mat)
  item.renderOrder=order;item.frustumCulled=false
  return item
}

export class Optics{
  private renderer:T.WebGLRenderer
  private library:Library
  private identity=new T.Camera()
  private wave=new T.Scene()
  private vortex=new T.Scene()
  private dive=new T.Scene()
  private room=new T.Scene()
  private surface=new T.Scene()
  // What the water's surface bends stays on the graphics card. Only the figure
  // is painted by hand and has to be copied there.
  private under={scene:{value:sheer(new T.FramebufferTexture(1,1))},
    figure:{value:sheer(new T.CanvasTexture(document.createElement('canvas')))}}
  private field=new LightField()
  private dome={
    glass:{value:new T.Texture()},origin:{value:new T.Vector4()},angles:{value:new T.Vector4()},
    film:{value:new T.Vector3()},screen:{value:new T.Vector2()},home:{value:0}
  }
  private u={
    ...this.field.uniform,moment:{value:clockTexture(this.field.map)},
    pool:{value:new T.Vector4()},turntable:{value:0},seconds:{value:0},width:{value:1},aspect:{value:1},
    ratio:{value:1},lens:{value:1},center:{value:new T.Vector2()},curl:{value:new T.Vector4()}
  }
  private width=1
  private height=1
  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,books:HTMLImageElement,dome:HTMLImageElement,library=new Library(books)){
    this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
    this.renderer.setClearColor(0x000000,0)
    this.library=library
    this.dome.glass.value.image=dome
    this.dome.glass.value.needsUpdate=true
    const u=this.u
    this.dry()
    const back=layer(new T.PlaneGeometry(2,2),this.under,screenVertex,behind,0)
    back.material.blending=T.CustomBlending
    back.material.blendSrc=T.OneMinusDstAlphaFactor;back.material.blendDst=T.OneFactor
    this.surface.add(back,layer(new T.PlaneGeometry(2,2),{...u,scene:this.under.scene},screenVertex,meniscus,0))
    this.room.add(layer(new T.PlaneGeometry(2,2),{...u,...this.dome},screenVertex,observatoryFragment,0))
    u.moment.value.needsUpdate=true
    this.dive.add(layer(new T.PlaneGeometry(2,2),u,screenVertex,tunnelFragment,0))
    this.wave.add(layer(new T.PlaneGeometry(2,2),u,screenVertex,poolFragment,0))
    this.vortex.add(layer(particles(true),u,trailVertex,trailFragment,2),
      layer(particles(false),u,sparksVertex,sparksFragment,3))
  }
  resize(w:number,h:number){
    this.width=w;this.height=h
    this.u.width.value=w;this.u.ratio.value=this.u.aspect.value=w/h
    this.renderer.setSize(w,h,false)
    this.dry()
  }
  *warm():Generator<Step>{
    const flat=[this.surface,this.room,this.dive,this.wave,this.vortex].map(s=>[s,this.identity] as const)
    const views=[...flat,...this.library.views]
    yield* compile(this.renderer,views)
    yield* upload(this.renderer,[this.dome.glass.value])
    yield* proof(this.renderer,views)
    this.hall(11.7)
  }
  tunnel(t:number){
    const w=this.width,h=this.height
    const [x,y]=center(t,w,h)
    this.u.seconds.value=t;this.u.center.value.set(x*2/w-1,1-y*2/h)
    this.renderer.render(this.dive,this.identity)
    return this.renderer.domElement
  }
  hall(t:number){
    this.library.draw(this.renderer,t,this.width,this.height)
    return this.renderer.domElement
  }
  // From the first haze until the lens is out of the water.
  wet(t:number){
    const on=t>=29.67&&t<=30.96
    if(!on)this.dry()
    return on
  }
  private dry(){for(const {value} of Object.values(this.under))fit(value,1,1)}
  cross(t:number,p:Ascent,veiled:boolean,paint?:(c:CanvasRenderingContext2D)=>void){
    const r=this.renderer,{scene,figure}=this.under,w=this.width,h=this.height
    const [back,water]=this.surface.children
    // Three copies into the last texture unit it used, which may hold another.
    const keep=()=>{r.state.activeTexture(r.getContext().TEXTURE0);r.copyFramebufferToTexture(scene.value)}
    if(paint){
      const c=(figure.value.image as HTMLCanvasElement).getContext('2d')!
      fit(figure.value,w,h);c.clearRect(0,0,w,h);paint(c)
      figure.value.needsUpdate=true
    }else fit(figure.value,1,1)
    fit(scene.value,w,h)
    this.ascent(t,p);keep()
    // The flume is in front, so the room goes in behind it.
    if(veiled)this.portal(t);else r.clear()
    r.autoClear=false;r.render(back,this.identity);r.autoClear=true
    keep()
    this.u.seconds.value=t
    r.render(water,this.identity)
    return r.domElement
  }
  ascent(t:number,p:Ascent){
    this.u.seconds.value=t
    this.u.turntable.value=p.q.turn+.085*(33.31-t)
    this.dome.origin.value.set(p.x,p.y,p.z,1-smooth(surfaceTime-.23,surfaceTime+.14,t))
    this.dome.angles.value.set(p.cy,p.sy,p.cp,p.sp)
    this.dome.film.value.set(p.u,p.v,p.f)
    this.dome.screen.value.set(p.w,p.h)
    this.dome.home.value=smooth(...homing,t)
    this.renderer.render(this.room,this.identity)
    return this.renderer.domElement
  }
  portal(t:number){
    this.library.portal.draw(this.renderer,t,this.width,this.height)
    return this.renderer.domElement
  }
  pool(t:number,x:number,y:number,rx:number,ry:number,turn:number){
    this.u.turntable.value=turn
    this.u.seconds.value=t
    this.u.pool.value.set(2*x/this.width-1,1-2*y/this.height,2*rx/this.width,2*ry/this.height)
    this.renderer.render(this.wave,this.identity)
    return this.renderer.domElement
  }
  flow(p:FlowPose,x:number,y:number,diameter:number){
    const w=this.width,h=this.height
    this.field.set(p)
    this.u.curl.value.set(x/w,y/h,diameter/w,diameter/h)
    this.renderer.render(this.vortex,this.identity)
    return this.renderer.domElement
  }
  dispose(){
    this.library.dispose()
    this.field.dispose()
    this.u.moment.value.dispose()
    this.dome.glass.value.dispose()
    for(const {value} of Object.values(this.under))value.dispose()
    for(const s of [this.dive,this.wave,this.vortex,this.room,this.surface]){
      for(const item of s.children){
        const mesh=item as Layer
        mesh.material.dispose()
        mesh.geometry.dispose()
      }
    }
    this.renderer.dispose()
  }
}
