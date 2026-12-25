import * as T from 'three'
import {type View} from './light.ts'
import {type Flight} from './causeway.ts'
import {shadowFragment} from './dawnlight.ts'
import {ahead,banks,beside,bodies,cuttings,handover,mist,misty,relief,shape,solid,swelling,veil,warmth} from './mist.ts'

// The banks of cloud stand in the same space as the towers. The city's own
// depth decides what is in front, and a bank thins out where it meets a wall,
// the road or the water instead of being cut off along a straight line.
const f=(n:number)=>n.toFixed(5)
const list=(kind:string,rows:readonly string[])=>kind+'['+rows.length+']('+rows.join(',')+')'
const colour=(hex:string)=>'vec4('+[1,3,5,7].map(i=>f(parseInt(hex.slice(i,i+2),16)/255)).join(',')+')'

const bankVertex=`
attribute vec2 corner;
attribute vec4 kind;
attribute float late;
uniform float t;
uniform float roll;
uniform mat4 toWorld;
varying vec2 at;
varying float far;
varying float height;
varying float grown;
varying float wide;
varying float style;
void main(){
  float j=position.x*.145;
  grown=smoothstep(0.,${f(swelling)},t-${f(misty)}-late);
  wide=kind.x;
  style=kind.y;
  at=corner;
  vec3 middle=position+vec3(.56*sin(j+t*.17),.382*cos(t*.3+j)-.11*wide*(1.-grown),0.);
  vec4 p=viewMatrix*vec4(middle,1.);
  far=-p.z;
  float a=roll+kind.z;
  vec2 d=vec2((corner.x-${f(shape.left)})*(position.x>0.?-1.:1.),(corner.y-${f(shape.top)})*${f(shape.tall)})*wide;
  p.xy+=vec2(d.x*cos(a)-d.y*sin(a),-d.x*sin(a)-d.y*cos(a));
  height=(toWorld*p).y;
  gl_Position=far<${f(beside)}?vec4(2.,2.,2.,1.):projectionMatrix*p;
}
`
const bankFragment=`
uniform sampler2D painting;
uniform sampler2D ground;
uniform sampler2D bodies;
uniform vec4 lens;
varying vec2 at;
varying float far;
varying float height;
varying float grown;
varying float wide;
varying float style;
const vec4 WARMTH[${warmth.length}]=${list('vec4',warmth.map(colour))};
float metres(ivec2 p){
  float d=texelFetch(ground,clamp(p,ivec2(0),textureSize(ground,0)-1),0).r*2.-1.;
  return 2.*lens.x*lens.y/(lens.y+lens.x-d*(lens.y-lens.x));
}
void main(){
  vec4 cut=style<.5?vec4(${cuttings[0].map(f).join(',')}):vec4(${cuttings[1].map(f).join(',')});
  vec4 ink=texture2D(painting,cut.xy+cut.zw*at);
  if(ink.a<.012)discard;
  vec3 paint=ink.rgb/ink.a;
  float bright=dot(paint,vec3(.3,.5,.2));
  // It grows from its thickest part outward, the bright billows first.
  float edge=mix(1.44,${f(veil)},grown);
  vec2 kinds=texture2D(bodies,at).rg;
  float body=(style<.5?kinds.r:kinds.g)*${f(relief.most)};
  body+=.26*(bright-.66)*smoothstep(0.,.2,body);
  float alpha=ink.a*smoothstep(edge,edge+${f(solid-veil)},body)*smoothstep(.06,.34,grown)*smoothstep(${f(beside)},${f(handover)},far);
  if(alpha<.004)discard;
  // The picture's edges are finer than its depth. Look one point around, so
  // that a wall in front leaves no gap beside it: its own edge is cut exactly.
  ivec2 here=ivec2(gl_FragCoord.xy*vec2(textureSize(ground,0))*lens.zw);
  float wall=metres(here);
  wall=max(wall,max(metres(here+ivec2(1,0)),metres(here-ivec2(1,0))));
  wall=max(wall,max(metres(here+ivec2(0,1)),metres(here-ivec2(0,1))));
  float soft=clamp(wide*.08,2.5,9.);
  alpha*=smoothstep(0.,soft,wall-far)*smoothstep(-1.,11.,height);
  float v=at.y*${f(warmth.length-1)};
  int i=int(min(v,${f(warmth.length-2)}));
  vec4 glow=mix(WARMTH[i],WARMTH[i+1],v-float(i));
  paint=mix(paint,glow.rgb,glow.a);
  // Vapour that is only forming is thin and full of sun. Its shadows come
  // with its thickness.
  paint=mix(paint,vec3(1.,.875,.71),.8*(1.-smoothstep(.1,.75,body-edge))*(1.-smoothstep(.45,1.,grown)));
  // Distance is air in front of a cloud, not a look through it.
  paint=mix(paint,vec3(1.,.88,.657),.23*smoothstep(${f(ahead)},385.,far));
  paint=mix(paint,${colour(mist.colour+'ff')}.rgb,${f(mist.most)}*(1.-smoothstep(${f(mist.near)},${f(mist.far)},far)));
  gl_FragColor=vec4(paint,alpha);
}
`
// The lens darkens the city toward the corners, as vignette() does on canvas:
// the same gradient between two circles. The clouds go on top of it.
const cornersVertex=`
varying vec2 pixel;
void main(){pixel=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const cornersFragment=`
uniform vec2 size;
varying vec2 pixel;
void main(){
  vec2 p=vec2(pixel.x-.52,.52-pixel.y)*size,d=vec2(-.02,.02)*size;
  float r0=min(size.x,size.y)*.17,dr=length(size)*.53-r0;
  float a=dot(d,d)-dr*dr,b=dot(p,d)+r0*dr,c=dot(p,p)-r0*r0;
  float s=clamp((b-sqrt(max(0.,b*b-a*c)))/a,0.,1.);
  vec4 shade=s<.59?mix(${colour('#0a122000')},${colour('#07112325')},s/.59)
    :mix(${colour('#07112325')},${colour('#080e21ee')},(s-.59)/.41);
  gl_FragColor=vec4(shade.rgb,shade.a*.41);
}
`
const contourVertex=`
attribute vec2 cue;
varying vec2 ink;
varying float kind;
void main(){
  kind=cue.x;
  ink=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`

function sprites(){
  const g=new T.BufferGeometry()
  const centre:number[]=[],corner:number[]=[],kind:number[]=[],late:number[]=[],index:number[]=[]
  for(const [n,p] of banks.entries()){
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      centre.push(p.x,p.y,-p.north);corner.push(u,v)
      kind.push(p.width,p.style,p.tilt,0);late.push(p.late)
    }
    index.push(4*n,4*n+1,4*n+2,4*n,4*n+2,4*n+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(centre,3))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
  g.setAttribute('kind',new T.Float32BufferAttribute(kind,4))
  g.setAttribute('late',new T.Float32BufferAttribute(late,1))
  g.setIndex(index)
  return g
}

type Skins=Record<'islands'|'trees'|'rock',{value:T.Texture}>
export class Weather{
  readonly scene=new T.Scene()
  // How far away the city is at every point of the picture.
  readonly depths=new T.WebGLRenderTarget(1,1,{samples:0,format:T.RedFormat,depthTexture:new T.DepthTexture(1,1)})
  readonly contour:T.ShaderMaterial
  private lens=new T.Vector4()
  private size=new T.Vector2()
  private roll={value:0}
  private bodies=new T.DataTexture(bodies(),relief.w,relief.h)
  constructor(painting:T.Texture,camera:T.PerspectiveCamera,clock:{value:number},skins:Skins){
    const {depths,lens,size,roll}=this
    lens.set(camera.near,camera.far,1,1)
    this.bodies.magFilter=this.bodies.minFilter=T.LinearFilter
    this.bodies.needsUpdate=true
    this.contour=new T.ShaderMaterial({uniforms:skins,vertexShader:contourVertex,fragmentShader:shadowFragment,side:T.DoubleSide,colorWrite:false})
    const corners=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{size:{value:size}},vertexShader:cornersVertex,fragmentShader:cornersFragment,transparent:true,depthTest:false,depthWrite:false
    }))
    const clouds=new T.Mesh(sprites(),new T.ShaderMaterial({
      uniforms:{t:clock,roll,painting:{value:painting},ground:{value:depths.depthTexture},bodies:{value:this.bodies},lens:{value:lens},toWorld:{value:camera.matrixWorld}},
      vertexShader:bankVertex,fragmentShader:bankFragment,transparent:true,depthWrite:false,side:T.DoubleSide
    }))
    clouds.renderOrder=1
    corners.frustumCulled=clouds.frustumCulled=false
    this.scene.add(corners,clouds)
  }
  frame({w,h}:View,g:Flight,width:number,height:number){
    // Depth needs no more points than a full HD picture has.
    const k=Math.min(1,1920/Math.max(width,height)),x=Math.ceil(width*k),y=Math.ceil(height*k)
    if(this.depths.width!==x||this.depths.height!==y)this.depths.setSize(x,y)
    this.size.set(w,h)
    this.lens.z=1/width;this.lens.w=1/height
    this.roll.value=g.bank
  }
  dispose(){
    for(const o of this.scene.children as T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]){o.geometry.dispose();o.material.dispose()}
    this.contour.dispose();this.depths.dispose();this.bodies.dispose()
  }
}
