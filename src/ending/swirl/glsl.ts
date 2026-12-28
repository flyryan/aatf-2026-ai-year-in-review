import {segments} from '../../september/flow-map.ts'
import {K,city,cues,film,reel,whirl} from './place.ts'
import {dent,eye} from '../pool/whirl.ts'

// A number as GLSL reads it; a negative one in brackets, so that it can follow a minus.
const f=(x:number)=>{const s=Number.isInteger(x)?x+'.':String(x);return x<0?'('+s+')':s}
// How fast the whirl turns, in radians a second
const pace=[.45,1.5,.977] as const
const v=(p:readonly number[])=>`vec3(${p.map(f).join()})`
// How long the red line takes through the model
export const stroke={time:.34}
// Noise: the next cell is a whole number, see september/light.ts.
export const base=`
float hash(float n){return fract(sin(n*12.9898)*43758.5453);}
float hash2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ramp(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.);}
float ease(float a,float b,float x){return smoothstep(a,b,x);}
float noise2(vec2 p){
  vec2 i=floor(p),o=floor(i+1.5),q=fract(p);q=q*q*(3.-2.*q);
  return mix(mix(hash2(i),hash2(vec2(o.x,i.y)),q.x),mix(hash2(vec2(i.x,o.y)),hash2(o),q.x),q.y);
}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise2(p);p=p*2.03+17.1;a*=.5;}return s;}
`
// The whirl's own flow, from the paper's table: radius, turn, height, start.
export const stream=()=>`
uniform sampler2D table;
uniform float lastRow;
vec4 flowAt(float row,float s){
  float x=clamp(s,0.,1.)*${segments}.;
  int i=int(x);
  vec4 a=texelFetch(table,ivec2(i,int(row)),0),b=texelFetch(table,ivec2(min(i+1,${segments}),int(row)),0);
  return mix(a,b,fract(x));
}
`+tip
// The axis leans towards the visitor, as in the film: we look down into it.
export const lean=.36
const tip=`
vec3 leaning(float x,float up,float back){return vec3(x,up*${Math.cos(lean).toFixed(5)}+back*${Math.sin(lean).toFixed(5)},up*${Math.sin(lean).toFixed(5)}-back*${Math.cos(lean).toFixed(5)});}
`
export const street=`
// Darkness comes from the horizon, street by street, and runs along each of
// them from house to house.
float goesOut(vec2 where){
  vec2 block=floor(where/vec2(16.,15.)+.5);
  float b=clamp(floor((9.5-block.y)/10.6*9.),0.,8.);
  float run=.5+block.x/24.;
  if(mod(b,2.)>.5)run=1.-run;
  return ${f(film.stroke+.75)}+.19*b+.20*clamp(run,0.,1.)+.05*hash2(block);
}
// In the evening the windows come on: single ones first, then most of them.
float comesOn(float n){return ${f(film.lamps)}+${f(film.night-film.lamps)}*pow(hash(n*.713+4.),.46);}
`
// The model stands where the lights turn later, in the same size and at the same
// slant. Its arms open to the visitor's left and to the far right.
// Eight wires on each side stand open for the lights: first right, then left.
export const ways=8
export const wires=`
uniform float gates[${2*ways}];
const vec3 whirlAt=${v(whirl.at)};
float modelTurn(float t){float a=min(t,${f(film.stroke)}),b=clamp(t-${f(film.stroke)},0.,.7);return .80+.20*(a+b-b*b/1.4-${f(film.pause)});}
vec3 wireAt(float row,float s,float t){
  vec4 p=flowAt(row,s);
  float a=p.w+p.y+modelTurn(t);
  return whirlAt+${f(whirl.size)}*leaning(p.x*cos(a),p.z*.97,p.x*sin(a));
}
// The red stroke, as it lies in the picture at its own moment: its two ends, and
// how much wider than high that picture is. How long after its start it gets to
// this place, or to the nearest place of its way.
uniform mat4 struck;
uniform vec4 cut;
uniform float shape;
float reached(vec3 p){
  vec4 c=struck*vec4(p,1.);
  vec2 q=c.xy/c.w*vec2(shape,1.),a=cut.xy*vec2(shape,1.),d=cut.zw*vec2(shape,1.)-a;
  float l=length(d);d/=l;
  return ${f(stroke.time)}*clamp(dot(q-a,d)/l,0.,1.)+.95*abs(dot(q-a,vec2(-d.y,d.x)));
}
`
// Where light number i is at any second of the film. Everything a light does is
// here, so its trail can ask for a moment ago and its direction for a moment later.
export const path=base+stream()+street+wires+`
uniform float time;
attribute vec4 home,flight,variety;
attribute vec3 paths;
attribute vec2 wake;
attribute float number;
const vec3 cityAt=${v(city)};
vec3 house(){return cityAt+${f(K)}*vec3(home.x,home.y,-home.z);}
// ---- The first version. Two in three leave their windows for the model.
// The one window at the start of the count stays out of it.
bool model1(float t){return t<(wake.y<.5?${f(film.one)}:${f(film.fallen)});}
float leaves(){return variety.w<.68&&wake.y>.5?${f(film.into)}+6.6*hash(number*1.37+2.):99.;}
float takes(){return 2.0+.8*variety.z;}
// Out of its wall, up into one of two streams, and with the stream into an arm.
vec3 into(float t,out float r,out float u){
  r=1.;u=0.;
  vec3 h=house();
  float off=t-leaves();
  if(off<=0.)return h;
  float left=step(home.x+22.*(hash(number*.91)-.5),12.);
  float row=gates[int(${f(ways)}*hash(number*2.17)*.9999)+${ways}*int(left)];
  float dur=takes(),there=leaves()+dur;
  vec3 own=(vec3(hash(number*5.1),hash(number*6.7),hash(number*7.9))-.5)*.42;
  if(off>=dur){
    // Inside: along its wire, from the open end to the middle.
    float s=(t-there)*(.060+.055*flight.z);
    vec4 p=flowAt(row,s);r=p.x;u=s;
    return wireAt(row,s,t)+own;
  }
  vec3 e=wireAt(row,0.,there),back=normalize(e-wireAt(row,.05,there));
  vec3 a=h+vec3(0.,3.5+3.*variety.z,1.5),b=e+back*(3.6+1.4*variety.y)+vec3(0.,-2.8,0.)+own*3.;
  float x=off/dur,k=mix(x,x*x,.55),n=1.-k;
  r=3.6;
  return n*n*n*h+3.*n*n*k*a+3.*n*k*k*b+k*k*k*(e+own);
}
// The stroke sets each of them free when it comes past, and it falls.
float freed(){
  float r,u;
  return ${f(film.stroke)}+reached(into(${f(film.stroke)},r,u));
}
vec3 first(float t,out float r,out float u){
  if(t<${f(film.stroke)}||t<leaves())return into(t,r,u);
  float from=freed();
  if(t<from)return into(t,r,u);
  vec3 p=into(from,r,u);
  if(from<leaves())return p;
  float s=t-from;
  vec3 out_=p-whirlAt;
  p.xz+=out_.xz*(.10+.22*variety.y)*s+(vec2(variety.x,variety.z)-.5)*1.6*s;
  // One in five sinks slowly, like a flake, and is the last light there is.
  float slow=step(.8,hash(number*3.7));
  p.y+=(.5+variety.y)*s-(2.9+2.4*variety.z)*mix(s*s,.9*s,slow);
  return p;
}
// ---- In the film: nothing but the lights
float liftOff(){return ${f(film.whirl)}+max(0.,flight.y-26.)*.27;}
// At first, after the note, and where the next station begins.
// gained() is how far one gets while a speed grows smoothly from 0 to 1, and after that.
float gained(float s,float over){float x=clamp(s/over,0.,1.);return over*(x*x*x-.5*x*x*x*x)+max(0.,s-over);}
float turning(float t){return ${pace[0]}*(t-${f(film.whirl)})${[cues.quicker,cues.calmer].map(([a,b],i)=>`+${f(+(pace[i+1]-pace[i]).toFixed(3))}*gained(t-${f(+reel(a).toFixed(3))},${f(+(b-a).toFixed(3))})`).join('')};}
// At the very end it sinks onto the water of the next station, along its own axis, and
// lies down on it. That station's numbers, in its seconds.
${dent}
float sunk(float t){return smoothstep(-1.,.8,t-${f(film.end)});}
vec3 inWhirl(float t,out float r,out float u){
  // The film takes twice the time from the first window to this shape.
  float age=max(0.,t-liftOff())*2.1;
  float phase=max(0.,age-.4);
  u=phase*paths.x+paths.y*ease(.3,1.35,age);
  u+=paths.z*ease(.25,1.52,age)*(1.-ease(1.86,5.61,age));
  u*=1.+.53*(1.-ease(.05,.95,u));
  u+=.10*flight.z;
  // Nobody leaves for good: a light that has gone through starts again.
  float s=fract(u*.94);
  float outer=step(flight.w,.453);
  float power=mix(.63+.32*flight.z,1.07+1.2*flight.z,outer);
  vec4 p=flowAt(min(floor(flight.w*(lastRow+1.)),lastRow),pow(s,power));
  float angle=p.w+p.y+turning(t)+(variety.y-.5)*(.71+1.94*variety.z)+floor(u*.94)*2.4;
  r=p.x;
  float k=sunk(t),high=${f(whirl.size)}*p.z*.97;
  if(k<=0.)return whirlAt+leaning(${f(whirl.size)}*p.x*cos(angle),high,${f(whirl.size)}*p.x*sin(angle));
  high=mix(high,dent(${f(whirl.size)}*p.x,t-${f(film.end)})+.03,k);
  float back=${f(whirl.size)}*p.x*sin(angle),a=${f(lean)}*(1.-k);
  return mix(whirlAt,vec3(${eye.map(f).join()}),k)+vec3(${f(whirl.size)}*p.x*cos(angle),high*cos(a)+back*sin(a),high*sin(a)-back*cos(a));
}
float flying(float t){
  if(model1(t))return ease(0.,.45,t-leaves());
  return ease(.02,1.45,(t-liftOff())*(.94+.16*flight.z));
}
vec3 where(float t,out float r,out float u){
  if(model1(t))return first(t,r,u);
  r=1.;u=0.;
  vec3 h=house();
  float off=t-liftOff();
  if(off<=0.)return h;
  float m=flying(t);
  vec3 w=inWhirl(t,r,u);
  float rise=ease(0.,.9,off);
  h+=${f(K)}*vec3((variety.y-.5)*14.*rise,rise*(6.+variety.z*14.),6.*rise);
  float jump=4.*m*(1.-m);
  w+=vec3((variety.w-.5)*3.,1.4+variety.z*1.9,2.*variety.y)*jump;
  return mix(h,w,m);
}
float shining(float t){
  if(model1(t)){
    float on=smoothstep(0.,.12,t-comesOn(number));
    if(t<${f(film.stroke)})return on;
    float from=freed();
    if(from<leaves())return on*(1.-step(goesOut(home.xz),t));
    float slow=step(.8,hash(number*3.7)),out_=mix(from+1.2+.7*variety.y,${f(film.one-.3)}+.9*variety.y,slow);
    return on*(1.-smoothstep(out_,out_+mix(.4,.24,slow),t));
  }
  // Counted: a tube flickers once before it stays on.
  return step(wake.x,t)*mix(1.,.35,step(wake.x+.03,t)*step(t,wake.x+.06));
}
// From the rim inwards the gold turns into the green of the sea.
float greening(float r,float t){return ease(0.,1.,(t-${f(film.green)}-1.5*(1.-clamp(r/4.6,0.,1.)))/1.7)*mix(1.,ease(0.,1.4,t-${f(film.end)}),1.-ease(.25,.60,r));}
`
export {f,v}
