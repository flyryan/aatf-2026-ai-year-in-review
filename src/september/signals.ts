import * as T from 'three'
import {agents,dispatch,station} from './camera.ts'
import {rand} from '../stage/math.ts'

type Uniforms=Record<string,T.IUniform>
function sprite(g:T.InstancedBufferGeometry,uniforms:Uniforms,vertexShader:string,fragmentShader:string){
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,blending:T.AdditiveBlending,
    depthTest:true,depthWrite:false,transparent:true,side:T.DoubleSide})
  mat.forceSinglePass=true
  const item=new T.Mesh(g,mat)
  item.frustumCulled=false
  return item
}

function points(count:number){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  g.setIndex([0,1,2,2,1,3])
  g.instanceCount=count
  return g
}

export function stations(uniforms:Uniforms){
  const g=points(agents)
  const socket=[],spark=[]
  for(let i=0;i<agents;i++){
    const {x,y,z,trigger}=station(i)
    socket.push(x,y,z,trigger)
    spark.push(rand(i*53.8),rand(i+897))
  }
  g.setAttribute('socket',new T.InstancedBufferAttribute(new Float32Array(socket),4))
  g.setAttribute('spark',new T.InstancedBufferAttribute(new Float32Array(spark),2))
  return sprite(g,uniforms,`
    uniform float seconds;
    uniform vec2 viewport;
    attribute vec4 socket;
    attribute vec2 spark;
    varying vec2 v;
    varying vec3 radiance;
    void main(){
      float age=seconds-socket.w;
      if(age<=0.){gl_Position=vec4(-3.,0.,0.,1.);return;}
      vec4 eye=viewMatrix*vec4(socket.xyz,1.);
      eye.z+=.05;
      vec4 clip=projectionMatrix*eye;
      float distance=length(eye.xyz);
      float power=smoothstep(0.,.17,age)*(.69+.49*spark.x+.68*exp(-abs(age-.22)*3.6));
      power*=1.-.66*smoothstep(23.6,28.,seconds);
      float sz=.289+.258*spark.y+.185*exp(-abs(age-.28)*6.);
      vec2 screen=vec2(1.,viewport.x/viewport.y);
      float reach=max(2.87*clip.w/viewport.y,sz*projectionMatrix[1][1]);
      clip.xy+=position.xy*(screen/screen.y)*reach;
      gl_Position=clip;
      v=position.xy;
      radiance=mix(vec3(1.,.46,.14),vec3(1.,.88,.52),spark.y)*power;
    }`,`
    varying vec2 v;
    varying vec3 radiance;
    void main(){
      float r=dot(v,v);
      float power=1.53*exp(-r*123.)+.458*exp(-r*27.)+.126*exp(-r*3.5);
      gl_FragColor=vec4(radiance*power,1.);
    }`)
}

export function routes(uniforms:Uniforms){
  const g=new T.InstancedBufferGeometry(),n=36
  const from=[],to=[],mid=[],clock=[],vert=[],indices=[]
  for(let j=0;j<=n;j++){
    const k=2*j
    vert.push(j/n,-1,0,j/n,1,0)
    if(j<n)indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vert,3))
  g.setIndex(indices)
  g.instanceCount=994
  for(let i=0;i<g.instanceCount;i++){
    const d=dispatch(i)
    from.push(...d.from);to.push(...d.to);mid.push(...d.mid)
    clock.push(d.start,d.duration,d.final?1:0,rand(i*25+99))
  }
  for(const [key,arr] of Object.entries({sender:from,receiver:to,relay:mid,stamp:clock}))
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(arr),key==='stamp'?4:3))
  return sprite(g,uniforms,`
    attribute vec3 sender,receiver,relay;
    attribute vec4 stamp;
    uniform float seconds;
    uniform vec2 viewport;
    varying vec3 trail;
    varying vec3 hue;
    vec3 route(float u){
      return mix(mix(sender,relay,u),mix(relay,receiver,u),u);
    }
    void main(){
      float travel=(seconds-stamp.x)/stamp.y;
      if(travel<0.||travel>1.6){
        gl_Position=vec4(-3.,0.,0.,1.);return;
      }
      float length=mix(.18,.47,stamp.w);
      float u=clamp(travel-position.x*length,0.,1.);
      vec4 a=projectionMatrix*viewMatrix*vec4(route(u),1.);
      vec4 b=projectionMatrix*viewMatrix*vec4(route(u+.003),1.);
      vec2 dir=normalize(viewport*(b.xy*a.w-a.xy*b.w)+vec2(1.e-8));
      float rad=(.65+1.23*stamp.w)*clamp(viewport.y/770.,.79,1.79);
      rad+=exp(-position.x*15.)*1.8;
      a.xy+=vec2(-dir.y,dir.x)*position.y*rad*3.35*a.w/viewport;
      gl_Position=a;
      trail=vec3(position.x,position.y,smoothstep(.0,.06,travel)*
        (1.-smoothstep(28.46,29.,seconds))*(1.-smoothstep(.978,1.+length,travel))*(.47+.56*stamp.w));
      hue=mix(vec3(1.,.39,.122),vec3(1.,.854,.499),stamp.w);
    }`,`
    varying vec3 trail;
    varying vec3 hue;
    void main(){
      // On a trail seen on edge the middle of a pixel can lie far outside it.
      float x=clamp(trail.x,0.,1.),y=trail.y;
      float pulse=exp(-23.*x);
      float core=exp(-40.*y*y);
      float scatter=exp(-4.1*y*y);
      float a=(.58*core+.132*scatter+1.31*pulse*scatter)*trail.z*(1.-x)*(1.-x);
      gl_FragColor=vec4(hue+vec3(.08,.26,.39)*pulse,a);
    }`)
}
