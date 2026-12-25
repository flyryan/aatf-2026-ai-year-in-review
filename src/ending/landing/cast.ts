import type {Glass,Texture} from '../../glass/glass.ts'
import {ease} from '../../overture/paint.ts'
import {lamp} from './times.ts'
import {head,long,shared} from './long.ts'
import {bulb,falls,keys,most,packed,through} from './through.ts'
import {type Camera,type Spot,axes,desk,first,see} from './space.ts'
import type {Limb} from './limbs.ts'
import {blankOn} from './supply.ts'

// What his arms, his head and the pencil keep from the lamp, on desk, pad, keyboard and on
// the lamp's own foot. One bulb throws all of it: from every point one sees, a line goes to
// the bulb, and a body that is in its way takes the light. So a shadow lies apart from a paw
// that is up, comes nearer as it comes down, and is at the finger when it touches.
export {bulb}
// How bright a place stays when it gets only a part of the lamp: rest is what it has without
// the lamp, lamp1 what the lamp adds. The shader and the test take the same line.
export const stays='(rest+lamp1*gets)/max(rest+lamp1,.004)'
const wide=.045 // how large the light is with the shade round it, in metres
const f=(v:number)=>{const s=String(+v.toFixed(6));return /[.e]/.test(s)?s:s+'.'}
const cast=head+through+falls+/* glsl */`
uniform sampler2D lit,night;
uniform vec4 begins[${most}],ends[${most}];uniform float many,strong;
vec2 levelled(vec2 p,float z){float s=${f(first.f)}*(${f(first.at[2])}-z)/max(p.y-${f(first.y)},1.),u=(p.x-${f(first.x)})/${f(first.f)};return A0.xy+s*(F0.xy+u*R0.xy);}
vec2 onKeys(vec2 p,float z){
  vec2 k=levelled(p,z)-vec2(${f(keys.x)},${f(keys.y)});
  return vec2(${f(Math.cos(keys.turned))}*k.x+${f(Math.sin(keys.turned))}*k.y,${f(Math.cos(keys.turned))}*k.y-${f(Math.sin(keys.turned))}*k.x);
}
void main(){
  vec2 p=seen(px());
  color=vec4(1.);
  if(p.y<46.)return;
  // The desk's top, and what stands on it: the lamp's foot, and the keys.
  float z=0.;vec2 foot=(p-vec2(118.,437.))/vec2(84.,37.),m=onKeys(p,.028);
  // The keys rise to the back, and their caps stand up from the case.
  float rise=mix(${f(keys.front+.004)},${f(keys.back+.007)},clamp(m.y/${f(keys.d)}+.5,0.,1.));m=onKeys(p,rise);
  z=.022*smoothstep(1.05,.97,length(foot));
  vec2 edge=smoothstep(vec2(${f(keys.w/2+.010)},${f(keys.d/2+.014)}),vec2(${f(keys.w/2+.004)},${f(keys.d/2+.006)}),abs(m));z=max(z,rise*edge.x*edge.y);
  vec3 o=vec3(levelled(p,z),z);
  // The monitor stands before some of the desk; and past its edges there is none.
  vec3 d=F0+R0*((p.x-${f(first.x)})/${f(first.f)})-vec3(0.,0.,(p.y-${f(first.y)})/${f(first.f)});
  if(set(A0,d+vec3(1e-6))<${f(first.at[2])}/max(-d.z,1e-4)-.004)return;
  float on=smoothstep(${f(desk.front-.002)},${f(desk.front+.002)},o.y)*step(o.y,-.002)*step(o.x,${f(desk.side)});
  if(on<=0.)return;
  vec3 l=vec3(${bulb.map(f).join()})-o;float ll=dot(l,l),dark=0.,near=0.;
  for(int i=0;i<${most};i++){
    if(float(i)>=many)break;
    vec3 a=begins[i].xyz,v=ends[i].xyz-a,w=o-a;
    float vv=max(dot(v,v),1e-8),lv=dot(l,v),lw=dot(l,w),vw=dot(v,w),s=clamp((lv*vw-vv*lw)/max(ll*vv-lv*lv,1e-9),0.,1.),e=clamp((s*lv+vw)/vv,0.,1.);
    s=clamp((e*lv-lw)/ll,0.,1.);
    float r=mix(begins[i].w,ends[i].w,e),far=length(w+l*s-v*e),soft=${f(wide)}*s+.0012;
    dark=max(dark,(1.-smoothstep(r-soft,r+soft,far))*min(1.,1.3*r/soft));
    // Right beside what touches it is darkest.
    e=clamp(vw/vv,0.,1.);r=mix(begins[i].w,ends[i].w,e);near=max(near,exp(-max(0.,length(w-v*e)-r)/.005));
  }
  // A little of its light comes back from all that stands around.
  float gets=1.-.94*(1.-(1.-dark)*(1.-.55*near))*strong*on;
  // One sees the dark room and, on top of it, what the lamp gives. A shadow takes only of
  // that: nothing gets darker than it is once the lamp is off.
  const vec4 world=vec4(${f(long.x)},${f(long.y)},${f(long.w)},${f(long.h)});vec2 st=(p-world.xy)/world.zw;
  vec3 rest=min(vec3(1.),look(night,st,world.zw).rgb*seeing/max(look(lit,st,world.zw).rgb,.004)),lamp1=(1.-rest)*lampOn;
  color=vec4(${stays},1.);
}`
// He is drawn upright, as deep in the room as his stool. While the camera flies a paw is seen
// where that drawing is, and there, as high above the desk as it was, it throws its shadow.
export function follows(camera:Camera,deep:number,moved:(at:readonly [number,number])=>readonly [number,number]){
  const [r,n,f]=axes(camera),[R,,F]=axes({...first,pitch:0})
  return (p:Spot):Spot=>{
    const [x,y]=moved(see({...first,pitch:0},p) as unknown as readonly [number,number]),u=(x-first.x)/first.f,v=(y-first.y)/first.f
    const [X,Y]=see(camera,[0,1,2].map(i=>first.at[i]+deep*(F[i]+u*R[i]-(i===2?v:0))) as unknown as Spot),a=(X-camera.x)/camera.f,b=(Y-camera.y)/camera.f
    const d=[0,1,2].map(i=>f[i]+a*r[i]+b*n[i]),s=(p[2]-camera.at[2])/Math.min(-1e-3,d[2])
    return [camera.at[0]+d[0]*s,camera.at[1]+d[1]*s,p[2]]
  }
}
export class Cast{
  readonly programs=['cast'] as const
  constructor(private glass:Glass){}
  compile(){this.glass.compile('cast',cast)}
  // `swing`: how far the view has tipped. Above the page the paws have their own.
  draw(w:number,h:number,t:number,camera:Camera,flies:boolean,swing:number,bodies:readonly Limb[],{lit=blankOn(this.glass),night=lit}:Partial<Record<'lit'|'night',Texture>>,where=(p:Spot)=>p){
    const strong=1-ease(.02,.13,swing),{glass}=this,{gl}=glass
    if(strong<=0||lamp(t)<.004||!bodies.length)return
    glass.use('cast',{...shared(w,h,t,camera,flies,1),...packed(bodies,where),strong,lit,night})
    // Colour times colour. What was clear stays clear.
    const usual=glass.blend.bind(glass)
    glass.blend=()=>{gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.DST_COLOR,gl.ZERO,gl.ZERO,gl.ONE)}
    glass.fill();glass.blend=usual
  }
}
