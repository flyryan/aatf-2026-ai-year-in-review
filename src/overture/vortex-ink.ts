// Paint the sky from the cloud portion of the artwork. Every visible
// building is geometry and stays in the same place throughout the shot.
export const optics=`
uniform float time, aspect, width;
uniform vec3 eye;
uniform vec4 view;
uniform vec4 plate;
uniform vec4 curl;
uniform float lens;
uniform sampler2D town;
vec3 cameraSpace(vec3 p) {
  p-=eye;
  vec2 u=vec2(dot(p.xz,vec2(view.y,-view.x)),dot(p.xz,view.xy));
  return vec3(u.x,p.y*view.w+u.y*view.z,u.y*view.w-p.y*view.z);
}
vec4 clip(vec3 p){
  return vec4(2.*lens*p.x,2.*lens*aspect*p.y,1.00015*p.z-.8,p.z);
}
float grain(vec2 p) {
  return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));
}
float hash21(vec2 p) {
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 air(vec2 uv) {
  vec2 field=(uv-curl.xy)/curl.zw;
  vec2 major=vec2(field.x*2.14,field.y*.86);
  float pulse=exp(-11.*dot(major,major));
  float wings=exp(-18.*dot(field*vec2(.41,1.3),field*vec2(.41,1.3)));
  return (vec3(.138,.066,.026)*pulse+vec3(.095,.048,.015)*wings)*smoothstep(27.6,32.8,time);
}
`
export const skyVertex=`
varying vec2 uvSky;
void main(){
  uvSky=vec2(uv.x,1.-uv.y);
  gl_Position=vec4(position.xy,.99999,1.);
}`
export const skyFragment=optics+`
varying vec2 uvSky;
void main() {
  vec2 coord=vec2(.5,.524)+(uvSky-plate.xy)*plate.zw;
  // No photographic rooftops behind the moving skyline.
  vec3 dusk=texture2D(town,vec2(coord.x,1.-clamp(coord.y,0.,.501))).rgb;
  dusk=mix(dusk,vec3(.047,.099,.148),smoothstep(.415,.506,coord.y));
  vec3 c=mix(vec3(.015,.043,.071),dusk,.75*smoothstep(-.15,.31,coord.y));
  float rim=exp(-9.*abs(uvSky.y-plate.y));
  c+=rim*vec3(.069,.091,.087);
  c+=vec3(.069,.037,.013)*exp(-19.*abs(uvSky.y-plate.y-.017));
  c*=1.-.54*smoothstep(27.93,31.87,time);
  c+=air(uvSky)+.009*(grain(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(c,1.);
}`
export const buildingVertex=optics+`
attribute vec4 wall;
attribute vec2 detail;
varying vec4 win;
varying vec2 cornice;
varying vec3 world;
varying float distanceIn;
void main() {
  win=wall;cornice=detail;world=position;
  vec3 q=cameraSpace(position);
  distanceIn=q.z;
  gl_Position=clip(q);
}`
export const buildingFragment=optics+`
varying vec4 win;
varying vec2 cornice;
varying vec3 world;
varying float distanceIn;
vec3 streets() {
  vec2 lanes=abs(fract(world.xz/vec2(16.,15.)+vec2(0.,-.28))-.5);
  vec2 fw=clamp(fwidth(world.xz)/vec2(16.,15.),vec2(.001),vec2(.25));
  vec2 road=1.-smoothstep(.064-fw,.09+fw,lanes);
  vec2 line=1.-smoothstep(.027-fw,.05+fw,lanes);
  float lights=hash21(floor(world.xz*.7));
  float crosswalk=min(line.x,line.y);
  vec2 stripe=fract(world.xz*vec2(.82,1.15));
  float lamps=max(road.x*step(.73,stripe.y),road.y*step(.84,stripe.x));
  lamps*=.32+.6*hash21(floor(world.xz));
  lamps*=1.-smoothstep(.055,.12,max(fw.x,fw.y));
  return vec3(.034,.051,.065)+
    vec3(.135,.062,.025)*max(road.x,road.y)+
    vec3(.494,.276,.131)*lamps+vec3(.185,.15,.073)*crosswalk+
    vec3(.29,.18,.055)*max(line.x,line.y)*(.12+.88*lights);
}
void main(){
  float kind=cornice.y;
  vec2 pos=win.xy,f=fract(pos),edge=min(pos,win.zw-pos);
  vec2 aw=min(.64*fwidth(pos),vec2(1.));
  vec2 local=abs(f-.5);
  float border=min(edge.x,edge.y);
  float alias=clamp(max(aw.x,aw.y),.0004,.93);
  float sh=cornice.x;
  float orientation=mix(.8,1.,smoothstep(.6,.95,sh));
  float height=clamp(.64+.014*world.y,.33,1.13);
  vec3 c;
  vec3 ink=vec3(.021,.043,.064);
  vec3 stone=vec3(.13,.214,.25)*sh;
  vec2 id=floor(pos)+floor(sh*321.);
  float stable=hash21(id);
  if(kind<.5||abs(kind-3.)<.5){
    vec2 frame=vec2(.379,.285);
    vec2 pane=1.-smoothstep(frame-aw,frame+aw+.0003,local);
    float glass=pane.x*pane.y;
    float rim=max(local.x-.387,local.y-.298);
    float glint=hash21(vec2(floor(pos.x)+sh,floor(world.y*.2)));
    float edgeLight=(.5-.34*sh)*smoothstep(.04,.77,glint);
    float transom=1.-smoothstep(.01,.021+alias,abs(f.y-.29));
    float pier=1.-smoothstep(.028,.048+alias,abs(local.x-.447));
    float sill=1.-smoothstep(.004,.039+alias,abs(f.y-.839));
    float join=step(.478,local.x)+step(.95,f.y);
    float detail=1.-smoothstep(.065,.38,alias);
    vec3 graphite=stone*(.64+detail*(pier*.29-.2*join-.14*step(.5,f.x)));
    graphite+=detail*sill*vec3(.12,.084,.062);
    graphite+=detail*.031*vec3(.82,.66,.4)*step(f.x,.19);
    vec3 inside=ink*(.64+.27*stable+.21*glint);
    inside+=vec3(.081,.16,.208)*edgeLight;
    inside+=vec3(.027,.021,.018)*transom*detail;
    c=mix(graphite,inside,glass);
    c=mix(c,ink*.74,(1.-smoothstep(.0,.024+alias,abs(rim)))*detail);
    float glow=step(.67+.119*sin(sh*321.+floor(pos.y)),stable);
    float lower=kind>2.5?1.:smoothstep(11.,16.,pos.y);
    vec3 lamplight=mix(vec3(.86,.424,.117),vec3(.239,.553,.668),step(.958,stable));
    float light=lower*glow*glass*(.14+.56*glint)*smoothstep(21.7,23.4,time);
    float skylineFog=smoothstep(.23,.68,alias);
    c+=lamplight*mix(light,.024,skylineFog);
    c*=1.-.085*step(.78,fract(floor(pos.y)*.145+.32*sh));
  }else if(kind>4.5){
    c=streets();
  }else if(kind<1.5){
    float trim=1.-smoothstep(.036,.117+alias,abs(border-.256));
    c=stone*(1.07-.24*trim-.14*step(.73,local.x+local.y));
    c+=vec3(.042,.039,.031)*smoothstep(.15,1.5,border);
  }else{
    float seam=1.-smoothstep(.036,.089+alias,abs(f.x-.478));
    c=stone*(.69-.195*seam+.34*step(.72,f.y));
    c+=vec3(.225,.15,.085)*(1.-smoothstep(.022,.076+alias,abs(pos.y-.106)));
  }
  c*=orientation*height;
  c=mix(ink*.55,c,smoothstep(.0,.076+alias,border));
  vec2 uv=vec2(gl_FragCoord.x/width,1.-gl_FragCoord.y*aspect/width);
  float fog=smoothstep(24.,560.,distanceIn);
  c=mix(c,vec3(.103,.212,.256)+.021*sh,fog*.84);
  c+=vec3(.071,.039,.016)*fog*exp(-5.*abs(uv.y-plate.y));
  float night=smoothstep(27.8,32.,time);
  c*=1.-night*(.22+.36*fog);
  // At the horizon the far roofs vanish into the same haze as the sky.
  c=mix(c,vec3(.044,.074,.098),night*smoothstep(379.,610.,distanceIn));
  c+=air(uv)*(.48+fog*.52);
  c+=.014*(grain(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(mix(vec3(.039,.106,.137),c,smoothstep(21.27,22.38,time)),1.);
}`
