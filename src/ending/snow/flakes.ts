import {AdditiveBlending,BufferGeometry,Float32BufferAttribute,Group,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,Points,ShaderMaterial,type Matrix4,Vector3} from 'three'
import type {Kit,Step} from '../station.ts'
import {rand} from '../../stage/math.ts'
import {lighting} from '../world/air.ts'
import {lit} from '../world/glsl.ts'
import type {Space} from './space.ts'
import {all,drag,few,ground,hallFlake,lands,touch,type Flake} from './fall.ts'
import {landings} from './landings.ts'
import {at} from './times.ts'

// The snow he asked for. It starts on his monitor, comes through the glass and
// falls into the hall. Every flake knows its whole way: any second can be drawn
// by itself.
export class Flakes{
  readonly root=new Group()
  private readonly points:Points<BufferGeometry,ShaderMaterial>
  private readonly rings:Mesh<InstancedBufferGeometry,ShaderMaterial>
  private readonly u={t:{value:0}}
  // Thousands of ways to work out: some at a time.
  static *make(kit:Kit,space:Space,set:Matrix4,phone:boolean):Generator<Step,Flakes>{
    const from:number[]=[],go:number[]=[],kind:number[]=[],stay:number[]=[],p=new Vector3(),down:number[]=[],when:number[]=[]
    // The eight that pool/index.ts lets touch its water, chosen as there.
    const water=new Set(landings.filter(({x,z})=>Math.abs(x)<2.6&&z>-5&&z<2.2).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x)).slice(0,8).map(l=>l.t))
    const push=(f:Flake)=>{
      from.push(...f.p);go.push(...f.v,f.fall);kind.push(f.born,f.air,f.a,f.b)
      // Each one melts on the floor in a ring. The pool draws its own.
      const l=touch(f)
      // It thins out before the pool's first pane. Whoever falls on its water stays.
      stay.push(water.has(l.t-at.end)?0:rand(f.a*91.7+f.b*37.3))
      if(l.t<at.end+4&&l.z>-22.6&&Math.abs(l.x)<7){down.push(l.x,.006,l.z);when.push(l.t,f.a)}
    }
    for(let i=0;i<(phone?few:all);i++){push(hallFlake(i));if(i%2500===2499)yield 'work'}
    yield 'work'
    for(let i=0;i<(phone?1500:2200);i++){
      // Out of the picture on the tube, more and more of them.
      const u=276+rand(i*1.7+.3)*236,w=122+rand(i*2.3+.9)*190
      space.at(u,w,1,p).applyMatrix4(set)
      const wild=rand(i*7.7+.1),v:[number,number,number]=[(rand(i*3.3+.4)-.40)*2.6,(rand(i*4.1+.6)-.10)*1.3,.7+3.4*wild*wild+.6*rand(i+.77)],fall=.36+.30*rand(i*6.1+.8)
      push({p:[p.x,p.y,p.z],v,fall,born:at.out+7*Math.pow(rand(i*9.1+.5),.85),air:lands(p.y,v[1],fall),a:rand(i*3.1+.7),b:rand(i*5.3+.2)})
    }
    yield 'work'
    return new Flakes(kit,from,go,kind,stay,down,when)
  }
  private constructor(kit:Kit,from:number[],go:number[],kind:number[],stay:number[],down:number[],when:number[]){
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(from,3));g.setAttribute('go',new Float32BufferAttribute(go,4));g.setAttribute('kind',new Float32BufferAttribute(kind,4));g.setAttribute('stay',new Float32BufferAttribute(stay,1))
    this.points=new Points(g,new ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{...lighting(kit.lights,kit.air),...this.u,reach:kit.air.reach,size:kit.air.size,sharp:kit.air.sharp},
      vertexShader:/* glsl */`attribute vec4 go;attribute vec4 kind;attribute float stay;uniform float t;uniform float reach;uniform vec2 size;uniform vec2 sharp;
varying vec3 c;varying float disc;varying float a;varying float turn;varying float own1;${lit}
void main(){
  float age=t-kind.x,on=step(0.,age);age=max(0.,age);
  float air=min(age,kind.y),e=(1.-exp(-${drag}*air))/${drag},g=1.-exp(-air*1.2);
  vec3 p=position+go.xyz*e;p.y=max(${ground},p.y-go.w*(air-e));
  p.x+=(.13*sin(air*1.5+kind.z*40.)+.05*sin(air*3.7+kind.w*30.))*g;
  p.z+=(.11*cos(air*1.25+kind.w*50.)+.04*sin(air*3.1+kind.z*20.))*g;
  vec4 v=viewMatrix*modelMatrix*vec4(p,1.);float d=-v.z,pixel=size.y/(2.*reach*max(d,.05));
  float own=mix(.0052,.0125,kind.z*kind.z)*(1.+.9*step(.94,kind.w));
  float lie=max(0.,age-kind.y),melt=1.-smoothstep(.05,.8,lie);
  // Most of them are drawn sharp, one in ten as the lens would see it.
  own1=own*pixel;float lens=step(.90,kind.w),blur=min(abs((d-sharp.x)/max(d,.05)*sharp.y)*size.y*mix(.10,.8,lens),size.y*.028);
  disc=min(max(1.25,own1+blur),size.y*.05);
  a=on*melt*smoothstep(0.,.3,age)*smoothstep(.22,.7,d)*min(1.,pow((own1+.5)/disc,mix(1.1,1.5,lens))+.02);
  a*=mix(1.,.45,smoothstep(12.,24.,d));
  // From 31.8 to 32.5 two of three go, one after the other.
  a*=1.-step(.34,stay)*smoothstep(0.,.3,t-31.8-(stay-.34)*.6);
  vec3 w=(modelMatrix*vec4(p,1.)).xyz;
  // The lit picture, the blue of the windows, and now and then a facet that
  // turns to the light.
  float facet=pow(abs(sin(kind.w*17.+air*(1.3+2.1*kind.z))),14.);
  c=lightAt(w,normalize(cameraPosition-w),1.4)*vec3(.84,.88,.95)*1.5+vec3(.21,.31,.48)*(.75+.9*smoothstep(3.,7.,abs(w.x)))+vec3(.55,.72,1.)*facet*.55;
  turn=kind.w*6.28+air*(kind.z-.5)*2.4;
  gl_PointSize=disc*2.;gl_Position=projectionMatrix*v;
}`,
      fragmentShader:/* glsl */`varying vec3 c;varying float disc;varying float a;varying float turn;varying float own1;
void main(){
  vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.||a<.004)discard;
  float soft=smoothstep(1.,.30,r),open=smoothstep(1.,.86,r)*(.60+.40*r);
  // Close and sharp, a flake shows its six arms.
  float g=atan(q.y,q.x)+turn,s=1.0471976,h=abs(mod(g+s*.5,s)-s*.5);vec2 o=r*vec2(cos(h),sin(h));
  float arm=smoothstep(.070,.025,o.y)*step(o.x,.96);
  for(int i=0;i<3;i++){float at=.36+.22*float(i),l=.26-.05*float(i);vec2 b=o-vec2(at,0.);float k=clamp(dot(b,vec2(.5,.866)),0.,l);arm=max(arm,smoothstep(.055,.02,length(b-vec2(.5,.866)*k)));}
  arm=max(arm,smoothstep(.17,.12,r));
  float star=smoothstep(5.,10.,own1)*smoothstep(1.2,.5,disc/max(own1,.1)-1.),k=mix(soft,open,smoothstep(2.5,7.,disc-own1));
  k=mix(k,max(arm,soft*.22),star);
  gl_FragColor=vec4(c*(1.+.5*star),k*a);
}`}))
    this.points.frustumCulled=false;this.points.renderOrder=42
    // Rings on the floor.
    const r=new InstancedBufferGeometry()
    r.setAttribute('position',new Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));r.setIndex([0,2,1,0,3,2])
    r.setAttribute('at',new InstancedBufferAttribute(new Float32Array(down),3));r.setAttribute('when',new InstancedBufferAttribute(new Float32Array(when),2));r.instanceCount=when.length/2
    this.rings=new Mesh(r,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{...lighting(kit.lights,kit.air),...this.u},
      vertexShader:/* glsl */`attribute vec3 at;attribute vec2 when;uniform float t;varying vec2 q;varying vec3 c;varying float age;${lit}
void main(){
  age=(t-when.x)/1.25;float on=step(0.,age)*step(age,1.),wide=mix(.07,.17,when.y);q=position.xz;
  vec4 w=modelMatrix*vec4(at+position*wide*on,1.);
  c=lightAt(w.xyz,vec3(0.,1.,0.),1.)*.8+vec3(.10,.16,.27);gl_Position=on>.5?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);
}`,
      fragmentShader:/* glsl */`varying vec2 q;varying vec3 c;varying float age;
void main(){
  float r=length(q),e=1.-(1.-age)*(1.-age),w=max(.045,fwidth(r)*.8);
  float k=exp(-pow((r-e*.92)/w,2.))+.5*exp(-pow((r-e*.55)/w,2.))*step(.25,age);
  gl_FragColor=vec4(c*k*(1.-age)*(1.-age)*.9*min(1.,.045/w),1.);
}`}))
    this.rings.frustumCulled=false;this.rings.layers.set(1);this.rings.renderOrder=3
    this.root.add(this.points,this.rings)
  }
  update(t:number){this.u.t.value=t;this.root.visible=t>at.out-.05}
  dispose(){for(const o of [this.points,this.rings]){o.geometry.dispose();o.material.dispose()}}
}
