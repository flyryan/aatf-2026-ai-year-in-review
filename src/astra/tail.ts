import {BufferAttribute,BufferGeometry,CustomBlending,DoubleSide,DynamicDrawUsage,Mesh,
  OneFactor,ShaderMaterial,ZeroFactor} from 'three'
import type {Stage} from './night.ts'
import type {Pt} from './route.ts'

// Camera-facing, tapered strokes. A stroke is a piece of frozen history,
// so scrubbing a shot backward shows the same arcs and the same splashes.
const vertexShader=/* glsl */`
attribute vec4 hue;
attribute vec3 along;
attribute float breadth;
varying vec4 paint;
varying float edge;
varying float above;
void main(){
  paint=hue;
  above=position.y;
  vec4 p=viewMatrix*vec4(position,1.);
  vec3 flow=mat3(viewMatrix)*along;
  vec2 tangent=flow.xy*p.z-flow.z*p.xy;
  vec2 side=normalize(vec2(-tangent.y,tangent.x)+vec2(.0000001));
  p.xy+=breadth*side;
  edge=sign(breadth);
  gl_Position=projectionMatrix*p;
}`
const fragmentShader=/* glsl */`
uniform float reflected;
varying vec4 paint;
varying float edge;
varying float above;
void main(){
  if(reflected>.5&&above<0.)discard;
  float x=edge*edge;
  float alpha=exp(-4.6*x)*.42+exp(-23.*x)*.58;
  gl_FragColor=vec4(paint.rgb*paint.a*alpha,0.);
}`
export class Filament{
  private geometry=new BufferGeometry()
  private coordinate:BufferAttribute
  private direction:BufferAttribute
  private shade:BufferAttribute
  private width:BufferAttribute
  private cursor=0
  private idx=0
  readonly mesh:Mesh
  constructor(stage:Stage,n:number){
    const attr=(name:string,count:number)=>{
      const a=new BufferAttribute(new Float32Array(n*2*count),count)
      a.setUsage(DynamicDrawUsage)
      this.geometry.setAttribute(name,a)
      return a
    }
    this.coordinate=attr('position',3);this.direction=attr('along',3)
    this.shade=attr('hue',4);this.width=attr('breadth',1)
    this.geometry.setIndex(new BufferAttribute(new Uint16Array(n*6),1).setUsage(DynamicDrawUsage))
    this.mesh=new Mesh(this.geometry,new ShaderMaterial({
      uniforms:stage.uniforms,vertexShader,fragmentShader,side:DoubleSide,transparent:true,
      depthWrite:false,depthTest:true,forceSinglePass:true,blending:CustomBlending,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor
    }))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=24
    stage.scene.add(this.mesh)
  }
  line(path:Pt[],tint:number,energy:number|((k:number)=>number),size:number|((k:number)=>number)){
    const n=path.length-1
    if(n<1||this.cursor+2*(n+1)>this.coordinate.count)return
    const indices=this.geometry.index!.array
    for(let i=0;i<=n;i++){
      const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(n,i+1)]
      const alpha=typeof energy==='number'?energy:energy(i/n)
      const w=typeof size==='number'?size:size(i/n)
      const v=this.cursor
      for(let j=-1;j<=1;j+=2){
        const k=this.cursor++
        this.coordinate.setXYZ(k,p[0],p[1],p[2])
        this.direction.setXYZ(k,b[0]-a[0],b[1]-a[1],b[2]-a[2])
        this.shade.setXYZW(k,((tint>>16)&255)/255,((tint>>8)&255)/255,(tint&255)/255,alpha)
        this.width.setX(k,Math.max(.000016,w)*j)
      }
      if(i){
        indices[this.idx++]=v-2;indices[this.idx++]=v-1;indices[this.idx++]=v
        indices[this.idx++]=v;indices[this.idx++]=v-1;indices[this.idx++]=v+1
      }
    }
  }
  done(){
    this.geometry.setDrawRange(0,this.idx)
    for(const a of [this.coordinate,this.direction,this.shade,this.width,this.geometry.index!]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,a.itemSize===1&&a===this.geometry.index?this.idx:this.cursor*a.itemSize)
      a.needsUpdate=true
    }
    this.mesh.visible=this.idx>0
    this.cursor=this.idx=0
  }
}
