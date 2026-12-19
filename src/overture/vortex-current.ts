import {optics} from './vortex-ink.ts'
import {projection} from '../september/filaments.ts'

const current=optics+projection+`
vec3 orbit(float u,vec4 seed,out float radius,out float nearness) {
  int rowIndex=min(int(floor(seed.x*dimensions.w)),int(dimensions.w)-1);
  vec4 p=along(u,rowIndex,(seed.z-.5)*(.35+.62*seed.y));
  radius=p.w;
  nearness=clamp(.5-p.z*1.22,0.,1.);
  return sceneSpace(p);
}
vec3 spectrum(float r,float v){
  float j=r+.032*(v-.5);
  vec3 brass=vec3(1.,.459,.139);
  vec3 lamp=vec3(1.,.728,.344);
  vec3 fire=vec3(1.,.898,.651);
  return mix(mix(fire,lamp,smoothstep(.035,.145,j)),brass,smoothstep(.146,.385,j));
}
`
export const paneVertex=current+`
attribute vec4 home, flight, variety;
attribute vec3 paths;
varying vec2 box;
varying vec4 emission;
varying vec4 tint;
varying vec3 flows;
void main(){
  float first=1.-step(19.,flight.x);
  float age=time-flight.y;
  float lit=smoothstep(-.1,.16,time-flight.x);
  if(home.w*(home.x-eye.x)>0.)lit*=smoothstep(0.,.46,age);
  if(lit<.001){gl_Position=vec4(-3.,0.,0.,1.);return;}
  vec2 uvBox=position.xy;
  float q=home.w;
  vec3 base=cameraSpace(home.xyz+vec3(.36667*(1.-abs(q))*uvBox.x,.2375*uvBox.y,.36667*q*uvBox.x));
  float big=step(.962,variety.x);
  float bank=1.,spark=0.,heat=0.,u=0.,swirl=0.;
  vec3 p=base;
  flows=vec3(1.);
  if(age>0.){
    float v=.94+.16*flight.z;
    float transfer=smoothstep(.05,1.69,age*v);
    float rise=smoothstep(.0,.87,age);
    float phase=max(0.,age-.52);
    u=phase*paths.x+paths.y*smoothstep(.38,1.45,age);
    u+=paths.z*smoothstep(.25,1.52,age)*(1.-smoothstep(1.86,5.61,age));
    u*=1.+.53*(1.-smoothstep(.05,.95,u));
    if(u>=1.){gl_Position=vec4(-3.,0.,0.,1.);return;}
    vec4 seed=vec4(flight.w,variety.y,variety.z,flight.z);
    float r,nearSide,vr,nd;
    vec3 b=orbit(u,seed,r,nearSide);
    vec3 a=orbit(min(.994,u)+.005,seed,vr,nd);
    vec3 prev=orbit(min(.994,u),seed,vr,nd);
    vec2 dir=normalize(a.xy/a.z-prev.xy/prev.z);
    // Leave a dark aperture in the tower and coast above the cornice first.
    float jump=4.*transfer*(1.-transfer);
    base+=vec3((variety.y-.5)*16.*rise, rise*(6.+variety.z*14.),-6.*rise);
    b.z-=.18*transfer;
    b+=vec3((variety.w-.5)*10.,3.+variety.z*4.,-7.*variety.y)*jump;
    float angle=.967*sin(flight.w*6.28+age*2.58+variety.z*2.25);
    bank=.36+.64*abs(cos(angle));
    float track=smoothstep(.18,1.68,phase);
    float boost=first*1.15+pow(variety.x,15.);
    float dim=mix(.65,1.,smoothstep(.063,.25,r));
    float boxSize=(.00101+.00198*variety.x+boost*.015);
    float extent=(1.-.11*track)*boxSize*(.366+nearSide*.693)*mix(1.,dim,track);
    float thick=extent*bank*(.404+.176*variety.y);
    vec2 delta=dir*uvBox.x*extent+vec2(-dir.y,dir.x)*uvBox.y*thick;
    b.xy+=delta*(64./lens)*curl.z;
    p=mix(base,b,transfer);
    spark=jump*.27+smoothstep(.77,1.,1.-abs(angle))*.68*big;
    swirl=track;
    heat=transfer;
    flows=mix(vec3(1.,.61,.198),spectrum(r,seed.y),track);
    flows*=mix(1.,.305+.686*nearSide,track)*(1.-smoothstep(.91,1.,u));
  }
  gl_Position=clip(p);
  box=uvBox;
  float energy=mix(.174+.752*variety.w,1.,first);
  float ripple=1.-smoothstep(.0,.28,abs(age+.27));
  energy+=.51*ripple;
  energy*=1.-.24*abs(q);
  energy=mix(energy,(.25+.55*variety.z+.13*big)*mix(1.,.93,swirl),heat);
  emission=vec4(lit*energy,heat,bank,spark);
  tint=vec4(swirl,.5+.5*cos(age*4.+flight.z*19.),(1.-first)*step(.952,variety.w),first);
}`
export const paneFragment=optics+`
varying vec2 box;
varying vec4 emission;
varying vec4 tint;
varying vec3 flows;
void main(){
  vec2 p=box,ap=abs(p);
  float w=emission.y;
  float aa=clamp(length(fwidth(p))*.48,.005,1.6);
  float d=max(ap.x,ap.y)-1.;
  float s=1.-smoothstep(-aa,aa,d);
  float hot=exp(-.45*dot(p,p));
  float edge=1.-smoothstep(.018,.055+aa,abs(d+.052));
  float halo=.298*hot+.15*exp(-abs(d)*2.7);
  vec3 col=mix(vec3(.81,.328,.073),vec3(.963,.63,.227),.23+.61*tint.y);
  col=mix(col,vec3(.787,.593,.252)+.185*hot*vec3(1.,.87,.74),tint.w);
  col=mix(col,vec3(.42,.76,.818),tint.z);
  vec3 center=col;
  if(aa<.55) {
    float focus=smoothstep(21.44,22.41,time)*(1.-smoothstep(.14,.55,aa));
    float rail=1.-smoothstep(.028,.03+aa,abs(p.y-.617));
    float sash=1.-smoothstep(.016,.022+aa,abs(p.x-.36));
    float blinds=step(.48,fract(p.y*8.+.82))*smoothstep(.56,.87,p.y);
    float reflected=step(.65,fract(p.x+.36*p.y+time*.24))*.071;
    center*=1.+focus*(reflected-.32*rail-.4*sash-.2*blinds-.095*p.y-.119*ap.x);
    center+=vec3(.154,.137,.068)*(1.-smoothstep(.0,.085,abs(p.y+.845)))*focus;
  }
  vec3 b=s*center+halo*vec3(.435,.145,.022)*(1.-.58*s);
  float sill=1.-smoothstep(.033,.053+aa,abs(d+.205));
  float echo=1.-smoothstep(.032,.055+aa,abs(p.x-.39));
  float pane=s*(.89+.13*emission.z+.22*p.y-.56*sill-.22*echo);
  vec3 runner=flows*(mix(s,pane,1.-smoothstep(.115,.63,aa))+.32*edge+.219*hot);
  vec3 light=mix(b,runner,w);
  light+=hot*emission.w*vec3(.52,.301,.107);
  gl_FragColor=vec4(light*emission.x,1.);
}`
