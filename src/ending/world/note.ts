import {CanvasTexture,DataTexture,RedFormat,FloatType,Group,Mesh,PlaneGeometry,ShaderMaterial,LinearFilter,LinearMipmapLinearFilter,NearestFilter,Vector3} from 'three'
import type {Kit} from '../station.ts'
import {noise} from './glsl.ts'
import {red} from './line.ts'
import {script} from './hand.ts'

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
  const s=script(text,{width:width/size,rows,align}),k=size/s.px
  const map=new CanvasTexture(s.canvas);map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;map.anisotropy=8
  // Two pictures: the ink, and when the point comes past each spot. The second
  // is never blended with its neighbours.
  const when=new DataTexture(s.when,s.whenW,s.whenH,RedFormat,FloatType);when.minFilter=when.magFilter=NearestFilter;when.needsUpdate=true
  const W=s.canvas.width*k,H=s.canvas.height*k
  const u={map:{value:map},when:{value:when},upto:{value:0},gone:{value:0},gold:{value:0},now:kit.air.now,scale:{value:[W/size,H/size]}}
  const mesh=new Mesh(new PlaneGeometry(W,H),new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:/* glsl */`uniform sampler2D map;uniform sampler2D when;uniform float upto;uniform float gone;uniform float gold;uniform float now;uniform vec2 scale;varying vec2 at;${noise}
void main(){
  float ink=texture2D(map,at,-.5).r;
  if(ink<.01)discard;
  float t=texture2D(when,vec2(at.x,1.-at.y)).r;
  float on=smoothstep(0.,.0035,upto-t)*smoothstep(0.,.02,t-gone+.0001);
  vec2 p=at*scale;
  float close=smoothstep(.02,.004,max(fwidth(p).x,fwidth(p).y));
  float tooth=value(p*vec2(96.,74.))*.55+value(p*vec2(38.,47.)+7.)*.45;
  float a=ink*on*mix(.94,smoothstep(.20,.50,tooth+ink*.34),close);
  if(a<.02)discard;
  float fresh=exp(-(upto-t)*70.)*step(upto,.9999);
  vec3 c=vec3(${red.join()})*(.80+.55*tooth)+vec3(.55,.04,.015)*.30+vec3(1.,.16,.05)*fresh*1.6;
  float run=exp(-pow((at.x+at.y*.25-fract(now*.12)*1.6+.3)*5.,2.));
  c=mix(c,vec3(1.,.62,.20)*(1.+run),gold*.9);
  gl_FragColor=vec4(c,a);
}`}))
  mesh.position.set((s.canvas.width/2-s.left)*k,(s.base-s.canvas.height/2)*k,0);mesh.renderOrder=7
  const root=new Group();root.add(mesh)
  return {root,width:s.wide*k,height:s.tall*k,
    set(v,gone=0,gold=0){u.upto.value=v<=0?-1:v;u.gone.value=gone;u.gold.value=gold;root.visible=v>0&&gone<1},
    tip(v){const {x,y,down}=s.at(v);return {at:new Vector3((x-s.left)*k,(s.base-y)*k,0),down}},
    dispose(){map.dispose();when.dispose();mesh.geometry.dispose();mesh.material.dispose()}}
}
