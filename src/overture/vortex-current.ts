import {optics} from './vortex-ink.ts'

// An illustration of radial contraction and axial stretching. Streamlines
// wind about one vertical axis. Along any given path r² |z| is constant.
// This is a cinematic analogy, not numerical integration of the proof.
const current=optics+`
const float tau=6.28318530718;
vec3 orbit(float u,vec4 seed,out float radius,out float nearness) {
  float rise=smoothstep(26.08,30.71,time);
  float pinch=smoothstep(31.35,35.93,time);
  float age=max(0.,time-26.);
  float k=1.21+.999*seed.y+.25*pinch;
  float initial=(.339+.19*seed.z)*(1.-.117*pinch);
  float phi=tau*seed.x;
  float family=sin(phi*3.0);
  float a=phi+.181*family + .339*age+.039*age*age;
  a+=u*(2.66+1.54*seed.y)+u*u*(8.72+2.67*seed.z+.34*age);
  // Axial expansion is symmetric above and below the plane of inflow.
  float polarity=sign(seed.w-.5);
  float endZ=(.308+.185*abs(seed.w*2.-1.))*(.238+.654*rise+.125*pinch);
  float axial=polarity*endZ*exp(2.*k*(min(1.,u)-1.));
  radius=initial*exp(-k*u);
  float y=axial+(.029*(seed.z-.5)+.017*sin(2.*a+phi))*(1.-smoothstep(.0,.63,u));
  vec3 p=vec3(radius*sin(a),y,-radius*cos(a));
  float elevation=.624-.318*rise+.155*pinch;
  float cr=cos(elevation),sn=sin(elevation);
  vec3 q=vec3(p.x,p.y*cr+p.z*sn,p.z*cr-p.y*sn);
  nearness=clamp(.5-q.z*1.16,0.,1.);
  // Perspective and a common depth buffer allow the near side to occlude
  // the far side as the streamers pass in front of and behind the core.
  float d=64.+q.z*31.;
  vec2 shift=vec2(curl.x,1.-curl.y)-.5;
  vec2 uv=shift+q.xy*curl.zw*64./d;
  return vec3(uv.x*d/lens,uv.y*d/aspect/lens,d);
}
`
export const spectrum=`vec3 spectrum(float r,float v){
  float j=r+.032*(v-.5);
  vec3 brass=vec3(1.,.459,.139);
  vec3 lamp=vec3(1.,.728,.344);
  vec3 fire=vec3(1.,.898,.651);
  return mix(mix(fire,lamp,smoothstep(.035,.145,j)),brass,smoothstep(.146,.385,j));
}
`
export const paneFlight=`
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
    if(u>1.06){gl_Position=vec4(-3.,0.,0.,1.);return;}
    vec4 seed=vec4(flight.w,variety.y,variety.z,flight.z);
    float r,nearSide,vr,nd;
    vec3 b=orbit(u,seed,r,nearSide);
    vec3 a=orbit(u+.006,seed,vr,nd);
    vec2 dir=normalize(a.xy/a.z-b.xy/b.z);
    // Leave a dark aperture in the tower and coast above the cornice first.
    float jump=4.*transfer*(1.-transfer);
    base+=vec3((variety.y-.5)*16.*rise, rise*(6.+variety.z*14.),-6.*rise);
    b+=vec3((variety.w-.5)*10.,3.+variety.z*4.,-7.*variety.y)*jump;
    float angle=.967*sin(flight.w*6.28+age*2.58+variety.z*2.25);
    bank=.36+.64*abs(cos(angle));
    float track=smoothstep(.18,1.68,phase);
    float boost=first*1.15+pow(variety.x,15.);
    float dim=mix(.65,1.,smoothstep(.063,.25,r));
    float boxSize=(.00101+.00198*variety.x+boost*.015);
    float extent=boxSize*(.366+nearSide*.693)*mix(1.,dim,track);
    float thick=extent*bank*(.404+.176*variety.y);
    vec2 delta=dir*uvBox.x*extent+vec2(-dir.y,dir.x)*uvBox.y*thick;
    b.xy+=delta*(64./lens)*curl.z;
    p=mix(base,b,transfer);
    spark=jump*.27+smoothstep(.77,1.,1.-abs(angle))*.68*big;
    swirl=track;
    heat=transfer;
    flows=mix(vec3(1.,.61,.198),spectrum(r,seed.y),track);
    flows*=mix(1.,.305+.686*nearSide,track)*(1.-smoothstep(.955,1.058,u));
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
export const paneVertex=current+spectrum+paneFlight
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

// Thin, tapered shutter trails give the direction of the lit panes.
export const threadVertex=current+spectrum+`
attribute vec4 seed;
attribute vec4 brush;
varying vec4 shade;
varying vec3 dye;
varying vec3 surface;
void main(){
  float s=position.x;
  float u=mix(brush.z,brush.w,s);
  float r,nearSide,vr,vn;
  vec3 b=orbit(u,seed,r,nearSide);
  vec3 a=orbit(u+.002,seed,vr,vn);
  vec2 dir=normalize(a.xy/a.z-b.xy/b.z);
  vec2 normal=vec2(-dir.y,dir.x);
  float start=26.89+seed.y*.67+seed.w*.61;
  float ahead=time-start-2.32*u;
  float show=smoothstep(0.,.85,ahead);
  float thick=brush.x*(.87+.13*cos(time*.52+u*10.+seed.z*9.));
  thick*=pow(max(.0,sin(s*3.14159265)),.54);
  thick*=show*(1.+.27*smoothstep(31.21,34.65,time));
  float size=width*curl.z*thick*.42*64./b.z;
  b.xy+=normal*max(.61,size)*b.z/(lens*width)*position.y;
  gl_Position=clip(b);
  shade=vec4(position.y,min(1.,size/.72),nearSide,brush.y*show);
  surface=vec3(dir,u);
  dye=spectrum(r,seed.z);
}`
export const threadFragment=optics+`
varying vec4 shade;
varying vec3 dye;
varying vec3 surface;
void main(){
  float v=shade.x;
  float across=abs(v);
  float aa=min(.96,fwidth(v)*.64);
  float optical=shade.y*(1.-smoothstep(1.-aa,1.02,across));
  float strength=optical*shade.w;
  if(strength<.03)discard;
  float pulse=.5+.5*cos(surface.z*32.-4.52*time+shade.z*3.);
  float dash=.36+.315*pulse*pulse+.17*grain(gl_FragCoord.xy);
  float fog=.119*strength*exp(-2.*v*v);
  float line=.51*strength*dash*(.41+.58*shade.z)*exp(-8.*v*v);
  gl_FragColor=vec4(dye*(line+fog),1.);
}`
