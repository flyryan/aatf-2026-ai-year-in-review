import * as T from 'three'
import {lots} from '../swirl/place.ts'
import {base,cloud,drift} from '../swirl/glsl.ts'
import {leads} from '../path.ts'
import {beats} from './clock.ts'

// Every lamp of the library, ten thousand of them. Lamp number i becomes light
// number i of the next station, in the very place where that one begins; there
// the two change over.
export function lamps(){
  const uniforms={film:{value:new T.Matrix4()},lens:{value:new T.Matrix4()},t:{value:0},size:{value:new T.Vector2(1,1)}}
  const g=new T.InstancedBufferGeometry(),block=lots()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3])
  g.setAttribute('flight',new T.InstancedBufferAttribute(Float32Array.from(block.flight),4))
  g.setAttribute('variety',new T.InstancedBufferAttribute(Float32Array.from(block.variety),4))
  g.instanceCount=block.flight.length/4
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:base+`
    attribute vec4 flight,variety;uniform mat4 film,lens;uniform float t;uniform vec2 size;
    varying vec2 v;varying vec3 ink;`+drift+cloud+`
    void main(){
      float there=t-32.;
      float age=t-${beats.loose.toFixed(2)}-variety.y*1.4+.2;
      float shine=smoothstep(0.,.35,age)*(1.-cloud(there));
      if(shine<=.002){gl_Position=vec4(-3.,0.,0.,1.);return;}
      // Up out of his pool, in the space of that shot,
      float up=age*(.13+.24*variety.z)+.15*age*age*(.35+variety.w);
      float a=6.2831853*flight.w+2.*age*(.6+.5*variety.z)-1.5*up;
      float r=(.10+.84*sqrt(variety.w))*(1.+.10*sin(age*1.7+variety.x*9.))*(1.+.45*max(0.,up-.25));
      vec4 p=film*vec4(r*cos(a),up-.04,r*sin(a),1.);
      // then into the air around the visitor.
      vec4 q=modelViewMatrix*vec4(drifting(there)+vec3(0.,0.,${leads.pool[1].toFixed(2)}),1.);
      float k=smoothstep(0.,1.,(t-29.6-.6*variety.y)/1.2);
      p=vec4(mix(p.xyz,q.xyz,k),1.);
      mat4 through=lens*(1.-k)+projectionMatrix*k;
      vec4 clip=through*p;
      float px=(.012+.022*variety.x)*mix(.30,1.,k)*through[1][1]*size.y*.5/max(.25,-p.z);
      float body=max(px,1.25);
      float glint=.55+.45*sin(age*(3.+5.*variety.w)+variety.x*60.);
      ink=mix(vec3(1.,.66,.26),vec3(1.,.80,.46),variety.z)*shine*mix(glint,.40+.62*variety.z,k)*min(1.,px/body+.25)*smoothstep(.10,.55,-p.z);
      clip.xy+=position.xy*body*3.2/size*2.*clip.w;
      v=position.xy;gl_Position=clip;
    }`,fragmentShader:`
    varying vec2 v;varying vec3 ink;
    void main(){float r=dot(v,v)*10.;gl_FragColor=vec4(ink*(1.25*exp(-r*2.6)+.16*exp(-r*.45))*(1.-smoothstep(.7,1.,dot(v,v))),1.);}`})
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false;mesh.renderOrder=60
  return {mesh,uniforms}
}
