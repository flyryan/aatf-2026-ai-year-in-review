import {BufferAttribute,BufferGeometry,DataTexture,FloatType,Mesh,NearestFilter,RGBAFormat,ShaderMaterial,type Material,type Object3D} from 'three'
import type {Step} from '../../overture/shaders.ts'

// The town is some hundred and thirty small pieces of a few papers, and they are drawn
// up to four times for one picture: for the lamp, in the floor, for the paper camera
// and for us. Here all pieces of one paper go to the card in one go. Every corner knows
// its piece, and a small table holds where each of them stands right now.
const table=`uniform sampler2D stands;attribute float piece;
mat4 standing(){int y=int(piece+.5);return mat4(texelFetch(stands,ivec2(0,y),0),texelFetch(stands,ivec2(1,y),0),texelFetch(stands,ivec2(2,y),0),texelFetch(stands,ivec2(3,y),0));}
`
const own='mat4 stand=modelMatrix;'
type Sheet=Mesh<BufferGeometry,ShaderMaterial>
// The corners of several pieces, one after the other.
function join(of:[Sheet,number][],names:string[]){
  const g=new BufferGeometry(),count=of.reduce((n,[m])=>n+m.geometry.attributes.position.count,0),which=new Float32Array(count)
  for(const name of names){
    const size=of[0][0].geometry.attributes[name].itemSize,all=new Float32Array(count*size);let at=0
    for(const [m] of of){const a=m.geometry.attributes[name].array;all.set(a,at);at+=a.length}
    g.setAttribute(name,new BufferAttribute(all,size))
  }
  let at=0;for(const [m,i] of of){const n=m.geometry.attributes.position.count;which.fill(i,at,at+n);at+=n}
  g.setAttribute('piece',new BufferAttribute(which,1))
  return g
}
export class Bundle{
  readonly top:Object3D
  private pieces:Sheet[]=[]
  private to=new Float32Array(0)
  private stands?:DataTexture
  private readonly drawn:{mesh:Mesh,of:number[]}[]=[]
  // Everything that throws a shadow, whatever its paper: the lamp asks for its depth only.
  shade?:Mesh
  // What is drawn only in part stays by itself, and so does whatever `fits` leaves out.
  // `cast` is the shader that a shadow is drawn with, `casts` the layer it looks at.
  constructor(top:Object3D){this.top=top}
  // One paper at a time.
  *build(fits:(m:Sheet)=>boolean,cast?:ShaderMaterial,casts=0):Generator<Step>{
    const {top}=this
    const all:Sheet[]=[],users=new Map<Material,Sheet[]>()
    top.traverse(o=>{const m=o as Sheet;if(!m.isMesh)return;const u=users.get(m.material);u?u.push(m):users.set(m.material,[m]);if(!m.geometry.index&&m.geometry.drawRange.count===Infinity&&fits(m))all.push(m)})
    this.pieces=all;const number=new Map(all.map((m,i)=>[m,i]))
    this.to=new Float32Array(16*Math.max(1,all.length));const map=this.stands=new DataTexture(this.to,4,Math.max(1,all.length),RGBAFormat,FloatType)
    map.minFilter=map.magFilter=NearestFilter;map.generateMipmaps=false;map.needsUpdate=true
    const stands={value:map},add=(mesh:Mesh,of:number[])=>{
      mesh.frustumCulled=false;mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false;top.add(mesh);this.drawn.push({mesh,of});return mesh
    }
    const dark=cast?all.filter(m=>m.layers.isEnabled(casts)):[]
    if(cast&&dark.length){
      const m=new ShaderMaterial({side:cast.side,blending:cast.blending,colorWrite:false,uniforms:{density:cast.uniforms.density,stands},fragmentShader:cast.fragmentShader,
        vertexShader:table+'void main(){gl_Position=projectionMatrix*viewMatrix*standing()*vec4(position,1.);}'})
      m.allowOverride=false
      this.shade=add(new Mesh(join(dark.map(m=>[m,number.get(m)!]),['position']),m),dark.map(m=>number.get(m)!));this.shade.layers.set(casts)
      for(const m of dark)m.layers.disable(casts)
      yield 'work'
    }
    // A paper that something else is made of too stays as it is.
    for(const [paper,of] of users){
      const m=paper as ShaderMaterial
      if(of.length<2||!of.every(o=>number.has(o))||!m.vertexShader?.includes(own))continue
      m.vertexShader=table+m.vertexShader.replace(own,'mat4 stand=modelMatrix*standing();');m.uniforms.stands=stands
      const list=of.map(o=>number.get(o)!),names=Object.keys(of[0].geometry.attributes)
      add(new Mesh(join(of.map((o,i)=>[o,list[i]]),names),m),list).layers.mask=of[0].layers.mask
      for(const o of of)o.layers.disableAll()
      yield 'work'
    }
  }
  // Once the pieces know where they are in the world.
  lay(){
    const {pieces,to,top}=this,seen=pieces.map(()=>false);let moved=false
    pieces.forEach((m,i)=>{
      let on=true;for(let o:Object3D|null=m;o&&o!==top;o=o.parent)on&&=o.visible
      seen[i]=on
      // What is not there lies in a single point, and draws nothing.
      const e=m.matrixWorld.elements;for(let k=0;k<16;k++){const v=on?Math.fround(e[k]):k===15?1:0;if(to[i*16+k]!==v){to[i*16+k]=v;moved=true}}
    })
    if(moved&&this.stands)this.stands.needsUpdate=true
    for(const {mesh,of} of this.drawn)mesh.visible=of.some(i=>seen[i])
  }
  // Its corners and its shadow's shader go with everything else under `top`.
  dispose(){this.stands?.dispose()}
}
