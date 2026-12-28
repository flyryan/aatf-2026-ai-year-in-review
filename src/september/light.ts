import {mouth,start} from './passage.ts'

// Screen-facing points are placed in world space. The glass room and
// the incoming messages use the same handedness as the vortex camera.
export const grain=`
float fleck(vec2 v){
  vec3 p=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
  // The next cell is rounded to a whole number. Otherwise a card may work out its hash another way
  // than the cell itself does, and the picture breaks off along a straight line.
  vec2 i=floor(p),o=floor(i+1.5),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(fleck(i),fleck(vec2(o.x,i.y)),f.x),
             mix(fleck(vec2(i.x,o.y)),fleck(o),f.x),f.y);
}
float clouds(vec2 p){
 float v=noise(p)*.59;
 p=mat2(1.6,-1.2,1.2,1.6)*p+13.;
 v+=noise(p)*.261;
 p=mat2(1.6,-1.2,1.2,1.6)*p+11.;
 v+=noise(p)*.107+noise(p*2.08)*.042;
 return v;
}
`
export const water=grain+`
const float twoPi=6.28318530718;
// Continuous in angle across the atan seam. The foam and reflected
// skylight travel at different speeds on concentric rings.
mat2 turn(float a){
 float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
}
vec3 whorl(vec2 p,float t,float spin,float gold){
 float r=length(p);
 float a=spin*(3.67*log(1.1*r+.075)-2.0*t)-.103*t;
 vec2 z=turn(a)*p;
 float fold=clouds(z*5.1+vec2(0.,.28*t));
 float streak=clouds(turn(.43*a)*p*5.4+vec2(.02*t,0.)+fold*.29);
 float s=clouds(5.61*z+.73*turn(a*.17)*p+streak*.56);
 float swirl=abs(s-.53);
 float edge=smoothstep(.62,1.07,r),middle=exp(-4.6*r);
 vec3 base=mix(vec3(.016,.066,.12),vec3(.054,.287,.305),fold+.04);
 base+=vec3(.075,.218,.24)*pow(max(0.,streak),1.45);
 float ring=cos(98.*r+s*15.+fold*8.+3.21*t);
 float white=exp(-18.*swirl)*(streak*.77+.17)*(.68+.32*ring);
 float beam=smoothstep(.48,.89,.36*streak+.58*fold+.26*s);
 base+=vec3(.46,.79,.77)*white+vec3(.08,.329,.35)*beam;
 base+=gold*vec3(1.,.58,.159)*(.15*beam+.69*white+.12*fold);
 base*=.69+.28*smoothstep(.015,.49,r)-.47*edge;
 base+=vec3(.99,.61,.242)*gold*(middle*.82+1.14*exp(-18.*r));
 return base;
}
`

export const boothVertex=`
varying vec3 pos;
varying vec3 norm;
varying vec2 st;
void main(){
  vec4 world=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
    world=instanceMatrix*world;
    n=mat3(instanceMatrix)*n;
  #endif
  world=modelMatrix*world;
  norm=mat3(modelMatrix)*n;
  pos=world.xyz;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`

const library=grain+`
uniform float seconds;
varying vec3 pos;
varying vec3 norm;
varying vec2 st;
const float pi=3.14159265;
float bays(vec3 v){return (atan(v.x,v.z)/6.28318531+.5)*50.;}
float ignition(vec3 p){
  float distance=abs(mod(atan(p.x,p.z)-.78+pi,2.*pi)-pi);
  float age=seconds-11.82-distance*.91-abs(p.y-19.68)*.104;
  return smoothstep(-.06,.44,age)*(.77+.43*exp(-3.*abs(age-.6)));
}
vec3 haze(vec3 raw){
  vec3 v=pos-cameraPosition;
  float d=length(v),t=seconds;
  float mist=(1.-exp(-.018*d));
  float rim=smoothstep(11.,38.,pos.y);
  vec3 fog=mix(vec3(.032,.071,.096),vec3(.195,.291,.36),rim);
  vec3 l=normalize(vec3(0.,41.,0.)-cameraPosition);
  float glare=pow(max(dot(normalize(v),l),0.),12.);
  fog+=vec3(.24,.31,.32)*glare;
  float bounce=exp(-.010*dot(pos.xz,pos.xz))*smoothstep(20.,28.,t);
  fog+=vec3(.51,.25,.063)*bounce;
  return mix(raw,fog,mist)+vec3(.011*(fleck(gl_FragCoord.xy)-.5));
}
`

export const bookcase=library+`
uniform sampler2D books;
void main(){
  vec2 wall=vec2(bays(pos),pos.y/3.65);
  vec2 k=fract(wall);
  vec2 uv=wall;
  vec2 tile=floor(wall);
  if(fleck(tile)>.51)uv.x=-uv.x;
  vec3 c=texture2D(books,uv).rgb;
  float lit=ignition(pos);
  float ambient=.42+.2*smoothstep(2.,35.,pos.y);
  float spot=1.-smoothstep(.1,.6,abs(k.x-.5));
  float edge=smoothstep(.0,.064,min(k.x,1.-k.x))*smoothstep(.02,.21,k.y);
  float band=exp(-abs(k.y-.06)*10.);
  vec3 lamplight=vec3(1.,.551,.292);
  c*=.77+.36*fleck(tile);
  c*=mix(.62,1.,edge);
  c=c*vec3(.73,.85,1.12)*ambient+lamplight*c*(.20+lit*.74)*(.57+.35*spot);
  c+=lamplight*(.18+.25*lit)*band;
  gl_FragColor=vec4(haze(c),1.);
}
`

export const brass=library+`
uniform vec3 patina;
void main(){
  vec3 N=normalize(norm)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(cameraPosition-pos);
  vec3 r=reflect(-eye,N);
  vec3 L=normalize(vec3(-.25,1.,.28));
  float lit=ignition(pos);
  float diffuse=.47+.47*dot(N,L);
  float cloud=.82+.09*sin(28.*pos.y+.4*pos.z)+.105*noise(pos.xy*73.);
  float brass=clamp(1.-abs(r.y-.69),0.,1.);
  float highlight=pow(brass,10.)+.4*pow(max(0.,dot(r,L)),7.);
  float fr=pow(max(0.,1.-abs(dot(N,eye))),3.);
  float reflected=.5+.5*cos(6.28318531*bays(pos));
  vec3 col=patina*(.21+.78*diffuse+.32*lit)*cloud;
  col+=vec3(.81,.627,.321)*highlight*(.29+lit*.46)*(.66+.31*reflected);
  col+=vec3(.971,.724,.36)*(.17+.51*lit)*fr;
  col+=vec3(.22,.097,.044)*lit*diffuse;
  gl_FragColor=vec4(haze(col),1.);
}
`

export const cupola=library+`
void main(){
  vec2 p=pos.xz/22.;
  float r=length(p);
  float glass=clouds(p*3.5+seconds*.043);
  float slice=atan(p.x,p.y)*.15915494;
  float angular=abs(fract(slice*32.)-.5)*2.;
  float metal=1.-smoothstep(.016,.028,angular*r);
  float ribs=1.-smoothstep(.008,.021,abs(fract(r*7.5)-.5));
  float sun=exp(-10.*r*r);
  vec3 color=mix(vec3(.066,.115,.168),vec3(.42,.706,.753),glass*.84+.11);
  color+=vec3(.639,.53,.253)*sun;
  color*=.75+.16*angular+.11*fract(r*7.);
  color=mix(color,vec3(.035,.042,.052),max(.78*metal,.57*ribs));
  color+=vec3(1.,.64,.318)*.079*(ribs+metal)*ignition(pos);
  color+=vec3(.65,.72,.73)*sun;
  gl_FragColor=vec4(haze(color)+vec3(.25,.21,.16)*sun,1.);
}`

export const libraryFloor=water+`
uniform float seconds;
varying vec3 pos;
void main(){
  vec2 p=pos.xz/${mouth};
  float r=length(p),a=atan(p.x,p.y);
  float spark=smoothstep(22.67,28.25,seconds);
  if(r<1.){
    if(seconds>${start})discard;
    vec3 pool=whorl(p,seconds,.71+.19*spark,.09+spark*.947);
    gl_FragColor=vec4(pool,1.);
  } else {
    float band=fract((r-1.)*8.);
    float line=smoothstep(.004,.033,band)*smoothstep(.003,.025,1.-band);
    float joints=smoothstep(.03,.13,abs(sin(a*32.)));
    vec3 col=vec3(.134,.091,.059)*(.56+.44*line*joints);
    col+=vec3(.322,.184,.091)*exp(-4.*abs(sin(a*25.)))*smoothstep(1.35,1.5,r);
    col+=vec3(.055,.12,.15)*exp(-4.8*abs(1.-r));
    gl_FragColor=vec4(col,1.);
  }
}`
