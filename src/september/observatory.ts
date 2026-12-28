import {water} from './light.ts'
import {horizon,level,lens,reach,surfaceTime} from './ascent.ts'

// The camera travels inside the observatory. Repeat the painted bays
// around a cylinder and meet at a single point on the conical roof.
// The centre of the water is the origin, including under the surface.
export const wall=5.12,apex=level+(horizon-21)*reach/lens,slope=.080
export const observatoryFragment=water+`
varying vec2 xy;
uniform sampler2D glass;
uniform vec4 origin;
uniform vec3 film;
uniform vec4 angles;
uniform vec2 screen;
uniform float seconds;
uniform float turntable;
// Only this month hands over to the painting. The ending flies through the same room and leaves it at 0.
uniform float home;
const float wall=${wall},apex=${apex},slope=${slope};
const float focal=${lens},reach=${reach},level=${level},horizon=${horizon};
const float breach=${surfaceTime};
vec2 plate(vec3 p){
  return vec2(500.,horizon)+focal*vec2(p.x,level-p.y)/(reach-p.z);
}
vec3 paint(vec2 map){
  vec3 tex=texture2D(glass,vec2(map.x/1000.,1.-map.y/563.)).rgb;
  return tex*.78+vec3(.001,.009,.017);
}
// The glass roof continues behind the final camera. Map each bay onto a
// meridian, so the uprights stay vertical as the lens crosses a corner.
vec3 gallery(vec3 p) {
  float R=length(p.xz);
  float a=atan(p.x,-p.z);
  float e=clamp((wall-R)/(wall-1.34),0.,1.);
  float v=clamp(p.y/(apex-slope*wall),0.,1.);
  float altitude=.65*v+.35*e;
  float arc=36.*a/twoPi;
  float tile=fract(arc*.5+.5)*2.-1.;
  float ax=abs(tile);
  float inset=.5-.5*cos(1.57*min(1.,altitude));
  float edge=mix(72.,52.,inset*1.52);
  float H=mix(409.,224.,altitude);
  float X=500.+edge*tile,Y=H-ax*ax*mix(0.,4.,altitude);
  vec2 panel=vec2(X,Y);
  vec2 crown=vec2(500.+154.*sin(a)*R/1.16,60.+abs(cos(a))*R*120./1.16);
  vec2 head=vec2(500.+sin(tile*.31)*162.,188.+(R-1.16)*182.);
  vec2 chart=R<1.16?crown:R<1.35?head:panel;
  vec3 value=paint(chart);
  float shadow=.87+.12*cos(3.*a+.61)+.045*sin(7.*a+1.32);
  vec3 col=value*shadow;
  if(R<1.36)col+=.05*vec3(.8,.49,.24);
  // The last structural member on either side of the painted stage
  // carries the balcony and hides the return into the side windows.
  float rib=abs(a)-(.728-.038*v+.053*e);
  vec3 steel=mix(paint(plate(p)),col,step(0.,rib));
  float u=rib*30.;
  float rim=1.-smoothstep(.035,.09,abs(u+.72));
  float bolt=length(vec2(u*2.33,(fract(altitude*11.)-.5)*2.36));
  vec3 metal=vec3(.155,.128,.105)+vec3(.214,.155,.071)*
      (.67*exp(-4.*(u+.56)*(u+.56))+.69*rim+.46*exp(-10.*bolt));
  metal*=.38+.62*smoothstep(.0,.14,abs(abs(u)-.91));
  float mount=1.-smoothstep(.974,1.02,abs(u));
  steel=mix(steel,metal,mount*smoothstep(.24,1.21,R));
  return home>0.?mix(steel,paint(plate(vec3(p.xy,min(p.z,reach-.02)))),home):steel;
}
vec3 shell(vec3 eye,vec3 ray){
  // Intersect the inner wall, then clip to the roof or the floor.
  float a=dot(ray.xz,ray.xz);
  float b=dot(eye.xz,ray.xz);
  float r=dot(eye.xz,eye.xz);
  float d=(-b+sqrt(b*b+max(1.e-7,a*(wall*wall-r))))/max(a,1.e-7);
  float y=eye.y+d*ray.y;
  if(y>apex-slope*wall){
    float k=apex-eye.y;
    float c=k*k-slope*slope*r;
    float e=ray.y*k+slope*slope*b;
    d=c/(e+sqrt(max(0.,e*e-(ray.y*ray.y-a*slope*slope)*c)));
  }
  vec3 p=eye+ray*d;
  vec3 steel=gallery(p);
  float light=exp(-dot(p.xz,p.xz)*1.6);
  return steel+vec3(.32,.195,.093)*light*origin.w;
}
vec3 lake(vec2 at,vec2 map,vec3 ray){
  vec2 uv=(map-vec2(500.,468.))/vec2(278.,36.);
  float r=length(uv);
  float elapsed=seconds-29.;
  float now=29.+.079*elapsed+.737*(1.-exp(-1.25*elapsed));
  float quiet=smoothstep(29.2,33.1,seconds);
  vec2 polar=turn(turntable)*uv;
  vec3 pool=whorl(polar,now,.9,1.037-.97*quiet)*(1.-.73*quiet);
  // A spreading wave marks the exact spot where the lens left the
  // water. Silver at grazing incidence, amber in the middle.
  float dt=seconds-breach;
  float rho=length(at);
  float crest=rho-.67*dt;
  float trail=exp(-13.*abs(crest))*smoothstep(-.07,.15,dt)*(1.-smoothstep(.76,1.56,dt));
  float b=sin(crest*94.+2.1*noise(at*17.));
  float near=1.-smoothstep(.0,1.53,dt);
  float fresnel=pow(max(0.,1.+ray.y),6.);
  pool+=vec3(.28,.54,.6)*near*fresnel;
  pool+=vec3(.71,.82,.71)*trail*(.49+.49*b);
  pool+=vec3(1.,.647,.203)*exp(-5.*rho)*near*.29;
  return mix(paint(map),pool,1.-smoothstep(.978,1.,r));
}
void main(){
  vec2 pixel=screen*vec2(1.+xy.x,1.-xy.y)*.5;
  vec2 p=(pixel-film.xy)*vec2(1.,-1.)/film.z;
  float wet=origin.w;
  float n=clouds(3.7*p+vec2(-.511,.44)*seconds);
  p+=wet*(.039+.035*n)*(vec2(n,clouds(5.9*p+.181*seconds+n))-.5);
  vec2 side=angles.xy,up=angles.zw;
  float f=up.x-up.y*p.y;
  vec3 ray=normalize(vec3(side.x*p.x+side.y*f,up.y+up.x*p.y,side.y*p.x-side.x*f));
  vec3 eye=origin.xyz;
  vec3 color;
  float d=-eye.y/min(-.0001,ray.y);
  vec2 ground=eye.xz+ray.xz*d;
  bool floorHit=eye.y>0. && ray.y<0. && dot(ground,ground)<wall*wall;
  if(floorHit){
    float r=length(ground);
    vec2 map=plate(vec3(ground.x,0.,min(ground.y,reach-.02)));
    if(r<1.006){
      color=lake(ground,map,ray);
    }else{
      vec3 bare=paint(map);
      float angle=atan(ground.x,-ground.y);
      float seam=abs(fract(r*1.42)-.5);
      float joint=abs(fract(angle*24./twoPi)-.5);
      float band=1.-smoothstep(.001,max(.004,fwidth(seam)),seam);
      float slab=1.-smoothstep(.001,max(.006,fwidth(joint)),joint);
      vec3 tiles=vec3(.083,.132,.165)+.015*cos(18.*angle+sin(r*1.1));
      tiles+=.028*vec3(.76,.65,.47)*cos(r*5.);
      tiles*=1.-.32*max(band,slab);
      tiles+=vec3(.13,.079,.045)*exp(-2.5*(r-1.));
      float edge=1.-smoothstep(.002,.008,abs(r-1.059));
      vec3 trim=vec3(.306,.206,.124)*(1.+.35*cos(angle*4.));
      trim+=vec3(.58,.335,.14)*exp(-325.*abs(r-1.017));
      tiles=mix(tiles,trim,1.-smoothstep(1.054,1.066,r))*(1.-.73*edge);
      color=mix(tiles,bare,smoothstep(31.95,33.26,seconds));
    }
  }else color=shell(eye,ray);
  // Above us the skylight is refracted through moving water. The
  // distant gold of the shaft resolves into the actual crown.
  vec3 sun=vec3(1.,.674,.274);
  float center=pow(max(0.,ray.y),12.);
  float transmission=1.-smoothstep(29.78,30.47,seconds);
  color=mix(color,vec3(.04,.32,.37)+n*vec3(.091,.21,.16),wet*.39);
  color+=wet*vec3(.042,.19,.216)*pow(max(.0,1.-abs(n-.51)*3.1),5.);
  float shaft=smoothstep(29.53,29.98,seconds)*(1.-smoothstep(30.04,30.41,seconds));
  color+=sun*center*(.29*wet+n*transmission*.77);
  color+=shaft*sun*(.55+.7*n+.7*pow(max(0.,1.-center),2.));
  color+=vec3(1.,.76,.4)*pow(max(0.,ray.y),72.)*1.28*transmission;
  gl_FragColor=vec4(color,1.);
}`
