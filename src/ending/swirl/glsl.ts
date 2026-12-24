import {segments} from '../../september/flow-map.ts'
import {K,city,cues,model,onward,staff,whirl} from './place.ts'

// A number as GLSL reads it; a negative one in brackets, so that it can follow a minus.
const f=(x:number)=>{const s=Number.isInteger(x)?x+'.':String(x);return x<0?'('+s+')':s}
const v=(p:readonly number[])=>`vec3(${p.map(f).join()})`
export const base=`
float hash(float n){return fract(sin(n*12.9898)*43758.5453);}
float hash2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ramp(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.);}
float ease(float a,float b,float x){return smoothstep(a,b,x);}
float noise2(vec2 p){
  vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),q.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),q.x),q.y);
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
// Darkness comes from the horizon, one street for each beat, and runs along
// that street from house to house.
float goesOut(vec2 where){
  vec2 block=floor(where/vec2(16.,15.)+.5);
  float b=clamp(floor((9.5-block.y)/10.6*9.),0.,8.);
  float run=.5+block.x/24.;
  if(mod(b,2.)>.5)run=1.-run;
  return ${f(cues.dark)}+.4*b+.26*clamp(run,0.,1.)+.05*hash2(block);
}
`
// How the lights come over from `pool`: light i of its water is light i here.
// Both stations draw the same cloud, and how much of it is mine.
export const drift=`
vec3 drifting(float t){
  // A loose cloud around the visitor, sinking and swaying.
  float a=variety.y,b=variety.z,c=flight.w;
  float deep=mix(1.,-17.,pow(c,.8));
  float wide=mix(3.4,9.5,ramp(1.,-17.,deep));
  vec3 p=vec3((a*2.-1.)*wide,mix(.2,5.8,b),deep);
  float s=t+1.6;
  p.y-=.34*s*(.6+.8*variety.w);
  p.x+=.32*sin(s*.9+a*20.)+.1*sin(s*2.1+b*31.);
  p.z+=.28*cos(s*.8+c*23.)-.3*s;
  return p;
}
`
export const cloud=`float cloud(float t){return ease(-1.6,-.4,t-1.9*variety.x*variety.x);}
`
// Where light number i is at any second. Everything a light does is here, so
// its trail can ask for a moment ago and its direction for a moment later.
export const path=base+stream()+street+`
uniform float time,aspect;
attribute vec4 home,flight,variety;
attribute vec3 paths;
attribute vec2 wake;
attribute float number;
const vec3 cityAt=${v(city)};
const vec3 whirlAt=${v(whirl.at)};
vec3 house(){return cityAt+${f(K)}*vec3(home.x,home.y,-home.z);}
float liftOff(){return ${f(cues.lift)}+max(0.,flight.y-26.)*.27;}
vec3 staffSlot(){
  float line=mod(number,5.),k=floor(number/5.);
  float x=(k+.5)/2000.;
  return vec3(mix(${f(staff.left)},${f(staff.right)},x),${f(staff.low)}+${f(staff.gap)}*line,${f(staff.z+onward)});
}
`+drift+`float turning(float t){float s=t-${f(cues.lift)};return .52*s+.03*s*s;}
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
  return whirlAt+${f(whirl.size)}*leaning(p.x*cos(angle),p.z*.97,p.x*sin(angle));
}
// 0 in the cloud, 1 at the window
float settled(float t){float from=-.7+1.6*variety.w;return ease(from,min(from+1.9,${f(cues.settle)}),t);}
float flying(float t){return ease(.02,1.45,(t-liftOff())*(.94+.16*flight.z));}
float flat_(float t){float d=.62*hash(number*.37);return ease(${f(cues.flat-.35)}+d,${f(cues.end-.75)}+d,t);}
vec3 where(float t,out float r,out float u){
  r=1.;u=0.;
  vec3 h=house();
  if(t<${f(cues.settle)}){
    float s=settled(t);
    vec3 c=drifting(t);
    // Fall, and land softly.
    return vec3(mix(c.xz,h.xz,s*s*(3.-2.*s)),mix(c.y,h.y,s*s)).xzy;
  }
  float off=t-liftOff();
  if(off<=0.)return h;
  float m=flying(t);
  vec3 w=inWhirl(t,r,u);
  float rise=ease(0.,.9,off);
  h+=${f(K)}*vec3((variety.y-.5)*14.*rise,rise*(6.+variety.z*14.),6.*rise);
  float jump=4.*m*(1.-m);
  w+=vec3((variety.w-.5)*3.,1.4+variety.z*1.9,2.*variety.y)*jump;
  vec3 p=mix(h,w,m);
  float s=flat_(t);
  if(s>0.){
    vec3 q=staffSlot();
    // On the bar the lines are as calm as \`music\` takes them over.
    float wave=1.-ease(${f(cues.flat+.6)},${f(cues.end)},t);
    q.y+=mix(${f(staff.calm)},1.,wave)*(.9*sin(q.x*.33+t*1.9)+.35*sin(q.x*.81-t*2.7));
    q.z+=wave*1.4*sin(q.x*.27+t*1.3+1.);
    p=mix(p,q,s)+vec3(0.,1.,0.)*(1.-s)*s*2.*(variety.z-.3);
  }
  return p;
}
`+cloud+`float shining(float t){
  // Goes on when it lands, off with its street, on again when it is counted.
  float off=goesOut(home.xz);
  float first=cloud(t)*(1.-step(off,t));
  // A tube flickers once before it stays on.
  float on=step(wake.x,t)*mix(1.,.35,step(wake.x+.03,t)*step(t,wake.x+.06));
  return t<${f(cues.black+.4)}?first:on;
}
`
export {f,v,model}
