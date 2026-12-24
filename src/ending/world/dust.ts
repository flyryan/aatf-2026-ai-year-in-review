import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Vector3} from 'three'
import type {Lights} from './light.ts'
import {lit} from './glsl.ts'
import {type Air,lighting} from './air.ts'
import {rand} from '../../stage/math.ts'

// Dust that only shows where light falls on it. The same few hundred specks are
// always around the camera: whoever leaves on one side comes in on the other.
export class Dust{
  readonly points:Points<BufferGeometry,ShaderMaterial>
  private readonly shown={value:1}
  constructor(lights:Lights,a:Air,count=900){
    const p:number[]=[],k:number[]=[]
    for(let i=0;i<count;i++){p.push(rand(i*3+1),rand(i*3+2),rand(i*3+3));k.push(rand(i*7+.5),rand(i*11+.5))}
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('kind',new Float32BufferAttribute(k,2))
    this.points=new Points(g,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,
      uniforms:{...lighting(lights,a),reach:a.reach,size:a.size,sharp:a.sharp,shown:this.shown,box:{value:new Vector3(9,3.6,9)}},
      vertexShader:`attribute vec2 kind;uniform vec3 eye;uniform float now;uniform float reach;uniform vec2 size;uniform vec2 sharp;uniform float shown;uniform vec3 box;
        varying vec3 c;varying float disc;${lit}
        void main(){
          vec3 drift=vec3(sin(now*.11+kind.x*40.)*.22+now*.016,sin(now*.17+kind.y*50.)*.12-now*.011,cos(now*.09+kind.x*70.)*.22);
          vec3 p=position*box+drift,low=vec3(eye.x-box.x*.5,.04,eye.z-box.z*.5);
          p=low+mod(p-low,box);
          vec4 v=viewMatrix*vec4(p,1.);float d=-v.z;
          float far=smoothstep(box.x*.5,box.x*.32,length(p.xz-eye.xz))*smoothstep(.12,.5,d)*smoothstep(box.y+.04,box.y*.7,p.y);
          float pixel=size.y/(2.*reach*max(d,.05)),own=(.0013+.0030*kind.x*kind.x)*pixel;
          float blur=abs((d-sharp.x)/max(d,.05)*sharp.y)*size.y;
          disc=min(max(1.4,own+blur*2.),size.y*.026);
          float turn=.35+.65*pow(.5+.5*sin(now*(.5+kind.y)+kind.x*90.),6.);
          c=(lightAt(p,normalize(eye-p),1.6)+vec3(.0008,.0016,.003)+moonInk*.14*moonAt(p,.2))*turn*far*shown*9.*min(1.,own*own/(disc*disc)*6.+.006);
          gl_PointSize=disc*2.;gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:'varying vec3 c;varying float disc;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float a=mix(exp(-r*r*3.),smoothstep(1.,.86,r)*(.7+.3*r),smoothstep(4.,9.,disc));gl_FragColor=vec4(c*a,1.);}'}))
    this.points.frustumCulled=false;this.points.layers.set(1);this.points.renderOrder=20
  }
  set(shown:number){this.shown.value=shown;this.points.visible=shown>.01}
  dispose(){this.points.geometry.dispose();this.points.material.dispose()}
}
