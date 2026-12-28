import * as T from 'three'
import type {Kit} from '../station.ts'
import {TAU} from '../../stage/math.ts'
import {lit,noise,tone} from '../world/glsl.ts'
import {lighting} from '../world/air.ts'
import {dent,eye} from './whirl.ts'

// Black water, and first a whirlpool in it. Frames make rings when they come up out
// of it, and each ring bends what stands on the water.
export const drops=6
export const horizon='vec3(.0009,.0021,.0048)'
// A round sheet, finer towards its middle. The outer rings come last: where the near
// edge of the whirlpool stands before the far wall, it is drawn over it.
export function pond(){
  const sides=144,rows=96,p:number[]=[0,0,0],index:number[]=[],g=new T.BufferGeometry()
  for(let j=1;j<=rows;j++){
    const r=.05*j+110*(j/rows)**6
    for(let i=0;i<sides;i++)p.push(r*Math.cos(TAU*i/sides),0,r*Math.sin(TAU*i/sides))
  }
  for(let i=0;i<sides;i++)index.push(0,1+(i+1)%sides,1+i)
  for(let j=1;j<rows;j++)for(let i=0;i<sides;i++){
    const a=1+(j-1)*sides+i,b=1+(j-1)*sides+(i+1)%sides,c=a+sides,d=b+sides
    index.push(a,b,c,b,d,c)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index)
  return g
}
export interface Drop{x:number,z:number,t:number,size:number}
export function waterMaterial(kit:Kit){
  return new T.ShaderMaterial({
    uniforms:{...lighting(kit.lights,kit.air),mirror:{value:kit.mirror.picture},from:{value:kit.mirror.from},t:{value:0},open:{value:0},show:{value:1},
      drop:{value:Array.from({length:drops},()=>new T.Vector4())},below:{value:null as T.Texture|null},screen:{value:new T.Vector2(1,1)},room:{value:new T.Matrix4()},
      // How far the whirlpool has turned, and how much of it there is.
      turned:{value:0},stir:{value:0},
      // While there is only night around it, the water runs out into the sky.
      far:{value:0}},
    transparent:true,
    vertexShader:dent+`varying vec3 p;varying vec4 q;uniform mat4 from;uniform float t;
      void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=dent(length(position.xz),t);p=w.xyz;q=from*vec4(w.x,0.,w.z,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:tone+noise+lit+dent+`
      varying vec3 p;varying vec4 q;
      uniform sampler2D mirror;uniform float t,open,show;uniform vec4 drop[${drops}];uniform sampler2D below;uniform vec2 screen;
      uniform mat4 room;uniform float turned,stir,far;
      // The whirlpool as the film paints it: broad arms, thin bright lines, and gold in
      // its eye. It turns counterclockwise from above, the inside faster, and its arms
      // trail. Gives light, and how the water leans there.
      vec3 whirl(vec2 e,vec3 V,out vec2 lean){
        float r=length(e)+.0001,L=log(r+.3),a=turned*(.75+1.1/(1.+r))-1.5*L;
        vec2 dir=e/r,s=mat2(cos(a),-sin(a),sin(a),cos(a))*vec2(dir.x,-dir.y);
        float fold=fbm(s*2.3+vec2(1.3*L+.5*turned,-.3*L)),foam=fbm(s*5.1+vec2(.6*turned,2.4*L)+.5*fold);
        float fine=fbm(s*8.4+vec2(3.4*L+.9*turned,.4*L)+.5*foam);
        float slope=(dent(r+.02,t)-dent(r-.02,t))*25.;
        lean=dir*slope+dir*(fold-.47)*1.1;
        // How much of the pattern one pixel covers. The arms are long, so it is less along them.
        float glint=abs(fine-.47),width=max(length(fwidth(e))*2.2/(r+.12),.004);
        float line=exp(-glint/(.022+width))*smoothstep(.30,.62,foam),wide=smoothstep(.30,.68,fold+.25*(foam-.47)),edge=smoothstep(.44,.72,.5*fold+.55*foam);
        vec3 N=normalize(vec3(-lean.x,1.,-lean.y));
        // The far wall of the funnel faces us, the near one does not.
        float face=.35+.65*smoothstep(.1,.95,dot(N,V));
        vec3 c=vec3(.006,.046,.066)+vec3(.012,.225,.225)*wide+vec3(.055,.24,.225)*edge+vec3(.42,.70,.60)*line;
        c*=face*(1.-.55*smoothstep(2.2,.7,r));
        float hot=smoothstep(1.5,.15,r)*opened(t);
        c=mix(c,vec3(1.,.60,.20)*(.10+.50*edge+.9*line+.5*wide),hot*.9);
        c+=vec3(1.,.66,.26)*1.1*exp(-r*r*5.)*opened(t);
        return light(min(c,1.))*(1.+1.4*exp(-r*r*7.)*opened(t));
      }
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
        vec2 off=here-vec2(${eye[0].toFixed(1)},${eye[2].toFixed(4)});float shed=stir*smoothstep(10.5,4.5,length(off));
        vec3 spun=vec3(0.);
        if(shed>0.){vec2 lean;spun=whirl(off,V,lean)*shed;slope+=lean*.16*shed;}
        vec2 uv=q.xy/q.w*.5+.5;
        vec2 shift=vec2(slope.x,slope.y*1.7)/(1.+d*.10);
        vec3 back=texture2D(mirror,uv+shift).rgb*.5;
        back+=texture2D(mirror,uv+shift*1.12+vec2(0.,.004)).rgb*.25+texture2D(mirror,uv+shift*.9-vec2(0.,.004)).rgb*.25;
        vec3 N=normalize(vec3(-slope.x*1.6,1.,-slope.y*1.6));
        float f=.06+.94*pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec3 c=vec3(.0010,.0030,.0052)+back*(.30+.70*f);
        c+=lightAt(p,N,.2)*vec3(.006,.012,.015);
        c=c*(1.-.6*shed)+spun;
        // Night sky along the crests of the rings.
        c+=vec3(.030,.062,.095)*crest*(.25+f);
        // The plan is already lit below us and shines through as we come down.
        vec3 deep=open>0.?light(texture2D(below,gl_FragCoord.xy/screen+slope*.10).rgb):vec3(0.);
        c=mix(c,deep*1.15+c*.5,open*(1.-f)*smoothstep(7.,2.,d));
        c=mix(c,vec3(.0014,.0034,.0066),1.-exp(-max(0.,d-5.)*.05));
        gl_FragColor=vec4(mix(c,${horizon}+vec3(.0020,.0048,.0098),far*smoothstep(14.,60.,d)),show);
      }`})
}
