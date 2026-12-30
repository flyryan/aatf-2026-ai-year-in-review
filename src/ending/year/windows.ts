import {InstancedBufferAttribute,InstancedBufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,DoubleSide,AdditiveBlending,type IUniform} from 'three'
import book from '../../../art/ending/year/windows.json' with {type:'json'}
import {tone} from '../world/glsl.ts'
import {cells,near} from './pages.ts'
import {behind} from '../world/arrive.ts'
import {whirl} from './swirl.ts'
import {centre,seconds,tip,type City} from './city.ts'
import {comes,cue,smooth} from './time.ts'
import {all,december,picture,pictures,replaced} from './numbers.ts'
import {tower} from './days.ts'

const f=(x:number)=>Number.isInteger(x)?x+'.':String(x)
// The river's bed. It is the same for the pictures, the red line and the lens.
export const bend=(a:number)=>2.3*Math.sin(a*.115)*smooth(0,10,a)*(1-smooth(18,52,a))+.12*Math.max(a-34,0)**2/(Math.max(a-34,0)+14)
export const river=/* glsl */`
float bendAt(float a){float b=max(a-34.,0.);return 2.3*sin(a*.115)*smoothstep(0.,10.,a)*(1.-smoothstep(18.,52.,a))+.12*b*b/(b+14.);}`
// Where each window is at any moment: on its house as part of a cover, in the
// tower of its day as a second of film, in the swirl, in the river of the year,
// and at the very end in one of December's covers again.
export const motion=/* glsl */`
uniform float now;
uniform float flipY;
uniform vec4 riverAt;
uniform vec3 goalA;
uniform vec3 goalB;
attribute vec4 ids;
attribute vec4 part;
attribute vec4 home;
attribute vec4 slot;attribute float shows;
attribute vec4 seed;
attribute vec4 when;
attribute vec4 swap;
attribute vec3 meanSwap;
attribute vec3 meanFilm;
attribute vec3 meanCover;
const float TAU=6.2831853;
${whirl}${river}${tower}
struct Pane{vec3 at;vec3 right;vec3 up;vec2 size;float home;float set;float turned;float lit;float flash;float away;float stream;float round;float other;};
mat3 spin(float yaw,float pitch,float roll){
  float a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),g=sin(roll);
  vec3 r=vec3(a,0.,-b),n=vec3(b*c,-d,a*c),u=cross(n,r);
  return mat3(r*e+u*g,u*e-r*g,n);
}
float nearTurn(float from,float to){float d=mod(to-from+TAU*.25,TAU*.5)-TAU*.25;return from+d;}
float sparkOf(vec4 s){return step(.83,fract(s.x*7.13+s.z*3.71));}
Pane pane(float t){
  Pane p;
  float open=t-when.y,way=clamp(open/${f(cue.flies)},0.,1.),fold=clamp(open/.5,0.,1.);fold=slot.w>.5?1.:fold*fold*(3.-2.*fold);
  way=way*way*(3.-2.*way);p.home=1.-smoothstep(0.,.35,open);
  float on=t-when.x;
  p.lit=smoothstep(0.,.16,on);p.flash=on>0.?exp(-on*3.2):0.;
  p.flash+=open>.2?.9*exp(-(open-.2)*2.2):0.;p.flash+=open>${f(cue.flies)}?1.1*exp(-(open-${f(cue.flies)})*3.4):0.;
  // Those on the roofs lie tipped back.
  float roof=step(10.,home.w),yaw=home.w-20.*roof,tilt=${tip}*roof;
  vec3 n=vec3(sin(yaw)*cos(tilt),-sin(tilt),cos(yaw)*cos(tilt));
  // Off the wall, up, and over in a wide bow to the tower. What came past the
  // visitor's shoulder has been film all the time.
  vec3 to=slotAt(slot.xy);vec2 cell=slotSize()*.93;
  float bow=sin(way*3.14159);
  vec3 at=mix(home.xyz,to,way)+n*sin(fold*3.14159)*.75;
  at.y+=bow*(2.6+4.6*seed.y)*(1.-.6*slot.w);at.x+=bow*(seed.z-.5)*5.*(1.-.6*slot.w);
  // Whatever would cross the date passes softly below it. Beside it there is room.
  vec3 v=(viewMatrix*modelMatrix*vec4(at,1.)).xyz;float over=v.y+v.z*chart2.w/projectionMatrix[1][1],beside=abs(v.x)/max(.01,-v.z)*projectionMatrix[1][1];
  at.y-=min(1.,bow*4.)*(1.-smoothstep(.5,.85,beside))*.9*log(1.+exp(min(over/.9,60.)));
  vec2 size=mix(vec2(3.2*part.z,1.4*part.w),vec2(1.15,.647),fold);
  size=mix(size,cell,smoothstep(.45,1.,way));
  // Eight seconds share one window. One of them stays to be seen.
  p.set=smoothstep(.98,1.,way);size*=mix(1.-smoothstep(.82,1.,way),1.,slot.z);
  // What starts right in front of the camera leaves it the view.
  size*=mix(1.,smoothstep(4.,34.,distance(at,cameraPosition-modelMatrix[3].xyz)),smoothstep(0.,.4,open)*(1.-smoothstep(.8,1.,way)));
  if(slot.w>.5){p.lit=1.;p.home=0.;size*=smoothstep(0.,.1,open);}
  tilt*=1.-way;yaw=mix(yaw,nearTurn(yaw,0.),way);
  float pitch=tilt+fold*3.14159,roll=bow*(seed.x-.5)*.9;
  p.turned=step(.5,fold);
  if(p.turned>.5)pitch-=3.14159;
  // While the address is read, the piece turns over once and shows another cover.
  float flip=clamp((t-swap.y)/.55,0.,1.);flip=flip*flip*(3.-2.*flip);p.other=0.;
  if(flip>0.&&open<.5){
    p.other=step(.5,flip);
    pitch+=(flip-p.other)*3.14159;at+=n*sin(flip*3.14159)*.74*part.w;
    p.flash+=.8*exp(-max(t-swap.y-.27,0.)*3.4)*p.other;
  }
  // The swirl: straight up out of the street, round into the current, and then
  // into the arm that this path belongs to.
  vec2 out0=vec2(to.x,${f(centre)}-to.z);
  float far=length(out0),leave=${f(cue.lift)}+seed.z*.35+.28*smoothstep(30.,50.,far);
  float age=t-leave;
  p.away=smoothstep(0.,1.3,age);p.stream=0.;p.round=0.;
  if(age>0.){
    float row=floor(seed.w*116.99),u0=.02+.74*seed.x,drift=(seed.y-.5)*(.6+1.5*seed.z);
    vec3 w0=whirl(row,u0,seed.y,drift,leave),w=whirl(row,u0+age*(.028+.03*seed.z),seed.y,drift,t);
    float off=atan(out0.y,out0.x)-w0.y;off-=TAU*floor(off/TAU+.5);
    w.y+=off*(1.-smoothstep(0.,1.7,age));
    float r=w.x;p.round=r;
    w.x=mix(far,w.x,p.away);
    w.z=mix(at.y+(2.+7.*seed.y)*smoothstep(0.,.9,age),w.z,p.away);
    at=whirlAt(w);
    yaw=mix(yaw,nearTurn(yaw,w.y-1.5708),smoothstep(0.,.8,age));
    roll=.22*sin(seed.x*TAU+age*1.3)*p.away;
    pitch=mix(pitch,.3*sin(seed.y*TAU+age*1.7)-.25,p.away);
    // Most are slivers of light along their path, as in the opening. One in six
    // is large enough to be a picture.
    float wide=(.34+.42*seed.x+.30*smoothstep(3.,16.,r))*(1.+.75*sparkOf(seed)),arm=armAt(w,t);
    float thin=mix(.22+.34*abs(cos(seed.z*TAU+age*1.9)),.5625,sparkOf(seed));
    float end=1.-.85*smoothstep(.72,1.,u0+age*(.028+.03*seed.z));
    size=mix(size,vec2(wide,wide*thin)*(.45+.6*min(arm,1.1))*end,p.away);
    p.set*=1.-smoothstep(0.,.3,age);
    p.lit*=mix(1.,.10+1.1*arm,p.away*(1.-smoothstep(${f(cue.release)},${f(cue.release+1.4)},t)));
  }
  // The river: the year in its order, January first.
  float settle=t-(${f(cue.release)}+(1.-seed.x)*.8+ids.w*.5);
  if(settle>0.){
    float s=smoothstep(0.,2.5,settle);p.stream=s;
    // Row after row, as the film runs. The pictures float on black water, no
    // two of them quite the same way, and lean with the swell.
    float lanes=riverAt.z,place=ids.x,row=floor(place/lanes),lane=place-row*lanes-(lanes-1.)*.5;
    float ahead=(${f(cue.river)}+row*lanes/${all}.*${f(cue.flows)}-t)*riverAt.w+(seed.y-.5)*1.4;
    float x=lane*1.65+(seed.x-.5)*1.3;x+=sign(x+.001)*.45*exp(-x*x*.5);
    float swell=.27*sin(ahead*.42+t*.9)+.17*sin(x*.5-t*.7+ahead*.2);
    // One picture now and then stands up into the light.
    float stand=step(.93,seed.w)*smoothstep(30.,19.,ahead)*smoothstep(8.,14.,ahead);
    vec3 q=vec3(x+bendAt(ahead),.56+swell+stand*.72,riverAt.y-ahead);
    float lean=mix(-1.0+.19*cos(ahead*.42+t*.9),-.10,stand);
    at=mix(at,q,s);at.y+=sin(s*3.14159)*2.4*(seed.z-.1);
    yaw=mix(yaw,nearTurn(yaw,(seed.z-.5)*mix(.75,.2,stand)-x*.015),s);
    roll=mix(roll,(seed.x-.5)*.10*(1.-stand),s);pitch=mix(pitch,lean,s);
    size=mix(size,vec2(1.28,.72)*(1.+.42*stand),s);
    p.flash+=.35*stand*s;
    // Light runs over the water in slow, wide bands.
    float band=.5+.5*sin(ahead*.36+x*.21+t*.8+1.3*sin(x*.13-t*.23));
    p.lit*=mix(1.,mix(.30+.85*band*band,1.05,stand),s);
  }
  // At the end December's seconds find back into its covers. One after the
  // other they come to the address, and go out there.
  if(when.w>-.5){
    float e=t-(${f(cue.last)}+when.w*${cue.lastStep.toFixed(4)});
    if(e>0.){
      float s=smoothstep(seed.x*.15,.8+seed.x*.15,e),go=clamp((e-.2)/${f(+(cue.lastWay-.2).toFixed(3))},0.,1.);go=mix(go,go*go*(3.-2.*go),.6);
      // One row, like cards from a hand: out of the far river, a wide turn, and
      // in under the address. riverAt.x is half the picture, a metre away.
      vec3 to=mix(goalA,goalB,(when.w+.5)/${f(december)});
      float half1=riverAt.x,b=1.-go;
      vec3 c0=vec3(.42*half1*26.,1.0,riverAt.y-26.),c1=vec3(1.05*half1*14.,1.1,riverAt.y-14.),c2=vec3(-1.15*half1*11.,to.y-1.7,riverAt.y-11.);
      vec3 c=b*b*b*c0+3.*b*b*go*c1+3.*b*go*go*c2+go*go*go*to;
      float scale=mix(clamp(.46+.98*half1,.68,1.12),.15,go*go*(3.-2.*go));
      vec2 d=vec2(part.x+part.z*.5-.5,.5-part.y-part.w*.5)*vec2(3.2,1.4)*scale;
      at=mix(at,c+vec3(d.x*cos(.3*sin(go*6.2832)),d.y,-d.x*sin(.3*sin(go*6.2832))),s);
      yaw=mix(yaw,.3*sin(go*6.2832),s);roll=mix(roll,0.,s);
      pitch=s<.5?mix(pitch,-1.5708,s*2.):1.5708*(2.-2.*s);
      p.turned=1.-step(.5,s);
      size=mix(size,part.zw*vec2(3.2,1.4)*scale,s);
      p.flash+=1.6*smoothstep(.8,.97,go);p.lit*=1.-smoothstep(.97,1.,go);
      if(go>=1.)size=vec2(0.);
    }
  }
  mat3 m=spin(yaw,pitch,roll);
  p.at=at;p.right=m[0];p.up=m[1];p.size=size;
  return p;
}`
const vertexShader=motion+/* glsl */`
varying vec2 q;varying vec2 span;varying vec4 which;varying vec4 cut;varying vec3 meanA;varying vec3 meanB;
varying vec4 state;varying vec4 gold;varying vec3 world;varying vec3 slide;varying vec3 eyeAt;varying float large;varying vec2 calm;
void main(){
  Pane p=pane(now);calm=vec2(p.set,p.home);
  gold=vec4(goldAt(p.round),sparkOf(seed));
  // The hall says where this place stands; the eye is wanted in its own metres.
  vec3 eye=cameraPosition-modelMatrix[3].xyz;
  // A picture can be read from both sides of the glass.
  vec3 n=cross(p.right,p.up);
  float back=dot(n,eye-p.at)<0.?-1.:1.;
  vec3 at=p.at+p.right*position.x*p.size.x+p.up*position.y*p.size.y;
  q=vec2(position.x*back+.5,.5-position.y);
  span=max(p.size,vec2(.001));which=vec4(shows,mix(ids.y,swap.x,p.other),seed.x,seed.y);cut=part;
  // The picture lies a little behind its glass.
  vec3 v=normalize(eye-at);
  slide=vec3(dot(v,p.right)*back,dot(v,p.up),abs(dot(v,n)));
  meanA=mix(meanCover,meanSwap,p.other);meanB=meanFilm;
  state=vec4(p.turned,p.lit,p.flash,p.away*(1.-p.stream));
  world=at;eyeAt=eye;large=when.z;
  at.y*=flipY;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(at,1.);
}`
const fragmentShader=/* glsl */`
precision highp float;precision highp int;
uniform float now;uniform float flipY;uniform float gain;uniform float there;uniform vec4 fogs;uniform vec3 hush;
varying vec2 q;varying vec2 span;varying vec4 which;varying vec4 cut;varying vec3 meanA;varying vec3 meanB;
varying vec4 state;varying vec4 gold;varying vec3 world;varying vec3 slide;varying vec3 eyeAt;varying float large;varying vec2 calm;
${tone}${cells}${replaced}
void main(){
  if(world.y<0.)discard;
  // Numbers of cells, not something in between.
  float film=floor(which.x+.5),cover=floor(which.y+.5),near1=floor(large+.5);
  vec2 fw=fwidth(q),edge=(.5-abs(q-.5))*span;
  float d=length(world-eyeAt);
  vec2 s=q-vec2(slide.x,-slide.y)/max(slide.z,.35)*.045*min(span.x,1.)/span;
  vec3 ink;float lod,gone;
  if(state.x<.5){
    vec2 c=cut.xy+s*cut.zw;
    if(near1>-.5&&flipY>0.){
      lod=log2(max(max(fw.x*cut.z*${near.w}.,fw.y*cut.w*${near.h}.),.0001))-.3;
      ink=textureLod(close1,vec3(clamp(c,0.,1.),near1),max(lod,0.)).rgb;gone=0.;
    }else{
      lod=log2(max(max(fw.x*cut.z*256.,fw.y*cut.w*112.),.0001))+(flipY<0.?1.:0.);
      ink=coverInk(cover,c,max(lod,0.));gone=smoothstep(2.8,4.6,lod);
    }
    ink=mix(ink,meanA,gone);
  }else{
    lod=log2(max(max(fw.x*128.,fw.y*72.),.0001))+(flipY<0.?1.:0.);
    // Seen close, a window goes on playing its film.
    float run=now*1.6+which.z*7.,step1=floor(run),k=smoothstep(.55,1.,fract(run));if(calm.x>.5){step1=0.;k=0.;}
    float i=min(film+mod(step1,6.),${seconds+pictures-1}.),j=min(film+mod(step1+1.,6.),${seconds+pictures-1}.);
    ink=filmInk(current(i),s,max(lod,0.));
    if(k>0.&&lod<2.6)ink=mix(ink,filmInk(current(j),s,max(lod,0.)),k);
    ink=mix(ink,meanB,smoothstep(2.8,4.6,lod)*(1.-.7*calm.x));
    // From afar each second keeps its own colour.
    float grey=dot(ink,vec3(.299,.587,.114));
    ink=clamp(mix(vec3(grey),ink,1.18+.22*smoothstep(.6,3.,lod)),0.,1.);
  }
  vec3 c=light(ink);
  // A thin dark frame, and the green edge of the glass inside it.
  float px=max(fw.x*span.x,fw.y*span.y);
  float rim=min(edge.x,edge.y),frame=smoothstep(.018-px,.022+px,rim),glass=smoothstep(.03+px,.022,rim)*smoothstep(.0,.02,rim);
  float whole=state.x<.5?1.:frame;
  c*=whole*(.96+.1*(1.-q.y));
  // In the swirl a picture becomes light. One in six keeps its own colours.
  float bright=dot(c,vec3(.25,.6,.15)),top=max(c.r,max(c.g,c.b));
  vec3 glow=mix(gold.rgb*(.14+1.55*sqrt(max(0.,bright))),c/(top+.05)*(.35+.9*top),gold.w);
  c=mix(c,glow,state.w);
  float power=state.y*gain*(1.+1.1*state.z)*(1.+.55*state.w);
  vec3 own=c;
  c=c*power+(own*.5+vec3(.10,.07,.035)*whole)*state.z*state.y;
  c+=own*.012*(1.-state.y);
  c+=vec3(.035,.09,.075)*glass*state.y*step(.5,state.x)*smoothstep(.02,.002,px);
  if(flipY<0.)c*=mix(.46*exp(-world.y*.045),.8,state.w)*vec3(.84,.93,1.);
  // Only what still hangs on its house steps back while the days are counted.
  c*=hush.x*mix(1.,hush.y,calm.y);
  float fog=exp(-pow(d*fogs.x,1.6)*(1.-.75*state.w));
  c=mix(fogs.yzw,c,fog);
  gl_FragColor=vec4(clamp(c,0.,8.),there);
}`
// What a lit window throws into the air around it, in its own colour.
const haloVertex=motion+/* glsl */`
uniform vec3 hush;
varying vec2 q;varying vec3 ink;varying vec2 floor1;
void main(){
  Pane p=pane(now);
  float swirl=p.away*(1.-p.stream);
  vec4 v=viewMatrix*modelMatrix*vec4(p.at.x,p.at.y*flipY,p.at.z,1.);
  float size=mix((.9+1.3*p.size.x)*(1.+.5*p.flash),.8,p.away);
  float late=step(-.5,when.w)*step(${f(cue.last)},now);size=mix(size,p.size.x*3.+.02,late);
  q=position.xy*2.;v.xy+=q*size;
  gl_Position=projectionMatrix*v;
  // How high above the street this point is, and whether that matters: the street
  // would cut the glow of the lowest windows off in a straight line.
  floor1=vec2(p.at.y+flipY*dot(q*size,(viewMatrix*vec4(0.,1.,0.,0.)).xy),p.home);
  ink=mix(mix(meanCover,meanSwap,p.other),meanFilm,p.turned);ink=max(vec3(0.),mix(vec3(dot(ink,vec3(.33))),ink,2.1));ink*=ink;
  float share=p.turned>.5?1.:part.z*part.w*3.;
  ink=mix(ink,mix(goldAt(p.round)*.5,ink*1.5,sparkOf(seed)),swirl);
  ink*=mix(1.,min(1.,p.size.x*p.size.x*2.4),swirl);
  ink*=mix(.05+.26*p.flash,.16,swirl)*mix(1.,.10+.9*p.flash,p.stream)*(1.-.75*late);
  // On their way they fly so close together that a little of it is enough.
  ink*=mix(1.,.22*smoothstep(14.,40.,-v.z),smoothstep(0.,.25,now-when.y)*(1.-p.away)*(1.-p.set));
  // In a tower they stand so close that all of them glow together.
  ink*=mix(1.,.34,p.set)*smoothstep(0.,.3,p.size.x+.3*p.away)*mix(1.,hush.y,p.home);
  ink*=p.lit*share*(flipY<0.?.45:1.)*smoothstep(2.,9.,-v.z);
  if(p.size.x<.01)ink=vec3(0.);
}`
const haloFragment=/* glsl */`
uniform vec3 hush;
varying vec2 q;varying vec3 ink;varying vec2 floor1;
void main(){float r=dot(q,q);if(r>1.)discard;float k=1.-r;k*=k*k*mix(1.,smoothstep(0.,1.6,floor1.x),floor1.y);gl_FragColor=vec4(ink*k*hush.x,1.);}`

export class Windows{
  readonly meshes:Mesh[]=[]
  readonly uniforms:Record<string,IUniform>
  private readonly geometry=new InstancedBufferGeometry()
  constructor(city:City,shared:Record<string,IUniform>){
    const g=this.geometry
    g.setAttribute('position',new Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3));g.setIndex([0,1,2,2,1,3])
    for(const [name,data] of [['ids',city.ids],['part',city.part],['home',city.home],['slot',city.slot],['seed',city.seed],['when',city.when],['swap',city.swap]] as const)
      g.setAttribute(name,new InstancedBufferAttribute(data,4))
    const raw=Uint8Array.from(atob(book.means),c=>c.charCodeAt(0)),film=new Uint8Array(city.count*3),cover=new Uint8Array(city.count*3),swap=new Uint8Array(city.count*3)
    for(let i=0;i<city.count;i++)for(let k=0;k<3;k++){
      film[3*i+k]=raw[3*picture(city.ids[4*i])+k];cover[3*i+k]=raw[3*(seconds+pictures+city.ids[4*i+1])+k];swap[3*i+k]=raw[3*(seconds+pictures+city.swap[4*i])+k]
    }
    g.setAttribute('shows',new InstancedBufferAttribute(Float32Array.from({length:city.count},(_,i)=>picture(city.ids[4*i])),1))
    g.setAttribute('meanFilm',new InstancedBufferAttribute(film,3,true));g.setAttribute('meanCover',new InstancedBufferAttribute(cover,3,true));g.setAttribute('meanSwap',new InstancedBufferAttribute(swap,3,true))
    g.instanceCount=city.count
    this.uniforms={...shared,gain:{value:1.12}}
    for(const flip of [-1,1]){
      const uniforms={...this.uniforms,flipY:{value:flip},there:{value:1}}
      const glass=new Mesh(g,new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide}))
      const halo=new Mesh(g,new ShaderMaterial({uniforms,vertexShader:haloVertex,fragmentShader:haloFragment,transparent:true,depthWrite:false,blending:AdditiveBlending}))
      glass.renderOrder=flip<0?-60:10;halo.renderOrder=flip<0?-59:30
      this.meshes.push(glass,halo)
    }
    // Its mirror image is its own: the hall's floor need not draw it again.
    for(const m of this.meshes){m.frustumCulled=false;m.layers.set(1)}
  }
  // Even an unlit window keeps a little of its cover. So they come with their houses, and leave
  // the depth to them until all of it is there: each has its wall or its roof right behind it.
  set(t:number){
    const there=comes(t),[image,,glass]=this.meshes,m=glass.material as ShaderMaterial
    m.uniforms.there.value=there;m.transparent=there<1;m.depthWrite=there>=1;glass.renderOrder=there<1?-79:10
    behind(image.material as ShaderMaterial,there)
  }
  dispose(){
    this.geometry.dispose()
    for(const m of this.meshes)(m.material as ShaderMaterial).dispose()
  }
}
