import {AdditiveBlending,BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,ShaderMaterial,Uint32BufferAttribute,Vector3} from 'three'
import type {Kit} from '../station.ts'

export const gold=[1,.61,.19] as const
// A strand of gold: the path one point of a hand takes. It is lit where the
// light runs, and it stays faintly visible where it has been.
export interface Strand{path:readonly Vector3[],when:readonly number[],width:number,power?:number}
// All strands in one draw. Each point of a strand knows when it is reached.
export class Strands{
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  readonly halo:Mesh<BufferGeometry,ShaderMaterial>
  private readonly u
  constructor(kit:Kit,strands:readonly Strand[]){
    const p:number[]=[],along:number[]=[],info:number[]=[],more:number[]=[],index:number[]=[]
    for(const {path,when,width,power=1} of strands){
      const start=p.length/3,t=new Vector3()
      path.forEach((v,i)=>{
        t.copy(path[Math.min(path.length-1,i+1)]).sub(path[Math.max(0,i-1)]).normalize()
        for(const side of [-1,1]){p.push(v.x,v.y,v.z);along.push(t.x,t.y,t.z);info.push(when[i],side,width);more.push(power)}
        if(i){const k=start+i*2;index.push(k-2,k-1,k,k,k-1,k+1)}
      })
    }
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('along',new Float32BufferAttribute(along,3))
    g.setAttribute('info',new Float32BufferAttribute(info,3));g.setAttribute('power',new Float32BufferAttribute(more,1))
    g.setIndex(new Uint32BufferAttribute(index,1))
    const u=this.u={head:{value:-1},tail:{value:-99},show:{value:1},rest:{value:.5},calm:{value:1},reach:kit.air.reach,size:kit.air.size}
    const vertex=(k:number)=>/* glsl */`
attribute vec3 along;attribute vec3 info;attribute float power;uniform float reach;uniform vec2 size;
varying vec2 k;varying float strength;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);vec3 t=normalize(mat3(modelMatrix)*along),eye1=cameraPosition-p.xyz;float d=length(eye1);
  vec3 side=cross(t,eye1/d);float l=length(side);side=l>.001?side/l:vec3(0.,1.,0.);
  float pixel=2.*d*reach/size.y,want=info.z*.5,shown=max(want,pixel*.7);
  strength=want/shown*power;p.xyz+=side*info.y*shown*${k.toFixed(1)};
  k=vec2(info.x,info.y);gl_Position=projectionMatrix*viewMatrix*p;
}`
    const say=`uniform float head;uniform float tail;uniform float show;uniform float rest;uniform float calm;varying vec2 k;varying float strength;
      float lit1(){float a=head-k.x;if(a<0.||k.x<tail)discard;return (rest+(1.-rest)*exp(-a*1.6)+2.4*exp(-a*9.))*smoothstep(0.,.25,k.x-tail)*show;}`
    this.mesh=new Mesh(g,new ShaderMaterial({uniforms:u,transparent:true,side:DoubleSide,vertexShader:vertex(1.3),
      fragmentShader:`${say}void main(){float v=abs(k.y)*1.3,a=smoothstep(1.25,.7,v)*min(1.,strength),l=lit1();a*=min(1.,l*1.6);if(a<.03)discard;
        gl_FragColor=vec4(mix(vec3(${gold.join()}),vec3(1.,.86,.55),.45*smoothstep(.7,.0,v))*(.55+1.5*l)*calm,a);}`}))
    this.halo=new Mesh(g,new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,vertexShader:vertex(8),
      fragmentShader:`${say}void main(){float v=k.y*8.;gl_FragColor=vec4(vec3(1.,.52,.13)*exp(-v*v*.16)*lit1()*.13*min(1.,strength*1.5)*calm,1.);}`}))
    this.mesh.frustumCulled=this.halo.frustumCulled=false
    this.mesh.renderOrder=11;this.halo.renderOrder=12;this.mesh.add(this.halo)
  }
  set(head:number,tail=-99,show=1,rest=.5,calm=1){
    const {u}=this;u.head.value=head;u.tail.value=tail;u.show.value=show;u.rest.value=rest;u.calm.value=calm;this.mesh.visible=show>.002&&head>tail
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();this.halo.material.dispose()}
}
