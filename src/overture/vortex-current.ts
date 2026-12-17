import {optics} from './vortex-ink.ts'

// Time is the distance coordinate on the stream. The spiral tightens as
// angular velocity increases. Express the helix in camera space so its
// envelope still fits the painted city at different aspect ratios.
const current=optics+`
uniform vec4 curl;
vec3 bend(float phase, vec3 seed){
  float k=max(0.,phase-2.);
  float theta=-.273+1.218*k+.214*k*k;
  float radius=249.*exp(-.232*(theta+.021));
  float a=cos(theta), b=sin(theta);
  vec2 spine=vec2(b*radius,a*radius*.929);
  vec2 normal=vec2(b,a);
  float d=1.41-.605*cos(theta-1.84)*exp(-.122*k);
  float thickness=80.*(radius/249.);
  if(phase<2.){
    float p=clamp(phase*.5,0.,1.), q=1.-p;
    vec2 a0=vec2(-342.,116.), a1=vec2(-527.,158.), a2=vec2(-339.,241.);
    vec2 tangent=q*q*(a1-a0)+2.*q*p*(a2-a1)+p*p*(spine-a2);
    spine=q*q*q*a0+3.*p*q*q*a1+3.*p*p*q*a2+p*p*p*spine;
    normal=normalize(vec2(-tangent.y,tangent.x));
    d=mix(3.34,d,p);
    thickness=mix(11.,thickness,p*p)+28.*(1.-smoothstep(0.,.71,p));
  }
  // Fibers rotate around the centerline. In perspective the nearer panels
  // open out and then turn edge-on as they wrap back into the current.
  float phi=seed.x*6.2831853+phase*1.34+.31*theta+time*.127;
  float shell=sqrt(seed.y);
  float s=cos(phi)*shell;
  d+=.375*shell*sin(phi)*min(1.,thickness/52.);
  float slide=(time-33.)*.021;
  spine+=normal*(s+.072*sin(2.*theta+4.*seed.x)) * thickness;
  spine.x+=slide*(102./d-86.);
  vec2 f=vec2(curl.x,1.-curl.y)-.5+vec2(spine.x,-spine.y)*curl.zw*.001;
  return vec3(f.x*d/lens,f.y*d/aspect/lens,d)*188.;
}
`
export const paneVertex=current+`
attribute vec4 home, flight, variety;
varying vec2 box;
varying vec4 emission;
varying vec4 tint;
void main() {
  float on=smoothstep(-.1,.16,time-flight.x);
  if(on<.001 || (home.w>.5 && home.x>eye.x) || (home.w<-.5 && home.x<eye.x)) {
    if(time<26.47 || on<.001) {gl_Position=vec4(-3.,0.,0.,1.);return;}
    on*=smoothstep(0.,.42,time-flight.y);
  }
  vec2 uvBox=position.xy;
  vec2 halfSize=vec2(.36667,.2375);
  float moving=(time-flight.y)*(.93+flight.z*.176);
  float transfer=smoothstep(0.,1.45,moving);
  vec3 fixedSpot=home.xyz;
  float q=home.w;
  vec3 offset=vec3(halfSize.x*(1.-abs(q))*uvBox.x,halfSize.y*uvBox.y,halfSize.x*q*uvBox.x);
  vec3 p=cameraSpace(fixedSpot+offset);
  float large=pow(variety.x,6.);
  float big=step(.91,variety.x);
  float wind=0.;
  float bank=1.;
  if(moving>0.){
    vec3 seed=vec3(flight.w,variety.y,variety.x);
    vec3 b=bend(moving,seed);
    vec3 ahead=bend(moving+.014,seed);
    vec3 tangent=normalize(ahead-b);
    vec2 dir=normalize(ahead.xy/ahead.z-b.xy/b.z);
    float angle=1.27*sin(flight.w*6.28+moving*2.58+variety.z*2.25);
    vec3 normal=vec3(-dir.y,dir.x,0.);
    vec3 plane=normalize(normal*cos(angle)+cross(normal,tangent)*sin(angle));
    vec3 surface=normalize(mix(tangent,vec3(dir,0.),.52));
    bank=.36+.64*abs(cos(angle));
    float swelling=smoothstep(.58,1.75,moving);
    float squeeze=exp(-.145*pow(max(0.,moving-2.),1.65));
    float extent=(.32+.44*variety.z+large*3.55)*(.32+.68*swelling)*squeeze;
    vec3 delta=extent*(surface*uvBox.x+plane*uvBox.y*(.385+.28*variety.w));
    // The light travels in a high, fluid arc out of its own window.
    float jump=4.*transfer*(1.-transfer);
    b+=vec3((variety.w-.5)*64.,20.*variety.z,-56.*variety.y)*jump;
    p=mix(p,b+delta,transfer);
    wind=1.-squeeze;
  }
  gl_Position=clip(p);
  box=uvBox;
  float first=1.-step(19.,flight.x);
  float visibility=mix(1.,.245+.66*variety.w,step(19.,flight.x));
  visibility*=1.-.76*smoothstep(26.8,28.75,time)*(1.-transfer);
  float side=mix(1.-abs(q)*.32,1.,transfer);
  float life=1.-smoothstep(4.99,6.65,moving);
  float heat=mix(visibility,life*(.41+.55*variety.z+.28*big),transfer);
  emission=vec4(heat*on*side,transfer,bank,wind);
  float flick=.5+.5*cos(moving*4.+flight.z*19.);
  float cold=step(.935,variety.w)*step(.08,flight.w)*(1.-first);
  tint=vec4(big,flick,cold,first);
}`
export const paneFragment=optics+`
varying vec2 box;
varying vec4 emission;
varying vec4 tint;
void main(){
  vec2 p=box;
  vec2 ap=abs(p);
  float w=emission.y;
  float aa=clamp(length(fwidth(p))*.562,.004,.79);
  float d=length(max(ap-.944,vec2(0.)))-.056;
  float outside=max(ap.x,ap.y);
  d=min(d,outside-1.);
  float s=1.-smoothstep(-aa,aa,d);
  float hot=exp(-.49*dot(p,p));
  float shine=1.-smoothstep(.008,.042+aa,abs(d+.126));
  float edge=1.-smoothstep(.018,.069+aa,abs(d+.052));
  float halo=min(1.,.35*hot+.19*exp(-abs(d)*3.1));
  vec3 gold=vec3(.85,.434,.127);
  vec3 warm=vec3(1.,.718,.332);
  float near=tint.x;
  float pulse=tint.y;
  vec3 col=mix(gold,warm,.31+.39*pulse+.29*near);
  vec3 center=mix(col*vec3(.79,.81,.86),warm,.08+hot*.28);
  center*=1.-near*shine*.72;
  center+=edge*near*.56*vec3(1.,.9,.58);
  center+=vec3(.358,.276,.14)*smoothstep(.49,.91,p.y)*near;
  center=mix(center,vec3(.78,.57,.235)+.172*hot*vec3(1.,.87,.74),tint.w*(1.-w));
  vec3 light=s*center+halo*vec3(.46,.196,.039)*(1.-.58*s);
  light*=mix(1.,.64+.41*emission.z,w);
  light=mix(light,light.bgr*vec3(.57,1.05,.77),tint.z);
  light+=tint.z*vec3(.073,.154,.11)*s;
  float hide=1.-foreground(gl_FragCoord.xy)*smoothstep(26.4,28.3,time);
  gl_FragColor=vec4(light*hide*emission.x,1.);
}`

// Individual streamlines form a loose envelope around the moving panes.
// Their leading edge travels with the fastest group of lights.
export const threadVertex=current+`
attribute vec4 seed;
attribute vec2 brush;
varying vec4 shade;
varying vec2 rhythm;
void main(){
  float phase=position.x;
  float age=time-(26.58+seed.w*.77)-phase*(.89+.16*seed.z);
  float envelope=smoothstep(-.1,.62,age)*smoothstep(.16,.74,phase)*(1.-smoothstep(4.55,6.21,phase));
  vec3 b=bend(phase,seed.xyz);
  vec3 a=bend(phase+.009,seed.xyz);
  vec2 dir=normalize(a.xy/a.z-b.xy/b.z);
  float thick=brush.x*(.51+.53*smoothstep(1.,1.9,phase));
  float wobble=1.+.22*cos(1.4*time-phase*4.8+14.*seed.z);
  float range=exp(-.142*pow(max(0.,phase-2.),1.64));
  float size=max(.14*b.z/(lens*width),wobble*thick*range);
  b.xy+=vec2(-dir.y,dir.x)*size*position.y;
  gl_Position=clip(b);
  shade=vec4(position.y,brush.y*envelope,seed.z,.41+.56*seed.w);
  rhythm=vec2(phase,seed.w*19.);
}`
export const threadFragment=optics+`
varying vec4 shade;
varying vec2 rhythm;
void main(){
  float c=shade.x;
  float mask=exp(-5.*c*c)-.006;
  float noise=grain(gl_FragCoord.xy);
  float f=rhythm.x;
  float dash=.59+.41*sin(f*13.+rhythm.y+2.7*time)*sin(f*5.3+rhythm.y-time*3.);
  vec3 amber=vec3(1.,.49,.145);
  vec3 hue=mix(amber,vec3(.21,.67,.611),step(.863,shade.z));
  hue=mix(hue,vec3(1.,.74,.38),1.-step(.21,shade.z));
  float gain=(.61+.58*noise)*mask*shade.y*dash;
  float hide=1.-foreground(gl_FragCoord.xy);
  gl_FragColor=vec4(hue*gain*hide,1.);
}`