import {CanvasTexture,DataTexture,RedFormat,FloatType,Group,Mesh,PlaneGeometry,ShaderMaterial,LinearFilter,LinearMipmapLinearFilter,NearestFilter,NoColorSpace,Vector3} from 'three'
import type {Texture} from 'three'
import type {Kit} from '../station.ts'
import type {Step} from '../../overture/shaders.ts'
import {noise} from './glsl.ts'
import {over,typed,typedVertex,typing} from './type.ts'
import {red} from './line.ts'
import {script,scripting,type Script} from './hand.ts'

export interface NoteOptions{
  text:string
  // The widest a row may get, in metres, and how tall a row of writing is.
  width:number
  size?:number
  // Break it yourself: one entry each row. Otherwise it wraps at `width`.
  rows?:readonly string[]
  align?:'left'|'center'
}
export interface Note{
  readonly root:Group
  readonly width:number,readonly height:number
  // Written up to here, 0 to 1, stroke by stroke. The second value rubs it out
  // from the start, and gold runs through what is there.
  set(u:number,gone?:number,gold?:number):void
  // Where the pencil's point is, and whether it touches the page.
  tip(u:number):{at:Vector3,down:boolean}
  dispose():void
}
// The person's note, in red pencil, in the air. Its place is the start of the
// first row, on the line.
export function note(kit:Kit,{text,width,size=.2,rows,align='left'}:NoteOptions):Note{
  const s=script(text,{width:width/size,rows,align}),map=new CanvasTexture(s.canvas)
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.anisotropy=8
  return written(kit,s,map,size)
}
// The same in small steps, for prepare(): const n=yield* writing(kit,{...})
export function* writing(kit:Kit,{text,width,size=.2,rows,align='left'}:NoteOptions):Generator<Step,Note>{
  const s=yield* scripting(text,{width:width/size,rows,align})
  yield 'work'
  return written(kit,s,yield* kit.send(s.canvas,{color:NoColorSpace}),size)
}
function written(kit:Kit,s:Script,map:Texture,size:number):Note{
  const k=size/s.px
  // Two pictures: the ink, and when the point comes past each spot. The second
  // is never blended with its neighbours.
  const when=new DataTexture(s.when,s.whenW,s.whenH,RedFormat,FloatType);when.minFilter=when.magFilter=NearestFilter;when.needsUpdate=true
  const W=s.canvas.width*k,H=s.canvas.height*k
  const u={map:{value:map},when:{value:when},upto:{value:0},gone:{value:0},gold:{value:0},now:kit.air.now,scale:{value:[W/size,H/size]},...typing(kit)}
  const mesh=new Mesh(new PlaneGeometry(W,H),new ShaderMaterial({uniforms:u,transparent:true,
    vertexShader:`varying vec2 at;${typedVertex}
void main(){at=uv;vec4 v=modelViewMatrix*vec4(position,1.);soften(v);gl_Position=projectionMatrix*v;}`,
    fragmentShader:/* glsl */`uniform sampler2D map;uniform sampler2D when;uniform float upto;uniform float gone;uniform float gold;uniform float now;uniform vec2 scale;varying vec2 at;${noise}${typed}
void main(){
  float wet=ink(map,at).r;
  if(wet<.004)discard;
  float t=texture2D(when,vec2(at.x,1.-at.y)).r;
  float on=smoothstep(0.,.0035,upto-t)*(gone>0.?smoothstep(0.,.02,t-gone):1.);
  vec2 p=at*scale;
  // Wax lies on the tops of a paper's tooth. Seen from near it is all grain,
  // from further off only a stroke that is fuller here and thinner there.
  float close=smoothstep(.014,.003,max(fwidth(p).x,fwidth(p).y))*smoothstep(3.,.5,coc);
  float tooth=value(p*vec2(118.,96.))*.5+value(p*vec2(51.,60.)+7.)*.5,press=.5+.5*value(vec2(t*61.,3.))+.3*value(vec2(t*190.,9.));
  float grain=smoothstep(.70,.18,tooth+(1.-wet)*.55-press*.34);
  float a=wet*on*mix(.80+.2*press,grain,close);
  if(a<.004)discard;
  float fresh=exp(-(upto-t)*70.)*step(upto,.9999);
  vec3 c=vec3(${red.join()})*(.78+.34*press+.3*(tooth-.5))+vec3(1.,.16,.05)*fresh*1.6;
  float off1=(at.x+at.y*.25-fract(now*.12)*1.6+.3)*5.,run=exp(-off1*off1);
  c=mix(c,vec3(1.,.62,.20)*(1.+run),gold*.9);
  gl_FragColor=vec4(c,a*open1());
}`}))
  mesh.position.set((s.canvas.width/2-s.left)*k,(s.base-s.canvas.height/2)*k,0);mesh.renderOrder=7
  const root=new Group();root.add(over(mesh))
  return {root,width:s.wide*k,height:s.tall*k,
    set(v,gone=0,gold=0){u.upto.value=v<=0?-1:v>=1?1.02:v;u.gone.value=gone;u.gold.value=gold;root.visible=v>0&&gone<1},
    tip(v){const {x,y,down}=s.at(v);return {at:new Vector3((x-s.left)*k,(s.base-y)*k,0),down}},
    dispose(){map.dispose();when.dispose();mesh.geometry.dispose();mesh.material.dispose()}}
}
