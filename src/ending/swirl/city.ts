import * as T from 'three'
import {tone} from '../world/glsl.ts'
import {K,city,film,town,whirl} from './place.ts'
import {base,f,street,v} from './glsl.ts'

// The film's own streets and towers. What lights them is the light of their
// windows: when a street goes dark, its walls go with it.
const vertex=base+street+`
attribute vec4 wall;
attribute vec2 detail;
varying vec4 win;
varying vec2 kind;
varying vec3 world,seen;
varying float out_;
void main(){
  win=wall;kind=detail;world=position;
  vec3 p=${v(city)}+${f(K)}*vec3(position.x,position.y,-position.z);
  seen=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=base+street+tone+`
uniform float time,lit,flying,power,dusk;
varying vec4 win;
varying vec2 kind;
varying vec3 world,seen;
void main(){
  float k=kind.y,sh=kind.x;
  vec2 pos=win.xy,q=fract(pos),edge=min(pos,win.zw-pos);
  vec2 aw=min(.64*fwidth(pos),vec2(1.));
  vec2 local=abs(q-.5);
  float alias=clamp(max(aw.x,aw.y),.0004,.93);
  // Lights of this street: before the dark, and after the count.
  float gone=1.-smoothstep(-.10,.26,time-goesOut(world.xz));
  float back=lit*smoothstep(0.,1.,1.6*lit-length(world.xz)*.006);
  bool early=time<${f(film.fallen)};
  float on=early?gone*smoothstep(${f(film.lamps)},${f(film.night+.4)},time-hash2(floor(world.xz*.06))*.9+.3):back;
  vec3 ink=vec3(.021,.043,.064),stone=vec3(.13,.214,.25)*sh;
  vec2 id=floor(pos)+floor(sh*321.);
  float stable=hash2(id),glint=hash2(vec2(floor(pos.x)+sh,floor(world.y*.2)));
  float height=clamp(.64+.014*world.y,.30,1.13);
  vec3 c,own=vec3(0.);
  if(k<.5||abs(k-3.)<.5){
    vec2 pane=1.-smoothstep(vec2(.379,.285)-aw,vec2(.379,.285)+aw+.0003,local);
    float glass=pane.x*pane.y,fine=1.-smoothstep(.065,.38,alias);
    float pier=1.-smoothstep(.028,.048+alias,abs(local.x-.447));
    vec3 graphite=stone*(.62+fine*(pier*.29-.14*step(.5,q.x)));
    vec3 inside=ink*(.64+.27*stable+.21*glint)+vec3(.05,.10,.13)*(.5-.34*sh)*smoothstep(.04,.77,glint);
    c=mix(graphite,inside,glass);
    // The evening: each floor in its own time
    float glow=step(.66+.119*sin(sh*321.+floor(pos.y)),stable)*(early?step(mix(${f(film.lamps)},${f(film.night+.1)},pow(hash2(id+7.),.52)),time):1.);
    float lower=k>2.5?1.:smoothstep(11.,16.,pos.y);
    vec3 lamp=mix(vec3(.90,.44,.12),vec3(.239,.553,.668),step(.965,stable));
    own=lamp*lower*glow*mix(glass*(.16+.62*glint),.075,smoothstep(.25,.75,alias));
  }else if(k>4.5){
    vec2 lanes=abs(fract(world.xz/vec2(16.,15.)+vec2(0.,-.28))-.5);
    vec2 fw=clamp(fwidth(world.xz)/vec2(16.,15.),vec2(.001),vec2(.25));
    vec2 road=1.-smoothstep(.064-fw,.09+fw,lanes),mid=1.-smoothstep(.020-fw,.04+fw,lanes);
    c=vec3(.020,.030,.040);
    own=vec3(.26,.125,.045)*max(road.x,road.y)+vec3(.50,.28,.10)*max(mid.x,mid.y)*(.3+.7*hash2(floor(world.xz*.7)));
  }else{
    float trim=1.-smoothstep(.036,.117+alias,abs(min(edge.x,edge.y)-.256));
    c=stone*(k<1.5?.80-.22*trim:.62);
  }
  c*=height;
  // Street light climbs the walls a little.
  float low=smoothstep(4.,-30.,world.y);
  c+=stone*vec3(1.5,.72,.28)*low*.55;
  own*=1.-flying*.82*step(k,.5);
  float ambient=.03+.97*on;
  // In the dark the shapes of the houses stay, against the sky.
  c=c*1.05*max(ambient*step(.0001,on),.16*(1.-dusk))+own*1.25*(early&&k<4.5?gone*mix(1.15,1.,on):on);
  // Light of the whirl, once it turns above the roofs
  vec3 to=${v(whirl.at)}-(${v(city)}+${f(K)}*vec3(world.x,world.y,-world.z));
  float fall=flying/(1.+dot(to,to)*.010);
  c+=(stone+.05)*vec3(1.25,.72,.30)*fall*(k<1.5&&k>.5?1.1:.55);
  float d=length(cameraPosition-seen);
  float fog=1.-exp(-max(0.,d-14.)*.017);
  vec3 haze=mix(vec3(.060,.112,.150),vec3(.150,.115,.092),exp(-abs(world.y+6.)*.045)*.6);
  float gloom=early?mix(.42,1.,gone)*(1.-dusk):max(.42,lit);
  // At dusk the far houses take the colour of the last light.
  haze=mix(haze*gloom*(.55+.45*on),vec3(.115,.062,.075)*smoothstep(-24.,14.,world.y),dusk);
  c=mix(c,haze,fog*.93);
  c+=.010*(hash2(gl_FragCoord.xy)-.5)*gloom;
  gl_FragColor=vec4(light(max(c,0.)*power),1.);
}`
export function houses(uniforms:Record<string,T.IUniform>){
  const {block}=town(),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(block.vert,3))
  g.setAttribute('wall',new T.Float32BufferAttribute(block.wall,4))
  g.setAttribute('detail',new T.Float32BufferAttribute(block.trim,2))
  g.setIndex(block.index)
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
  mesh.frustumCulled=false;mesh.renderOrder=1
  return mesh
}

// Night above the city: haze at the horizon, slow cloud, black when it's dark.
const airVertex=`varying vec3 way;void main(){
  way=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}`
const airFragment=base+tone+`
uniform float time,night,warm,power,dusk,glow;
uniform vec3 evening[4];
varying vec3 way;
void main(){
  vec3 d=normalize(way);
  float up=d.y;
  vec3 c=mix(vec3(.050,.105,.145),vec3(.020,.048,.080),smoothstep(-.02,.55,up));
  c+=vec3(.150,.086,.046)*exp(-8.*abs(up+.015))*.9;
  vec2 p=d.xz/(abs(up)+.16);
  float cloud=fbm(p*1.15+vec2(time*.012,0.));
  c+=vec3(.045,.062,.074)*smoothstep(.40,.85,cloud)*smoothstep(-.01,.25,up);
  c+=vec3(.20,.10,.035)*warm*exp(-3.2*length(vec2(d.x*.9,up-.03)))*step(d.z,0.);
  // The end of July's evening: four colours, from the horizon up
  vec3 e=mix(evening[0],evening[1],ramp(0.,.115,up));e=mix(e,evening[2],ramp(.115,.27,up));e=mix(e,evening[3],ease(.24,.50,up));
  e*=.86+.30*smoothstep(.35,.8,cloud)*smoothstep(0.,.3,up);
  e*=1.+.16*exp(-9.*d.x*d.x)*exp(-6.*up)-.06;
  // Between the far houses one looks below the horizon. There it glows only once New
  // York has gone: until then their roofs would stand black on its water.
  e=mix(vec3(.034,.018,.022),e,max(glow,smoothstep(-.022,.004,up)));
  c=mix(c*night,e,dusk);
  c+=.010*(hash2(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(light(max(c*power,0.)),1.);
}`
export function air(uniforms:Record<string,T.IUniform>){
  const mesh=new T.Mesh(new T.IcosahedronGeometry(10,3),new T.ShaderMaterial({uniforms,vertexShader:airVertex,fragmentShader:airFragment,
    side:T.BackSide,depthWrite:false,depthTest:true}))
  mesh.frustumCulled=false;mesh.renderOrder=0
  return mesh
}
