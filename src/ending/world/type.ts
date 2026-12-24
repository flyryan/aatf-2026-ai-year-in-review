import type {Object3D} from 'three'
import type {Kit} from '../station.ts'

// Type, notes and the red line are drawn after the lens, so that the soft hall
// behind them never bleeds into their edges. They bring their own softness, from
// their own distance, and ask the depth of the hall what stands before them.
//   o=over(mesh)                        on every mesh that belongs there
//   uniforms:{…,...typing(kit)}         vertex: typedVertex and soften(viewPosition)
//   fragment: typed                     alpha*=open1() and ink(map,at)
// The material has to be see-through and may not test against its own kind.
export function over<T extends Object3D>(o:T):T{o.traverse(x=>{x.userData.over=true});return o}
// Called once a station is built: seen and mirrored stays so, seen only as well.
export function lift(root:Object3D){
  root.traverse(o=>{
    if(!o.userData.over||o.layers.isEnabled(3))return
    if(o.layers.isEnabled(0))o.layers.set(2),o.layers.enable(3)
    else if(o.layers.isEnabled(1))o.layers.set(3)
  })
}
export const typing=({air}:Kit)=>({veil:air.veil,behind:air.behind,span:air.span,size:air.size,sharp:air.sharp,widest:air.widest})
export const typedVertex=/* glsl */`
#ifndef TYPED
#define TYPED
uniform float veil;uniform vec2 size;uniform vec2 sharp;uniform float widest;
varying float coc;varying float away1;
// v is the place seen from the camera.
void soften(vec4 v){away1=max(.02,-v.z);coc=min(widest,abs(away1-sharp.x)/away1*sharp.y)*size.y;}
#endif`
export const typed=/* glsl */`
uniform float veil;uniform sampler2D behind;uniform vec2 span;uniform vec2 size;
varying float coc;varying float away1;
// 0 where something stands before it.
float open1(){
  if(veil<.5)return 1.;
  float z=texture2D(behind,gl_FragCoord.xy/size).r,d=span.x*span.y/(span.y-(span.y-span.x)*z);
  return smoothstep(-.012,-.004,(d-away1)/max(1.,away1*.3));
}
// A sheet of type as sharp as its distance allows.
vec4 ink(sampler2D map,vec2 at){
  // Before any branch: at its edge WebKit does not know how fast the place changes, and
  // takes the smallest copy. That was a dashed line across the sheet.
  vec2 dx=dFdx(at),dy=dFdy(at),full=vec2(textureSize(map,0));
  if(coc<.7)return textureGrad(map,at,dx*.7071,dy*.7071);
  float rate=max(length(dx*full),length(dy*full)),lod=max(0.,log2(rate*max(1.,coc*.42)));
  vec4 sum=textureLod(map,at,lod);
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996,r=sqrt((float(i)+.7)/12.)*coc;
    sum+=textureLod(map,at+(dx*cos(a)+dy*sin(a))*r,lod);
  }
  return sum/13.;
}`
