import {DoubleSide,Matrix4,Mesh,ShaderMaterial,Vector2} from 'three'
import {smooth} from '../stage/math.ts'
import {singer} from './body.ts'
import {colourAt} from './timbre.ts'
import {skin,Swim} from './swim.ts'
import {Arcs} from './arcs.ts'
import {Wake} from './wake.ts'
import {Falls} from './fall.ts'
import {Crown} from './crown.ts'
import {raising} from './turrets.ts'
import {Spray} from './spray.ts'
import {BowWave} from './surf.ts'
import {answer,skyCoat} from './constellation.ts'
import {under} from './subsurface.ts'
import {common} from './palette.ts'
import {decay,hits} from './cues.ts'
import type {Stage} from './night.ts'

const vertexShader=/* glsl */`
${skin}
attribute vec4 guide;
varying vec3 origin;
varying vec3 world;
varying vec3 nrm;
varying vec3 station;
uniform mat4 shoulders;
uniform float lid;
uniform float tucked;
void main(){
  origin=position;
  station=guide.xyz;
  if(guide.x>=6.){
    float blink=lid*(guide.x<6.5?.84:.932);
    float y=.405+sin((position.x-3.85)*2.)*.034;
    origin.y=mix(position.y,y,blink);
    origin.z-=sign(position.z)*blink*(guide.x<6.5?.023:.056);
  }
  mat4 pose=follow(guide.w);
  if(guide.x>=6.&&tucked>0.){
    // The eye is a dome on the cheek. Seen from the side it would stand out over the
    // head's outline, so there it lies as flat on the skin as the round of the head asks for.
    float side=sign(position.z);
    float skin=1.319-.094*(origin.x-3.837)-.155*(origin.y-.41);
    vec3 cheek=(pose*vec4(3.837,.41,1.319*side,1.)).xyz;
    float facing=max(0.,dot(normalize(mat3(pose)*vec3(.083,.215,.972*side)),normalize(cameraPosition-cheek)));
    float dome=abs(origin.z)-skin;
    if(dome>0.)origin.z=side*(skin+dome*clamp(5.2*facing*facing,.06,1.));
  }
  world=(pose*vec4(origin,1.)).xyz;
  nrm=normalize(mat3(pose)*normal);
  if(guide.x==1.||guide.x==2.){
    // The shoulder belongs to the body. Carry its texture and shading
    // smoothly across the point where the descending flipper emerges.
    vec3 p=(shoulders*vec4(world,1.)).xyz;
    vec2 sec=p.yz+vec2(.071,0.);
    vec2 radius=vec2(1.64,1.52)-vec2(.091,.077)*(p.x-2.375);
    vec2 normalAtRoot=sec/(radius*radius);
    float join=(1.-smoothstep(.987,1.147,length(sec/radius)))*(1.-smoothstep(.24,.475,guide.y));
    vec3 muscle=normalize(mat3(joints[0])*vec3(.05,normalAtRoot));
    nrm=normalize(mix(nrm,muscle,.89*join));
    origin=mix(origin,p,join);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const fragmentShader=/* glsl */`
${common}
${answer}
varying vec3 origin;
varying vec3 world;
varying vec3 nrm;
varying vec3 station;
uniform float voice;
uniform vec2 timbre;
uniform float lid;
float sq(float x){return x*x;}
float glowMask(float v,float u,float w){return smoothstep(.36,.98,v*.7+u*.38+.96*w);}
float curve(float x){return 1.461-.369*exp(-sq((x-4.9)/.785))+.061*sin(x*1.18);}
float band(float x,float width){
  float d=.66*fwidth(x)+.0001;
  return 1.-smoothstep(max(0.,width-d),width+d,abs(x));
}
float light(vec3 dir,vec3 v,float tight){
  return pow(max(0.,dot(normalize(dir),v)),tight);
}
void main(){
  if(world.y<.001)discard;
  vec3 v=normalize(cameraPosition-world);
  vec3 n=normalize(nrm);
  vec3 b=reflect(-v,n);
  int id=int(station.x+.5);
  float u=station.y,a=station.z;
  float x=origin.x,h=origin.y,z=abs(origin.z);
  float facing=min(1.,abs(dot(n,v)));
  float edge=1.-facing;
  float outline=pow(edge,3.4);
  float tail=smoothstep(2.19,6.23,-x);
  float fin=float(id==1||id==2||id==3);
  vec2 surface=id==0?vec2(x+.22*origin.z,a*1.415+.084*x):
    vec2(x+.42*origin.z,.319*h+origin.z*.914+sin(a*.61)*.14);
  float field=grit(surface*.867+vec2(0.,.16)*sin(surface.x*2.));
  surface.y+=.046*sin(x*5.+4.452*a+.58*field);
  float sediment=grit(surface*vec2(1.58,3.12));
  float undertone=grit(surface*vec2(5.842,13.56)+sediment*.821);
  float fleck=grit(surface*vec2(39.,65.)+undertone*.286);
  float salt=grit(surface*vec2(23.47,20.91));
  float tiny=grit(surface*vec2(56.719,73.11));
  float paint=.135*sediment+.097*undertone+.038*fleck+.054*tiny;
  vec3 rim=vec3(1.,.708,.298);
  vec3 cyan=vec3(.194,.862,1.);
  vec3 cream=vec3(.926,.762,.526);
  vec3 body=mix(vec3(.047,.092,.224),vec3(.052,.452,.558),
    smoothstep(-1.57,1.9,h)*.67+.33*sediment+.18*undertone);
  body=mix(body,vec3(.122,.076,.241),.235+.13*sin(4.2*h+1.6*x));
  float white=0.,ink=0.,fringe=0.,lip=0.,flute=0.,accent=0.;
  float chin=smoothstep(3.25,6.,x);
  float q=a-curve(x);
  if(id==0){
    float throat=a-(1.97-.286*chin+.027*sin(x*3.+.495)+.059*sediment+.025*undertone);
    white=smoothstep(-.046,.036,throat)*smoothstep(-5.6,-1.86,x);
    float ear=smoothstep(3.995,4.461,x)*smoothstep(-7.413,-7.348,-x);
    lip=ear*band(q,.015+.004*x);
    float line=32.*a+.059*sin(.862*x);
    flute=smoothstep(-2.31,1.52,x)*smoothstep(-7.38,-6.67,-x)*white;
    float stripe=smoothstep(.21,.99,cos(line));
    ink+=flute*(stripe*.467+.079);
    fringe+=flute*pow(max(0.,cos(line-.741)),5.)*.35;
    // The sight line continues to the corner of the mouth.
    float brow=h-.564-.127*(x-3.88)+.59*sq(x-3.88);
    float cut=smoothstep(3.267,3.81,x)*smoothstep(-4.278,-3.974,-x);
    ink+=cut*band(brow,.026)*.748;
    float lidEdge=h-.405-.042*(x-3.85);
    float core=length(vec2(.74*(x-3.837),lidEdge*1.536));
    ink+=.552*(1.-smoothstep(.14,.341,core))*smoothstep(.8,1.3,z);
    accent=.234*band(q+.071,.024)*ear+.341*band(brow-.038,.017)*cut;
    accent+=band(throat-.01,.022)*.22*smoothstep(-2.,3.,x);
    // Dark socket at the root of each long flipper.
    float shoulder=length(vec2((x-2.36)*.669,h+.51));
    float cuff=smoothstep(.83,1.19,z)*smoothstep(-.543,-.21,h)*smoothstep(1.445,2.14,x);
    ink+=.213*(1.-smoothstep(.29,.62,shoulder))*smoothstep(.86,1.2,z);
    ink+=cuff*exp(-sq((shoulder-.413)/.076))*.29;
    accent+=cuff*exp(-sq((shoulder-.531)/.094))*.104;
    // Long flecks along the lateral line, away from the face.
    float lineH=h-.286-.141*sin(x*.916);
    float haze=exp(-6.*lineH*lineH)*smoothstep(-3.65,-2.21,-x);
    accent+=haze*.087*pow(max(0.,cos(lineH*42.-2.*x+undertone*2.)),2.);
  }else if(id==1||id==2){
    float d=.5-.5*cos(3.141593*u);
    float pale=cos(a)*-.66+.862*d+sediment*.26+undertone*.164;
    white=smoothstep(.49,1.17,pale)*smoothstep(.061,.375,d);
    accent=.564*band(a-1.57,.085)*smoothstep(.084,.369,d);
    ink=.134*(1.-smoothstep(.105,.369,d));
  }else if(id==3){
    white=smoothstep(.023,.54,-cos(a)+sediment*.34+undertone*.19);
    accent=.578*band(a-1.571,.097);
  }else if(id==4){
    body*=vec3(.813,.85,.916);
  }else if(id==5){
    white=.16+.709*(1.-smoothstep(-.32,.079,h));
    accent=.109+.124*edge;
  }
  // Indigo coat, fine mica and warm ventral ridges.
  vec3 pale=mix(vec3(.072,.471,.647),cream,.19+.76*smoothstep(-1.632,6.25,x));
  pale=mix(pale,vec3(.326,.627,.761)+.17*field,fin*.882);
  vec3 base=mix(body,pale*.741,white)+paint*vec3(.468,.727,.817);
  float key=dot(n,normalize(vec3(.612,.861,.28)));
  float under=dot(n,normalize(vec3(.213,-.826,.443)));
  float back=dot(n,normalize(vec3(-.881,.545,-.202)));
  vec3 daylight=mix(vec3(.416,.374,.592),vec3(1.06,1.009,.854),.52+.444*key);
  daylight+=vec3(.13,.27,.326)*max(0.,under);
  daylight+=vec3(.126,.241,.287)*max(0.,back);
  if(id==2)daylight*=vec3(.519,.614,.769);
  vec3 c=base*daylight;
  c*=1.-clamp(ink,0.,.86);
  // A narrow cool rim faces the moon. Warm caustics catch the leading
  // edges as the animal leaves the lights on the surface.
  float moon=light(vec3(-.42,.6,.203),b,18.);
  float window=light(vec3(1.,.183,-.447),b,7.);
  float sun=light(vec3(.561,.48,-.03),b,21.);
  c+=.087*vec3(.66,.819,1.)*(moon+sun);
  c+=.114*rim*window;
  c+=mix(vec3(.533,.848,1.),rim,.526+.416*sin(.581*x+2.1*a))*fringe;
  c+=accent*mix(cyan,cream,white);
  c+=vec3(.145,.526,.65)*smoothstep(.275,.684,2.*salt+tiny-.56)*max(0.,h*.48+.25);
  c+=vec3(.021,.133,.192)*(1.-white)*smoothstep(-.071,.27,sediment+undertone*.48);
  float fire=(.5+.43*sin(.82*x+a*1.72+2.31*time));
  float edgeFactor=id==5?.324:1.-.32*white;
  if(id==1||id==2)edgeFactor*=smoothstep(.18,.375,u);
  c+=mix(cyan,rim,fire)*outline*(.748+.18*moon)*edgeFactor;
  c+=cream*pow(edge,14.)*.478*edgeFactor;
  c+=mix(rim,cyan,.72)*exp(-world.y*.885)*.526;
  c+=voice*(flute*.29+fringe*.48)*rim;
  if(id<4&&timbre.x>0.){
    // The sound swells in the throat and catches the underside of the
    // moving flippers. Reflected light breaks across the ridges, while
    // the colour follows the recorded voice from its low cry to the lift.
    vec2 r=vec2(x*.867,a*2.13+origin.z*.58)+world.xz*vec2(.068,.047);
    vec2 sway=r+vec2(.43,-.71)*time;
    vec2 fold=.49*sin(sway.yx*1.69+sway*.571)+.29*sin(r*2.02-time*.69);
    vec2 caustic=(sway+fold)*vec2(2.52,2.06);
    float film=sin(caustic.x)+.72*sin(caustic.y)+.41*sin(caustic.x+caustic.y+time);
    float web=.24+.67*exp(-4.1*abs(film))+.095*sin(sway.x+sway.y*1.64);
    float pearly=pow(max(0.,cos(32.*a-.741)),4.);
    float bodyLight=fin>.5?.54+.34*white:flute*(.643+.778*pearly);
    if(id==1||id==2)bodyLight*=smoothstep(.207,.404,u);
    float volume=timbre.x*(1.-.59*smoothstep(40.1,41.6,time));
    vec3 reflection=mix(vec3(.086,.672,1.),vec3(1.,.643,.289),timbre.y);
    c+=reflection*(web+.21*fleck)*bodyLight*volume*.647;
  }
  c=mix(c,vec3(.028,.032,.074),lip*.981);
  if(id<5){
    // A warm seam of light travels beneath the skin on the way out.
    float lead=exp(-sq((x-7.38+(time-35.2)*4.79)*.531));
    float trilling=sin(x*1.36+time*3.82+1.26*a);
    float wave=glowMask(undertone,tiny,salt);
    c+=mix(vec3(.322,.735,1.),vec3(.81,.461,.125),lead)*
      (lead*.49+.041)*(1.+wave)*(.42+edge*.43+fin*.126);
    c+=fin*.074*vec3(.521,.829,1.)*trilling;
    c+=tail*.03*cyan;
    float wavefront=reply(time,x);
    float stripe=pow(max(0.,cos(a*32.-.717)),6.);
    c+=wavefront*(.072+.35*flute*stripe+.16*fin)*cream;
    c+=wavefront*rim*(outline*.42+.087);
    c+=flute*stripe*(.022+.059*sin(.92*x+time*3.45))*cyan;
  }
  if(id>=6){
    float eyelid=1.-lid;
    c=vec3(.019,.026,.069)+.049*edge;
    if(id==7)c+=eyelid*vec3(.551,.303,.112)*(.431+.578*under);
    if(id==8)c=vec3(.018,.015,.029)+.08*pow(edge,2.);
    if(id>8)c=vec3(1.31,1.04,.847)*eyelid;
  }
  float fog=1.-exp(-distance(world,cameraPosition)*.00232);
  gl_FragColor=vec4(mix(c,vec3(.158,.271,.466),fog),0.);
}`

export class Singer{
  readonly swim=new Swim()
  readonly mesh:Mesh
  readonly uniforms
  private bow!:BowWave
  private crown!:Crown
  private falls!:Falls
  private wake!:Wake
  private arcs!:Arcs
  private spray!:Spray
  constructor(stage:Stage){
    const uniforms=this.uniforms={...stage.uniforms,joints:{value:this.swim.bones},
      shoulders:{value:new Matrix4()},lid:{value:0},tucked:{value:0},voice:{value:0},timbre:{value:new Vector2()}}
    this.mesh=new Mesh(singer(),new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide}))
    this.mesh.frustumCulled=false
    stage.scene.add(this.mesh)
  }
  *dress(stage:Stage):Generator<void>{
    const coat=skyCoat(this)
    yield
    this.spray=new Spray(stage,coat)
    yield
    this.bow=new BowWave(stage,this.mesh.geometry)
    yield
    this.crown=new Crown(stage,this,yield* raising())
    yield
    this.falls=new Falls(stage)
    this.arcs=new Arcs(stage)
    this.wake=new Wake(stage,this.falls.paths)
  }
  draw(t:number,low:boolean){
    this.mesh.visible=t>=hits.breach[0]
    if(this.mesh.visible||under(t)>0)this.swim.pose(t)
    this.spray.draw(t)
    this.crown.draw(t,low)
    this.falls.draw(t,low)
    this.wake.draw(t,low)
    this.arcs.draw(t,low)
    this.bow.draw(t,this.swim)
    if(!this.mesh.visible)return
    const u=this.uniforms
    // In the hall of the ending the whale swims without this, by a camera of its own.
    u.tucked.value=1
    u.shoulders.value.copy(this.swim.bones[0]).invert()
    colourAt(t,u.timbre.value)
    if(low)u.timbre.value.x*=.31
    u.lid.value=smooth(36.849,36.996,t)*(1-smooth(37.055,37.278,t))
    u.voice.value=decay(t,hits.song,.62)*(low?.54:1)
    this.swim.send(u.whale.value,[.5,0,0])
    u.whale.value.lerp(this.swim.position,1-smooth(35.2,37.2,t))
  }
}
