import {BufferGeometry,Float32BufferAttribute,Vector3,Points,ShaderMaterial,CustomBlending,
  OneFactor,ZeroFactor} from 'three'
import {rand} from '../stage/math.ts'
import {skin} from './swim.ts'
import {hits} from './cues.ts'
import type {Singer} from './singer.ts'

// Keep the five answers on the same clock as the orchestra. Successive
// notes send overlapping ripples from the head toward the flukes.
export const answer=/* glsl */`
float noteWave(float t,float struck,float x){
  float lag=(7.46-x)*.071;
  float u=t-struck-lag;
  return smoothstep(-.052,.039,u)*exp(-max(0.,u)*4.87);
}
float reply(float t,float x){
  return ${hits.song.map(moment=>'noteWave(t,'+moment.toFixed(2)+',x)').join('\n    +')};
}`

// Surface-area sampling avoids bright rings around the poles where the
// control vertices are closest. Each star rides its triangle's bones.
// No per-frame spawning, nearest-pixel noise or screen-space reprojection.
export function constellations(g:BufferGeometry){
  const {position,normal,guide}=g.attributes,ix=g.index!.array
  const xyz:number[]=[],normals:number[]=[],guides:number[]=[],seeds:number[]=[]
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),q=new Vector3()
  const n0=new Vector3(),n1=new Vector3(),n2=new Vector3()
  const v0=new Vector3(),v1=new Vector3(),v2=new Vector3()
  for(let tri=0;tri<ix.length;tri+=3){
    const i=ix[tri],j=ix[tri+1],k=ix[tri+2]
    const tag=guide.getX(i)
    if(tag>=5)break
    a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,j);c.fromBufferAttribute(position,k)
    const area=.5*b.sub(a).cross(c.sub(a)).length()
    const count=Math.floor(area*(tag===0?246:328)+rand(tri+801.7))
    if(!count)continue
    b.fromBufferAttribute(position,j);c.fromBufferAttribute(position,k)
    n0.fromBufferAttribute(normal,i);n1.fromBufferAttribute(normal,j);n2.fromBufferAttribute(normal,k)
    v0.set(guide.getY(i),guide.getZ(i),guide.getW(i))
    v1.set(guide.getY(j),guide.getZ(j),guide.getW(j))
    v2.set(guide.getY(k),guide.getZ(k),guide.getW(k))
    for(let u=0;u<count;u++){
      const s=tri*9.983+u*77.912
      const f=Math.sqrt(rand(s+.745)),h=rand(s+1.38)*f
      const l=1-f,m=f-h
      q.copy(a).multiplyScalar(l).addScaledVector(b,m).addScaledVector(c,h)
      if(tag===0&&Math.hypot(q.x-3.856,q.y-.408)<.36)continue
      xyz.push(q.x,q.y,q.z)
      q.copy(n0).multiplyScalar(l).addScaledVector(n1,m).addScaledVector(n2,h).normalize()
      normals.push(q.x,q.y,q.z)
      q.copy(v0).multiplyScalar(l).addScaledVector(v1,m).addScaledVector(v2,h)
      guides.push(tag,q.x,q.y,q.z)
      seeds.push(rand(s+110.44),rand(s+11.87),rand(s+34.29),rand(s+449.07))
    }
  }
  const geom=new BufferGeometry()
  geom.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geom.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geom.setAttribute('guide',new Float32BufferAttribute(guides,4))
  geom.setAttribute('seed',new Float32BufferAttribute(seeds,4))
  return geom
}
const vertexShader=/* glsl */`
${skin}
${answer}
uniform float time;
uniform float reflected;
uniform float low;
uniform vec2 screen;
attribute vec4 guide;
attribute vec4 seed;
varying vec3 glow;
varying float ray;
varying mat2 spin;
void main(){
  mat4 mat=follow(guide.w);
  vec3 p=(mat*vec4(position,1.)).xyz;
  vec3 n=normalize(mat3(mat)*normal);
  float facing=dot(n,normalize(cameraPosition-p));
  float tag=guide.x;
  float flash=reply(time,position.x);
  float canopy=tag<.5?1.-smoothstep(1.64,2.24,guide.z):.814;
  float sky=sin(1.9*position.x+.73*position.z+2.34*sin(guide.z*2.+position.x*.42));
  float cloud=.5+.5*cos(5.88*guide.z+position.x*1.85+2.11*sky);
  float band=pow(cloud,3.);
  float rate=seed.y*2.359+1.105;
  float f=.5+.5*cos(rate*time+seed.w*38.);
  float blink=mix(.31+.69*pow(f,2.),.51,low);
  float spread=pow(seed.z,7.);
  float glowTime=time-35.2;
  float flare=exp(-pow(abs(position.x-7.38+glowTime*4.79),2.)*.78);
  float heat=flash*.74+flare*.695+exp(-max(p.y,0.)*1.077);
  float scatter=smoothstep(.913,1.,seed.x);
  float size=(.041+.146*spread+.042*scatter)*(1.+.29*heat);
  float strength=.12+band*.83+spread*.841;
  float trail=.124+.582*canopy+.279*band;
  strength*=trail*blink*(.89+heat*1.36)*(1.-.428*low);
  strength*=smoothstep(-.132,.192,facing);
  ray=smoothstep(.868,.998,seed.z)*smoothstep(.681,.954,seed.x);
  p+=n*(.011+.062*scatter+.015*heat);
  vec4 v=viewMatrix*vec4(p,1.);
  if(p.y<0.||v.z>-.09||strength<.021){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;
  }
  float diameter=size*.5*screen.y*projectionMatrix[1][1]/(-v.z)*mix(1.,.5,reflected);
  float angle=seed.y*1.27+time*.116;
  spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 ice=mix(vec3(.169,.562,1.),vec3(.471,.984,1.),seed.w);
  float warm=smoothstep(.59,1.04,seed.y+.34*sky+.4*flash);
  vec3 color=mix(ice,vec3(1.,.596,.126),warm);
  float scale=min(1.,diameter*diameter*.178);
  glow=scale*strength*color*(1.31+.719*ray);
  gl_PointSize=clamp(diameter*(1.+ray*3.),2.2,118.);
  gl_Position=projectionMatrix*v;
}`

const fragmentShader=/* glsl */`
varying vec3 glow;
varying float ray;
varying mat2 spin;
void main(){
  vec2 p=spin*(gl_PointCoord*2.-1.);
  float r=dot(p,p);
  if(r>1.)discard;
  float d=r*(1.+ray*5.6);
  float a=.177*exp(-5.*d)+.59*exp(-21.*d)+1.18*exp(-76.*d);
  if(ray>.1){
    float a1=exp(-810.*min(p.x*p.x,p.y*p.y));
    a+=ray*.621*a1*exp(-5.3*r);
  }
  gl_FragColor=vec4(glow*a,0.);
}`

export function skyCoat(singer:Singer){
  const effect=new Points(constellations(singer.mesh.geometry),new ShaderMaterial({
    vertexShader,fragmentShader,uniforms:singer.uniforms,transparent:true,depthTest:true,depthWrite:false,
    blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor
  }))
  effect.renderOrder=22;effect.frustumCulled=false
  singer.mesh.add(effect)
  return effect.geometry
}
