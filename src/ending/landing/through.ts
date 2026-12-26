import {type Spot,type Camera,axes,desk,first} from './space.ts'

// The painting is what the camera sees from its first place. From any other place a
// pixel sends out a ray, meets desk, wall, window or monitor in metres, and takes the
// colour that this point has in the painting. So the painted room has depth, and the
// camera can leave its place without a cut.
const f=(v:number)=>{const s=String(+v.toFixed(6));return /[.e]/.test(s)?s:s+'.'}
const v3=(...v:number[])=>'vec3('+v.map(f).join()+')'
const S=Math.sin(first.heading),K=Math.cos(first.heading)
// The monitor as a box, turned about its middle.
export const monitor={x:.827,y:-.174,w:.443,d:.31,h:.3945,turned:-1.47*Math.PI/180} as const
// The keyboard, a wedge; and the middle of the tube's glass.
export const keys={x:.7873,y:-.6019,w:.44,d:.2,front:.018,back:.031,turned:1.78*Math.PI/180} as const
export const tube=[.822,-.33,.215] as const
const unlit=(x:number,y:number)=>{const a=x-tube[0],b=y-tube[1],r=a*a+b*b+tube[2]**2;return -b*tube[2]/(r*(r+.03))}
export const through=/* glsl */`
uniform vec3 stands,across,down,ahead,lens;uniform float flies;
const vec3 A0=${v3(...first.at)},R0=${v3(K,-S,0)},F0=${v3(S,K,0)};
vec2 painted(vec3 q){vec3 d=q-A0;float z=max(dot(d,F0),.02);return vec2(${f(first.x)}+${f(first.f)}*dot(d,R0)/z,${f(first.y)}-${f(first.f)}*d.z/z);}
vec3 ray(vec2 px){return ahead+across*((px.x-lens.y)/lens.x)+down*((px.y-lens.z)/lens.x);}
vec2 still(vec2 px){return vec2(${f(first.x)},${f(first.y)})+(px-lens.yz)*(${f(first.f)}/lens.x);}
float block(vec3 o,vec3 d,vec3 a,vec3 b){
  vec3 k=1./d,p=(a-o)*k,q=(b-o)*k,n=min(p,q),e=max(p,q);float s=max(n.x,max(n.y,n.z)),t=min(e.x,min(e.y,e.z));
  return t>max(s,0.)?max(s,0.):1e4;
}
const vec2 turned=vec2(${f(Math.cos(monitor.turned))},${f(Math.sin(monitor.turned))});
vec2 aside(vec2 p){return vec2(turned.x*p.x+turned.y*p.y,turned.x*p.y-turned.y*p.x);}
float set(vec3 o,vec3 d){return block(vec3(aside(o.xy-vec2(${f(monitor.x)},${f(monitor.y)})),o.z),vec3(aside(d.xy),d.z),${v3(-monitor.w/2,-monitor.d/2,0)},${v3(monitor.w/2,monitor.d/2,monitor.h)});}
// Where in the painting the point is that this pixel of the frame shows. onTop: it is
// the desk itself, and nothing stands before it. below: it looks past the desk's front edge.
float onTop=0.,below=0.;
vec2 seen(vec2 px){
  if(flies<.5)return still(px);
  vec3 o=stands,d=ray(px);d+=vec3(1e-6)*(step(abs(d),vec3(1e-6)));
  float t=60.;
  if(d.y>0.)t=min(t,-o.y/d.y);
  if(d.x>0.)t=min(t,(${f(desk.side)}-o.x)/d.x);
  if(d.z<0.)t=min(t,(-.51-o.z)/d.z);
  float top=-o.z/d.z,a=block(o,d,vec3(-4.,${f(desk.front)},-.036),vec3(${f(desk.side)},0.,0.)),b=set(o,d);
  onTop=step(d.z,0.)*step(abs(a-top),1e-4)*step(a,b);below=step(d.z,0.)*step(o.y+d.y*top,${f(desk.front)});t=min(t,min(a,b));
  return painted(o+d*t);
}
// The same for him: he stands upright and is painted flat.
vec2 upright(vec2 px,float deep){
  if(flies<.5)return still(px);
  vec3 d=ray(px);float k=dot(d,F0);
  return k<.05?vec2(-1e5):painted(stands+d*((deep-dot(stands-A0,F0))/k));
}
// Two neighbours may lie on two things far apart. The painting stays as fine as it is.
vec4 look(sampler2D from,vec2 st,vec2 size){
  if(flies<.5)return texture(from,st);
  vec2 most=vec2(3.*${f(first.f)}/lens.x)/size;
  return textureGrad(from,st,clamp(dFdx(st),-most,most),clamp(dFdy(st),-most,most));
}
`
export function throughs(c:Camera,flies:boolean){
  const [r,n,a]=axes(c)
  return {stands:c.at,across:r,down:n,ahead:a,lens:[c.f,c.x,c.y],flies:flies?1:0}
}
// The burst's light, as metres on the desk. It comes through the window in the side
// wall, 14 degrees off the back wall and 12 high, always from the same place: so the
// shadow of the bars can't move. Nothing in here knows about time.
const across=14*Math.PI/180,high=12*Math.PI/180
export const toLight=[Math.cos(across)*Math.cos(high),Math.sin(across)*Math.cos(high),Math.sin(high)] as const
export const falls=/* glsl */`
// How much of the light a box on the desk keeps from d. Its edge is soft by the light's
// own width, one and a half degrees. high: at its front and at its back.
float behind(vec2 d,vec2 at,vec2 turn,vec2 wide,vec2 high,float open){
  const vec2 l=vec2(${f(toLight[0])},${f(toLight[1])});
  d-=at;vec2 p=vec2(turn.x*d.x+turn.y*d.y,turn.x*d.y-turn.y*d.x),r=vec2(turn.x*l.x+turn.y*l.y,turn.x*l.y-turn.y*l.x);
  vec2 a=(-wide-p)/r,b=(wide-p)/r,n=min(a,b),m=max(a,b);
  float enter=max(n.x,n.y),leave=min(m.x,m.y),go=max(enter,0.),s=.003+.0135*go,far=length(r);
  float side=abs(r.x*p.y-r.y*p.x)/far,half1=(wide.x*abs(r.y)+wide.y*abs(r.x))/far,top=mix(high.x,high.y,clamp((p.y+r.y*go)/wide.y*.5+.5,0.,1.));
  // On its top the light lies as it does beside it. Under a box that stands on feet it runs in
  // and dies away over six centimetres: the desk shows there beside the foot, without an edge.
  float there=open>.5?smoothstep(0.,.004,enter):smoothstep(0.,.06,leave);
  return there*(1.-smoothstep(half1-s,half1+s,side))*(1.-smoothstep(top-s,top+s,${f(toLight[2])}*go));
}
float glassy(vec2 d){
  float go=max(0.,${f(desk.side)}-d.x)/${f(toLight[0])},y=d.y+${f(toLight[1])}*go,z=${f(toLight[2])}*go,s=.0045+.0135*go;
  // The wall is nine centimetres thick, and the light comes from the side of the corner.
  float in1=smoothstep(-1.21-s,-1.21+s,y)*(1.-smoothstep(-.158-s,-.158+s,y))*smoothstep(.08-s,.08+s,z)*(1.-smoothstep(1.43-s,1.43+s,z));
  vec2 post=vec2(y+.4562,y+.8362),dark=smoothstep(vec2(.011+s),vec2(.011-s*.8),abs(post));
  vec3 bar=vec3(z-.3584,z-.7284,z-1.0984),shut=smoothstep(vec3(.009+s),vec3(.009-s*.8),abs(bar));
  in1*=(1.-dark.x)*(1.-dark.y)*(1.-shut.x)*(1.-shut.y)*(1.-shut.z);
  return in1*(1.-behind(d,vec2(${f(monitor.x)},${f(monitor.y)}),turned,vec2(${f(monitor.w/2)},${f(monitor.d/2)}),vec2(${f(monitor.h)}),0.))
    *(1.-behind(d,vec2(${f(keys.x)},${f(keys.y)}),vec2(${f(Math.cos(keys.turned))},${f(Math.sin(keys.turned))}),vec2(${f(keys.w/2)},${f(keys.d/2)}),vec2(${f(keys.front)},${f(keys.back)}),1.));
}
// The tube over the desk: what faces it and lies near it gets the most.
float tubelit(vec2 d){
  vec3 v=vec3(d,0.)-vec3(${f(tube[0])},${f(tube[1])},${f(tube[2])});float r=dot(v,v);
  return ${f(1/unlit(.39,-.585))}*max(0.,-v.y)*${f(tube[2])}/(r*(r+.03));
}
// From the painting back to the desk.
vec2 onDesk(vec2 p){float s=${f(first.f*first.at[2])}/max(p.y-${f(first.y)},1.),u=(p.x-${f(first.x)})/${f(first.f)};return A0.xy+s*(F0.xy+u*R0.xy);}
`
// The bulb of the desk lamp, in metres.
export const bulb=[.5507,-.3904,.4714] as const
// His arms and his head as bodies that light has to pass: so many at the most.
export const most=20
type Body={a:Spot,b:Spot,ra:number,rb:number}
export function packed(bodies:readonly Body[],where=(p:Spot)=>p){
  const begins=new Array<number>(most*4).fill(0),ends=new Array<number>(most*4).fill(0),some=bodies.slice(0,most)
  some.forEach(({a,b,ra,rb},i)=>{begins.splice(i*4,4,...where(a),ra);ends.splice(i*4,4,...where(b),rb)})
  return {begins,ends,many:some.length}
}
// A burst outside while the lamp is on. It comes from the right, through the window, and lies
// evenly on the desk; one sees most of it where the lamp gives least. As much of it as the
// measured room has beside its lamp, or a little less.
export const beside=.38,middle=(.385-bulb[0])**2+(.555+bulb[1])**2+bulb[2]**2
export const breath=/* glsl */`
uniform vec4 begins[${most}],ends[${most}];uniform float many;
// What his arms and his head leave of it. o: a point of the desk or of what lies on it.
float past(vec3 o){
  const vec3 l=${v3(...toLight)};float dark=0.;
  for(int i=0;i<${most};i++){
    if(float(i)>=many)break;
    vec3 a=begins[i].xyz,v=ends[i].xyz-a,w=o-a;
    float vv=max(dot(v,v),1e-8),lv=dot(l,v),lw=dot(l,w),vw=dot(v,w),e=clamp((vw-lv*lw)/max(vv-lv*lv,1e-9),0.,1.),s=max(0.,e*lv-lw);
    e=clamp((s*lv+vw)/vv,0.,1.);
    float r=mix(begins[i].w,ends[i].w,e),soft=.003+.0135*s;
    dark=max(dark,1.-smoothstep(r-soft,r+soft,length(w+l*s-v*e)));
  }
  return 1.-dark;
}
float lampless(vec2 d){vec3 v=vec3(d,0.)-${v3(...bulb)};return min(2.4,pow(dot(v,v)*${f(1/middle)},1.5));}
// What it makes of a colour that the lamp lights. light: how bright that is already. White
// paper can't get brighter and only takes the tint, dark wood gets both.
vec3 takes(vec3 burst,float there,float light){vec3 g=burst*there*${f(beside)};return (1.+g)/(1.+max(g.r,max(g.g,g.b))*light);}
`
