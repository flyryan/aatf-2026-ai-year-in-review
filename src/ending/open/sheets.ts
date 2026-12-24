import {BoxGeometry,BufferGeometry,Float32BufferAttribute,Group,Matrix4,Mesh,PlaneGeometry,ShaderMaterial,CustomBlending,AddEquation,OneFactor,OneMinusSrcAlphaFactor,type Texture} from 'three'
import type {Kit} from '../station.ts'
import {lighting} from '../world/air.ts'
import {lit,noise} from '../world/glsl.ts'
import {brass,rods} from '../world/pane.ts'

// The painted room as painters filmed it a hundred years ago: every part on a
// large sheet of glass of its own, one behind the other.
export interface Sheet{
  readonly root:Group
  set(show:number,edge:number,glass:number):void
  dispose():void
}
// `on` is where the painting lies on the glass: middle and size, in metres.
export function sheet(kit:Kit,{map,w,h,on,height,stand,order}:{map:Texture,w:number,h:number,on:readonly [number,number,number,number],height:number,stand:boolean,order:number}):Sheet{
  const root=new Group(),d=.022,u={...lighting(kit.lights,kit.air),map:{value:map},show:{value:1},edge:{value:.3},glass:{value:1},size:{value:[w,h]},on:{value:[...on]}}
  const vertexShader='varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;void main(){at=uv;o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}'
  const paint=new Mesh(new PlaneGeometry(on[2],on[3]),new ShaderMaterial({uniforms:u,transparent:true,vertexShader,side:2,
    blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
    fragmentShader:`uniform sampler2D map;uniform float show;varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;
      void main(){vec4 c=texture2D(map,at);if(c.a<.05)discard;float a=c.a*show;gl_FragColor=vec4(c.rgb*1.12*(gl_FrontFacing?1.:.4)*a,a);}`}))
  paint.position.set(on[0],on[1],0);paint.renderOrder=order
  // The polished front only adds what it mirrors.
  const front=new Mesh(new PlaneGeometry(w,h),new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:2,vertexShader,
    blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneFactor,
    fragmentShader:`uniform float glass;uniform vec2 size;uniform float edge;varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;${noise}${lit}
      void main(){
        vec3 ray=normalize(w-cameraPosition),m=normalize(n);if(dot(ray,m)>0.)m=-m;
        float facing=clamp(-dot(ray,m),0.,1.),back=.04+.96*pow(1.-facing,5.);
        vec2 e=min(at,1.-at)*size;
        vec3 c=windowIn(w,reflect(ray,m),.02)*back*2.4+vec3(.42,1.,.80)*(.0010+.020*edge*exp(-min(e.x,e.y)*14.));
        gl_FragColor=vec4(c*glass,0.);
      }`}))
  front.position.z=d/2+.001;front.renderOrder=order;front.layers.set(1)
  // The cut edge carries the light of what is painted next to it.
  const p:number[]=[],m:number[]=[],uv:number[]=[]
  for(const [x,y,a,b] of [[0,h/2,w+d,d*.8],[0,-h/2,w+d,d*.8],[w/2,0,d*.8,h],[-w/2,0,d*.8,h]]){
    const q=new BoxGeometry(a,b,d,1,1,1).toNonIndexed().applyMatrix4(new Matrix4().makeTranslation(x,y,0)),v=q.getAttribute('position').array
    p.push(...v);m.push(...q.getAttribute('normal').array);q.dispose()
  }
  for(let i=0;i<p.length;i+=3)uv.push((p[i]-on[0])/on[2]+.5,(p[i+1]-on[1])/on[3]+.5)
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(m,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  const rim=new Mesh(g,new ShaderMaterial({uniforms:u,vertexShader,
    fragmentShader:`uniform sampler2D map;uniform float edge;uniform float show;varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;${noise}${lit}
      void main(){
        const vec3 green=vec3(.42,1.,.80);
        vec3 ray=normalize(w-cameraPosition),m=normalize(n);
        vec4 c=textureLod(map,clamp(at,.03,.97),5.);
        float along=abs(m.x)>.6?o.y:o.x,vein=.7+.5*value(vec2(along*2.3,o.z*60.));
        vec3 l=c.rgb*c.a*green*(.9+edge*1.6)*vein+green*vec3(.15,.17,.13)*edge*vein+lightAt(w,m,.5)*green*.10;
        l+=seen(w,reflect(ray,m),.12,-1)*(.10+.9*pow(1.-clamp(-dot(ray,m),0.,1.),5.));
        gl_FragColor=vec4(l*show+vec3(.001,.003,.003),1.);
      }`}))
  root.add(paint,front,rim)
  let legs:Mesh|undefined
  if(stand){legs=new Mesh(rods(w,h,d,height,.494),brass(kit));root.add(legs)}
  return {root,
    set(show,edge,glass){u.show.value=show;u.edge.value=edge;u.glass.value=glass;front.visible=glass>.01},
    dispose(){for(const o of [paint,front,rim,legs])if(o){o.geometry.dispose();(o.material as ShaderMaterial).dispose()}}
  }
}
