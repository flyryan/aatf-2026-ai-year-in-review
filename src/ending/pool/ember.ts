import * as T from 'three'
import {sat,smooth} from '../../stage/math.ts'
import {tone} from '../world/glsl.ts'
import {leads} from '../path.ts'
import {lasts} from '../timing.ts'
import {travel,type Knot} from '../../september/camera.ts'
import {arrives,water} from '../films/place.ts'

// The first spark on his pool. When the light in his room is gone, it is the only thing
// that is left. It drifts over the black water, and lights Skunky's glass in the first
// picture of the next station. Metres of the hall's floor, seen from where we stand.
const next=([x,y,z]:readonly [number,number,number])=>new T.Vector3(x+leads.pool[0],y,z+leads.pool[1])
// Where the film shows it, then around the right edge of that picture, and to the glass on it.
const from=next([.005,0,-9.34]),glass=next(water)
const way=new T.CatmullRomCurve3([from,next([-.62,.05,-8.1]),next([-1.35,.24,-6.5]),next([-2.45,.78,-5.62]),glass],false,'centripetal')
// It sets off while the ring of black water still runs. Upright that picture only comes
// into sight when the camera has gone over to it. So the spark takes its time there, and
// stays before the lens.
export const flight=(phone:boolean)=>[26.35,lasts.pool+arrives[phone?'tall':'wide']] as const
export const rests=.8
const slow:Knot[]=[[26.35,0],[26.8,.06],[27.2,.146],[27.6,.25],[28,.38],[28.4,.56],[28.8,.78],[29.2,1]]
export function place(t:number,phone:boolean,to=new T.Vector3()){
  const [a,b]=flight(phone),k=sat((t-a)/(b-a))
  return way.getPoint(sat(phone?travel(t,slow):k*k*(3-2*k)),to)
}
export class Ember{
  readonly root=new T.Group()
  private u={on:{value:0},size:{value:1},image:{value:0}}
  private star:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private below:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  constructor(){
    const g=new T.PlaneGeometry(2,2)
    // Turned to the lens, whoever's it is. Its image in the water is longer and softer.
    const make=(image:boolean)=>{
      const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:this.u,
        vertexShader:`varying vec2 e;uniform float size;void main(){e=position.xy*.75*vec2(1.,${image?'2.4':'1.'});
          vec4 q=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);q.xy+=e*size;gl_Position=projectionMatrix*q;}`,
        fragmentShader:tone+`varying vec2 e;uniform float on,image;void main(){
          ${image?`float r=length(e*vec2(1.35,.5));gl_FragColor=vec4(light(vec3(.93,.62,.28)),image*on*exp(-r*r*26.));`:`
          // The film's own star, 18 degrees round.
          vec2 p=mat2(.951,-.309,.309,.951)*e;float form=sqrt(abs(p.x)/.282)+sqrt(abs(p.y)/.208),soft=fwidth(length(e))*2.5;
          float star=1.-smoothstep(1.-soft,1.+soft,form),glow=exp(-dot(p,p)/.030);
          gl_FragColor=vec4(light(mix(vec3(.95,.66,.32),vec3(1.,.98,.93),star)),on*max(star,glow*.5));`}}`}))
      m.frustumCulled=false;m.layers.set(1);m.renderOrder=image?3:4;this.root.add(m)
      return m
    }
    this.below=make(true);this.star=make(false)
  }
  // Gives its place and how bright it is, for the light that it throws.
  set(t:number,phone:boolean,on:number){
    const [a,b]=flight(phone),k=smooth(a,b,t),p=place(t,phone,this.star.position)
    const gone=smooth(b+.2,b+rests,t),breath=1+.06*Math.sin(t*5.2)
    this.u.on.value=on*(1-gone);this.u.size.value=(1-.66*k)*(1+.6*gone)*breath;this.u.image.value=.30*smooth(.04,.6,p.y)*(1-.5*smooth(.5,1.2,p.y))
    this.below.position.set(p.x,-p.y,p.z);this.root.visible=this.u.on.value>0
    return {at:p,on:this.u.on.value}
  }
  dispose(){this.star.geometry.dispose();this.star.material.dispose();this.below.material.dispose();this.root.clear()}
}
