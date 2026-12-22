import {Mesh,ShaderMaterial,SphereGeometry,Vector3} from 'three'
import {rand,smooth,TAU} from '../stage/math.ts'
import {drop,notes,point,type Pt} from './route.ts'
import {Filament} from './tail.ts'
import {Sparks,star,aura,streak,dew,milk,candle,coreLight,goldDust} from './sparks.ts'
import type {Stage} from './night.ts'

const vertexShader=/* glsl */`
varying vec3 n;
varying vec3 p;
void main(){
  n=normalize(normalMatrix*normal);
  p=(modelViewMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(p,1.);
}`
const fragmentShader=/* glsl */`
uniform float spark;
uniform float time;
uniform float reflected;
varying vec3 n;
varying vec3 p;
void main(){
  vec3 N=normalize(n),V=normalize(-p);
  float facing=max(0.,dot(N,V));
  float u=1.-facing;
  vec3 R=reflect(-V,N);
  float f=pow(max(0.,dot(R,normalize(vec3(-.68,.74,.091)))),13.);
  float stria=(1.-smoothstep(.008,.057,abs(R.y-R.x*.32-.62)))*step(R.x,-.2);
  float edge=smoothstep(.263,.66,u);
  vec3 c=mix(vec3(.954,.391,.055),vec3(1.34,.93,.32),pow(facing,4.));
  c=mix(c,vec3(1.31,1.11,.63),edge);
  c+=vec3(1.,.703,.41)*exp(-6.*length(R.xy-vec2(.68,-.62)));
  c+=vec3(1.2,1.44,1.72)*(f+.5*stria);
  float close=smoothstep(15.8,16.,time)*(1.-smoothstep(23.8,24.,time));
  c+=mix(vec3(.42,.341,.184),vec3(.186,.076,0.),close)*spark;
  gl_FragColor=vec4(c,0.);
}`

const strikes=notes.slice(2,-1)

export function ball(t:number):Pt{
  const p=drop(t)
  const lip=1-smooth(15.29,15.65,t)
  const key=smooth(15.8,16,t)*(1-smooth(23.8,24,t))
  const bridge=smooth(23.8,24,t)*(1-smooth(30.3,30.52,t))
  const lens=smooth(15.38,15.8,t)*(1-smooth(15.8,16,t))
  p[0]+=.196*lip+.216*bridge
  p[1]+=.185*key
  p[2]-=.184*lens
  return p
}

export class Mallet{
  private stone:Mesh
  private wax:Sparks
  private tail:Filament
  private stage:Stage
  constructor(stage:Stage){
    this.stage=stage
    this.stone=new Mesh(new SphereGeometry(1,34,25),new ShaderMaterial({
      uniforms:stage.uniforms,vertexShader,fragmentShader
    }))
    stage.scene.add(this.stone)
    this.wax=new Sparks(stage,1900,true)
    this.tail=new Filament(stage,640)
  }
  draw(t:number,eye:Vector3,low=false){
    const u=this.stage.uniforms
    const spark=u.spark.value
    const p=ball(t)
    const r=(.197+.047*smooth(27,31,t)+.212*(1-smooth(8.44,10.39,t)))*(1-smooth(31.939,32.066,t))
    const power=smooth(7.71,8.31,t)*(low?.63:1)
    // The lens is closest to the note here, and the bar itself also
    // flares. Keep the note gold through the close-up.
    const close=smooth(15.8,16,t)*(1-smooth(23.8,24,t))
    const flash=spark*(1-.887*close)
    const haze=smooth(14,34,u.focus.value)
    this.stone.visible=t<32.03
    if(this.stone.visible){
      const a=point(ball(t+.007)),b=point(ball(t-.007))
      const axis=a.sub(b)
      this.stone.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis.normalize())
      this.stone.position.set(...p)
      const oblong=low?0:.167*(1-spark)
      this.stone.scale.set(r*(1-.38*oblong),r*(1+oblong),r*(1-.38*oblong))
      const towards=eye.clone().sub(this.stone.position).normalize()
      const front=this.stone.position.clone().addScaledVector(towards,r*1.3).toArray() as Pt
      this.wax.dot(p,r*(19+haze*9),candle,power*(.333+.35*flash+.386*haze),aura)
      this.wax.dot(front,r*10,0xffda74,power*(.078+.221*haze),aura)
      this.wax.dot(front,r*11,milk,power*.82*flash,star,.294+t*.09)
      this.wax.dot(front,r*(7+14*spark),milk,power*flash*.48,streak,.04)
    }
    if(t>=8&&t<=32.61){
      const dt=.45+.24*(1-smooth(13.45,17.56,t))+.27*smooth(29.9,30.65,t)
      const age=Math.max(t-32,0)
      const end=Math.min(t,32)
      // A hot stem with two counter-wound, thinner strands. Every
      // sample comes from the actual path through the intervening notes.
      const length=dt-age
      if(length>0){
        const trail=Array.from({length:111},(_,j)=>ball(end-j*length/110))
        const k=(1-age/dt)**1.45*power*(1+.39*haze)
        this.tail.line(trail,0xff9631,q=>k*.407*(1-q)**1.72,q=>r*(1.38-q))
        this.tail.line(trail,0xffed90,q=>k*1.24*(1-q),q=>.065*(1-q*.91)*(1+.64*haze))
        for(const way of [0,Math.PI]){
          const spiral=trail.map(([x,y,z],i):Pt=>{
            const a=end*5-i*.093+way,s=(i/110)**.69
            return [x+.239*s*Math.sin(a),y+.412*s*Math.cos(a),z+.077*s*Math.cos(a)]
          })
          this.tail.line(spiral,way===0?0xffb453:0xffedba,q=>k*.951*(1-q)**1.52,q=>.037*(1-q*.78))
        }
      }
      if(!low)for(let i=0;i<117;i++){
        const v=(rand(i*7.37)+t*1.04)%1,ago=v*.97,when=t-ago
        if(when>32)continue
        const where=ball(when)
        const phase=when
        where[0]+=ago*(rand(i*18.9)-.5)*1.25
        where[1]+=ago*((rand(31*i)-.3)*1.48-ago*.74)
        where[2]+=ago*.48*Math.sin(i+t*1.72)
        const scale=(.066+.341*rand(i*5.79)**3)*(.72+.27*Math.cos(phase*9.86+i))
        this.wax.dot(where,scale,i%7===0?milk:candle,power*1.29*(1-v)**1.69,i%11===0?star:coreLight,i)
      }
    }
    for(const [j,strike] of strikes.entries()){
      const dt=t-strike[0]
      if(dt<0||dt>1.26)continue
      const bridge=strike[0]>=24,train=!bridge&&strike[0]>=15.8
      const v=bridge?.78:train?.94:1.19
      const origin=ball(strike[0])
      const seed=3467*j
      const count=low?8:bridge?49:train?56:89
      const ignition=train?smooth(.02,.133,dt):smooth(0,.057,dt)
      for(let i=0;i<count;i++){
        const k=seed+i*3.18
        const life=(.32+.802*rand(k+153))*v,f=dt/life
        if(f>=1)continue
        const a=rand(k+3.15)*TAU
        const radius=(.5+2.54*rand(k+124))*v*(1-(1-f)**2.8)
        const x=origin[0]+(train?Math.cos(a):rand(k+23))*.981*radius
        const y=origin[1]+(train?.12+1.36*rand(k+14):.28+Math.sin(a))*radius-4.9*dt*dt
        const z=origin[2]+(train?Math.sin(a):Math.cos(a))*radius
        const size=.052+.213*rand(k+411)**3
        const tint=i%5===1?dew:i%3?milk:candle
        this.wax.dot([x,y,z],i%9?size:size*3.6,tint,ignition*(1-f)**1.59*(.54+.92*rand(k*81)),i%9?i%8?coreLight:goldDust:star,1.97*a+dt)
      }
    }
    this.tail.done()
    this.wax.done()
  }
}
