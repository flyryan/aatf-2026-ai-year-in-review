import * as T from 'three'
import {rand} from '../stage/math.ts'
import {Filaments,projection,tubeVertex,tubeFragment,washVertex,washFragment} from './filaments.ts'
import {segments,type FlowMap,type FlowPose} from './flow-map.ts'
import {center,screenVertex,tunnelFragment} from './entrance.ts'
import {Library} from './library.ts'
import {water} from './light.ts'

type Uniforms=Record<string,T.IUniform>
type Layer=T.Mesh<T.BufferGeometry,T.ShaderMaterial>

// Inverse lookup turns the streamline clock into distance along the
// curve. A highlight accelerates as it approaches the axis and streams
// out along +z or −z, even on a frame reached by dragging the playhead.
export function clockTexture(map:FlowMap){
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
  return new T.DataTexture(table,n+1,map.count,T.RedFormat,T.FloatType)
}

function sparks(map:FlowMap){
  const count=3170,g=new T.InstancedBufferGeometry()
  const heat=[]
  for(let i=0;i<count;i++){
    const row=i%map.count
    heat.push(row,rand(31*i+3),map.labels[row].speed,rand(i*99+234))
  }
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  g.setAttribute('heat',new T.InstancedBufferAttribute(new Float32Array(heat),4))
  g.setIndex([0,1,2,2,1,3])
  g.instanceCount=count
  return g
}
const sparksVertex=`
uniform sampler2D moment;
uniform vec4 curl;
uniform float lens,width,aspect;
attribute vec4 heat;
varying vec4 arc;
`+projection+`
void main(){
  float life=fract(heat.y+phase.x/heat.z);
  float f=life*256.;
  int i=int(f),n=int(heat.x);
  float k=mix(texelFetch(moment,ivec2(i,n),0).x,
    texelFetch(moment,ivec2(i+1,n),0).x,fract(f));
  float wake=smoothstep(.0,.43,phase.y-.73*k-heat.w*.44);
  if(wake<.01){gl_Position=vec4(-3.,0.,0.,1.);return;}
  float brilliant=pow(heat.w,33.);
  vec4 p=along(k,n,(heat.y-.5)*(.28+.72*heat.w));
  vec3 b=sceneSpace(p);
  b.z-=.11;
  float projected=curl.z*width;
  float size=max(1.6, (.0029+.0042*heat.w+.0114*brilliant)*projected*phase.w);
  vec2 xy=position.xy;
  b.xy+=xy*size*b.z/(lens*width);
  gl_Position=vec4(2.*lens*b.x,2.*lens*aspect*b.y,1.00015*b.z-.8,b.z);
  float transmittance=clamp(.58-p.z*1.46,.13,1.);
  float show=wake*smoothstep(.0,.135,k)*(1.-smoothstep(.83,1.,k));
  arc=vec4(xy,brilliant,transmittance*show);
}
`
const sparksFragment=`
varying vec4 arc;
void main(){
  float r=dot(arc.xy,arc.xy);
  float flare=exp(-4.4*r)*exp(-36.*min(abs(arc.x),abs(arc.y)));
  float energy=exp(-r*49.)+.38*exp(-r*11.)+.126*exp(-r*4.6)+arc.z*.97*flare;
  gl_FragColor=vec4(1.,.653+.219*arc.z,.245+.328*arc.z,energy*arc.w);
}`

const poolFragment=water+`
varying vec2 xy;
uniform float seconds;
uniform vec4 pool;
void main(){
  vec2 p=(xy-pool.xy)/pool.zw;
  p.y=-p.y;
  if(dot(p,p)>1.)discard;
  float now=seconds-29.;
  p=turn(-.39-.136*now)*p;
  float glow=smoothstep(34.,37.3,seconds);
  float after=smoothstep(39.,44.,seconds);
  float intensity=1.-.75*smoothstep(29.,32.,seconds)+.73*glow-.65*after;
  vec3 color=whorl(p,seconds,mix(.9,.27,smoothstep(29.,32.,seconds))+.23*glow,intensity);
  vec3 lights=vec3(1.,.625,.21)*exp(-18.*p.x*p.x)*exp(-1.47*p.y*p.y);
  gl_FragColor=vec4(color+lights*(.64*glow*(1.-after)),1.-smoothstep(.978,1.,length(p)));
}`

function layer(g:T.BufferGeometry,uniforms:Uniforms,vertexShader:string,fragmentShader:string,
    order:number,depthTest=false){
  const shine=order>1
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest,
    depthWrite:order===1,transparent:true,side:T.DoubleSide,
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
  private strands=new Filaments()
  private u={
    ...this.strands.uniform,moment:{value:clockTexture(this.strands.map)},
    pool:{value:new T.Vector4()},seconds:{value:0},width:{value:1},aspect:{value:1},
    ratio:{value:1},lens:{value:1},center:{value:new T.Vector2()},curl:{value:new T.Vector4()}
  }
  private width=1
  private height=1
  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,books:HTMLImageElement){
    this.renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
    this.renderer.setClearColor(0x000000,0)
    this.library=new Library(books)
    const u=this.u,g=this.strands.geometry
    u.moment.value.needsUpdate=true
    this.dive.add(layer(new T.PlaneGeometry(2,2),u,screenVertex,tunnelFragment,0))
    this.wave.add(layer(new T.PlaneGeometry(2,2),u,screenVertex,poolFragment,0))
    this.vortex.add(layer(g,u,tubeVertex,tubeFragment,1,true),
      layer(g,u,washVertex,washFragment,2,true),
      layer(sparks(this.strands.map),u,sparksVertex,sparksFragment,3,true))
  }
  resize(w:number,h:number){
    this.width=w;this.height=h
    this.u.width.value=w;this.u.ratio.value=this.u.aspect.value=w/h
    this.renderer.setSize(w,h,false)
  }
  warm(){
    this.renderer.compile(this.dive,this.identity)
    this.renderer.compile(this.wave,this.identity)
    this.renderer.compile(this.vortex,this.identity)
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
  pool(t:number,x:number,y:number,rx:number,ry:number){
    this.u.seconds.value=t
    this.u.pool.value.set(2*x/this.width-1,1-2*y/this.height,2*rx/this.width,2*ry/this.height)
    this.renderer.render(this.wave,this.identity)
    return this.renderer.domElement
  }
  flow(p:FlowPose,x:number,y:number,diameter:number){
    const w=this.width,h=this.height
    this.strands.set(p)
    this.u.curl.value.set(x/w,y/h,diameter/w,diameter/h)
    this.renderer.render(this.vortex,this.identity)
    return this.renderer.domElement
  }
  dispose(){
    this.library.dispose()
    this.strands.dispose()
    this.u.moment.value.dispose()
    for(const s of [this.dive,this.wave,this.vortex]){
      for(const item of s.children){
        const mesh=item as Layer
        mesh.material.dispose()
        if(mesh.geometry!==this.strands.geometry)mesh.geometry.dispose()
      }
    }
    this.renderer.dispose()
  }
}
