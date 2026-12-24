import * as T from 'three'
import type {Kit} from '../station.ts'
import {lit,noise,tone} from '../world/glsl.ts'
import {lighting} from '../world/air.ts'

// Black water that was the hall's floor a moment ago. Flakes and frames
// make rings in it, and each ring bends what stands on the water.
export const drops=14
export interface Drop{x:number,z:number,t:number,size:number}
export function waterMaterial(kit:Kit){
  return new T.ShaderMaterial({
    uniforms:{...lighting(kit.lights,kit.air),mirror:{value:kit.mirror.picture},from:{value:kit.mirror.from},t:{value:0},open:{value:0},show:{value:1},
      drop:{value:Array.from({length:drops},()=>new T.Vector4())},below:{value:null as T.Texture|null},screen:{value:new T.Vector2(1,1)},room:{value:new T.Matrix4()}},
    transparent:true,
    vertexShader:`varying vec3 p;varying vec4 q;uniform mat4 from;
      void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;q=from*vec4(w.x,0.,w.z,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:tone+noise+lit+`
      varying vec3 p;varying vec4 q;
      uniform sampler2D mirror;uniform float t,open,show;uniform vec4 drop[${drops}];uniform sampler2D below;uniform vec2 screen;
      uniform mat4 room;
      void main(){
        vec3 V=cameraPosition-p;float d=length(V);V/=d;
        vec2 here=(room*vec4(p,1.)).xz;
        vec2 s=vec2(0.);float crest=0.;
        for(int i=0;i<${drops};i++){
          float age=t-drop[i].z;
          if(age<=0.||drop[i].w<=0.)continue;
          vec2 e=here-drop[i].xy;float r=length(e)+.0001;
          float at=r-.62*age;
          float k=9./(.35+.22*age);
          float env=exp(-at*at*(5./(.16+.3*age)))*exp(-age*.62)*smoothstep(0.,.12,age)/(1.+1.2*r);
          float wave1=cos(at*k)*env*drop[i].w;
          s+=e/r*wave1;crest+=max(0.,wave1);
        }
        vec2 swell=vec2(fbm(here*.9+t*.13),fbm(here*.9+21.-t*.11))-.47;
        vec2 fine=vec2(value(here*7.+t*.6),value(here*7.+9.-t*.5))-.5;
        vec2 slope=s*.30+swell*.05+fine*.012/(1.+d*.3);
        vec2 uv=q.xy/q.w*.5+.5;
        vec2 shift=vec2(slope.x,slope.y*1.7)/(1.+d*.10);
        vec3 back=texture2D(mirror,uv+shift).rgb*.5;
        back+=texture2D(mirror,uv+shift*1.12+vec2(0.,.004)).rgb*.25+texture2D(mirror,uv+shift*.9-vec2(0.,.004)).rgb*.25;
        vec3 N=normalize(vec3(-slope.x*1.6,1.,-slope.y*1.6));
        float f=.06+.94*pow(1.-max(0.,dot(N,V)),4.);
        vec3 c=vec3(.0010,.0030,.0052)+back*(.30+.70*f);
        c+=lightAt(p,N,.2)*vec3(.006,.012,.015);
        // Night sky along the crests of the rings.
        c+=vec3(.030,.062,.095)*crest*(.25+f);
        // The plan is already lit below us and shines through as we come down.
        vec3 deep=open>0.?light(texture2D(below,gl_FragCoord.xy/screen+slope*.10).rgb):vec3(0.);
        c=mix(c,deep*1.15+c*.5,open*(1.-f)*smoothstep(7.,2.,d));
        gl_FragColor=vec4(mix(c,vec3(.0014,.0034,.0066),1.-exp(-max(0.,d-5.)*.05)),show);
      }`})
}
