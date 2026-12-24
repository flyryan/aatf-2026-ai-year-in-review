import * as T from 'three'
import {windowed} from '../../overture/paint.ts'
import {rand,smooth} from '../../stage/math.ts'
import {project,surfaceTime,type Ascent} from '../../september/ascent.ts'

// The drops of the film's `breach` (september/breach.ts), each in the same place
// at the same moment. There they are painted, and a painted picture has to be
// sent to the card anew for every frame. Here the card draws them itself.
const most=184
export function spray(){
  const a=new Float32Array(most*4),b=new Float32Array(most*3),g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3])
  const drop=new T.InstancedBufferAttribute(a,4),kind=new T.InstancedBufferAttribute(b,3)
  for(const x of [drop,kind])x.setUsage(T.DynamicDrawUsage)
  g.setAttribute('drop',drop);g.setAttribute('kind',kind);g.instanceCount=0
  const size={value:new T.Vector2(1,1)}
  const m=new T.ShaderMaterial({uniforms:{size},depthTest:false,depthWrite:false,transparent:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 drop;attribute vec3 kind;uniform vec2 size;varying vec2 at;varying vec4 body;varying vec3 how;
    void main(){
      float reach=max(drop.z*3.8,drop.w*1.2)+1.5;
      at=position.xy*reach*vec2(1.,-1.);body=drop;how=kind;
      gl_Position=vec4((drop.xy+at)/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    }`,
    fragmentShader:`varying vec2 at;varying vec4 body;varying vec3 how;
    // Paint one more layer as the canvas does with \`screen\`.
    vec4 over(vec4 d,vec3 c,float a){a*=how.y;vec4 s=vec4(c*a,a);return d+s-d*s;}
    float round1(vec2 p,vec2 r,out float px){
      float c=cos(how.x),s=sin(how.x);p=vec2(c*p.x+s*p.y,c*p.y-s*p.x)/r;
      float l=length(p);px=max(1e-4,length(p/max(l,1e-4)/r));
      return (l-1.)/px;
    }
    void main(){
      float r=body.z,tall=body.w,px;
      vec4 c=vec4(0.);
      float d=min(1.,length(at)/(r*3.8))*2.;
      vec4 glow=d<1.?mix(vec4(.839,1.,.949,.6),vec4(.486,.914,.835,.141),d):mix(vec4(.486,.914,.835,.141),vec4(.392,.616,.671,0.),d-1.);
      c=over(c,glow.rgb,glow.a);
      float e=round1(at,vec2(r,tall),px),w=r*.0485;
      c=over(c,vec3(.322,.8,.859),.169*clamp(.5-e,0.,1.));
      c=over(c,vec3(.894,1.,.98),clamp(w+.5-abs(e),0.,1.)*min(1.,2.*w));
      float f=round1(at+vec2(r*.42,r*.41),vec2(r*.35,tall*.39),px);
      c=over(c,how.z>.5?vec3(1.,.937,.745):vec3(.741,1.,1.),clamp(.5-f,0.,1.)*min(1.,r*.7));
      gl_FragColor=c;
    }`})
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false;mesh.renderOrder=8
  return {mesh,set(eye:Ascent,t:number){
    const dt=t-surfaceTime,{w,h}=eye
    let n=0
    size.value.set(w,h)
    if(dt>=-.35&&dt<=1.36)for(let i=0;i<most;i++){
      const turn=6.283185307179586*rand(i+151),s=rand(i+372),elapsed=dt+.19-rand(i*9+55)*.33
      if(elapsed<=0)continue
      const y=(.59+.83*s)*elapsed-1.28*elapsed*elapsed
      if(y<=0)continue
      const dist=.038+.132*rand(i+7)+(.36+.77*rand(i+77))*elapsed
      const p=project(eye,dist*Math.sin(turn),y,dist*Math.cos(turn))
      if(p.d<.074||p.x<0||p.x>w||p.y<0||p.y>h)continue
      const l=rand(i+111)**3,r=Math.min(.034*h,(.00065+.0037*l)*p.k)
      const glow=windowed(elapsed,0,.14,.47,1.12)*smooth(.087,.19,p.d)*smooth(0,.067,y)
      if(glow<=0)continue
      a.set([p.x,p.y,r,r*(1+.72*Math.abs(.59+.83*s-2.56*elapsed))],n*4)
      b.set([Math.atan2(p.x-eye.u,eye.v-p.y),.72*glow,+(s>.52)],n*3);n++
    }
    g.instanceCount=n;mesh.visible=n>0
    drop.needsUpdate=kind.needsUpdate=n>0
  }}
}
