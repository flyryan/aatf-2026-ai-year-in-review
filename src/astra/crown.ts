import {DoubleSide,Mesh,ShaderMaterial} from 'three'
import {smooth,TAU,rand} from '../stage/math.ts'
import {skin} from './swim.ts'
import {Sparks,aura,milk,star,candle,coreLight} from './sparks.ts'
import {common} from './palette.ts'
import {answer} from './constellation.ts'
import {palace,towers,birth} from './turrets.ts'
import type {Stage} from './night.ts'
import type {Singer} from './singer.ts'
import type {Pt} from './route.ts'

const vertexShader=/* glsl */`
${skin}
uniform float time;
uniform float low;
attribute vec4 pigment;
attribute vec3 detail;
attribute vec3 fix;
varying vec4 patina;
varying vec3 local;
varying vec3 world;
varying vec3 normalAt;
varying float chime;
varying float phase;
void main(){
  chime=fix.y;
  phase=fix.z;
  patina=pigment;
  vec3 p=position;
  if(patina.w==6.){
    float u=clamp((-.134-p.x)/.67,0.,1.);
    float ripple=2.*sin(8.*u-6.33*time)+sin(17.1*u-9.36*time);
    float breeze=1.-low*.83;
    p.z+=.052*breeze*ripple*u;
    p.y+=.107*u+.024*breeze*u*ripple;
    p.x+=.045*breeze*u*sin(6.1*u-6.7*time);
  }
  mat4 basis=follow(fix.x);
  local=p;
  world=(basis*vec4(p,1.)).xyz;
  normalAt=normalize(mat3(basis)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const fragmentShader=/* glsl */`
${common}
${answer}
varying vec4 patina;
varying vec3 local;
varying vec3 world;
varying vec3 normalAt;
varying float chime;
varying float phase;
uniform float low;
void main(){
  vec3 v=normalize(cameraPosition-world);
  int tag=int(patina.w+.5);
  vec2 q=vec2(local.x+local.z*.78,local.y-.21*local.z);
  float chalk=grit(q*vec2(17.,54.));
  float mortar=grit(q*vec2(79.,114.));
  float soft=grit(q*3.94);
  float noise=(.048*(chalk+mortar)+.222*soft)*(1.-.77*step(.1,chime));
  float dt=time-phase-noise;
  if(dt<0.)discard;
  vec3 n=normalize(normalAt);
  float rim=1.-min(1.,abs(dot(n,v)));
  float sun=dot(n,normalize(vec3(.89,.49,.52)));
  float back=max(0.,dot(n,normalize(vec3(-.7,.476,-.36))));
  vec3 copper=vec3(1.,.468,.117);
  vec3 cream=vec3(1.,.831,.433);
  vec3 ice=vec3(.214,.901,1.);
  float sparkle=.23+.77*pow(max(0.,sin(q.x*12.14+q.y*6.-time*3.8)),7.);
  vec3 surface=patina.rgb;
  vec3 night=mix(vec3(.226,.256,.493),vec3(.985,.752,.557),.436+.39*sun);
  vec3 col=surface*night;
  float wash=.33+.64*max(n.y,0.)+.12*sun;
  float starfield=grit(q*vec2(3.418,6.23));
  col+=surface*(.077*chalk+.087*soft+.071*mortar);
  float ring=flash(time-chime,.514)*(1.-.61*low);
  float wave=reply(time,local.x);
  float edge=pow(rim,3.);
  float glaze=.084*(sun+.54)+.17*edge*back;
  float glow=flash(dt,.207)*(.731+.269*chalk)*(1.-.67*low);
  if(tag==1){
    col*=.867;
    col+=vec3(.108,.092,.044)*pow(max(0.,cos(13.*local.x-7.*local.z)),2.);
    col+=vec3(.198,.101,.047)*wash*smoothstep(-.09,.469,soft+chalk*.23);
    col+=cream*glaze*.65;
    col+=vec3(.17,.187,.47)*back;
    col+=ring*cream*(.19+.24*sun);
  }else if(tag==2){
    col+=glaze*cream;
    col+=cream*(.238+.296*pow(max(0.,sun),6.)+.173*edge+ring*.64);
  }else if(tag==3){
    col+=surface*(.127+.122*back+.079*chalk+max(0.,sun)*.13);
    col+=vec3(.048,.161,.32)*back;
    col+=.204*edge*ice;
  }else if(tag==4){
    col+=vec3(.076,.208,.392);
  }else if(tag==5){
    col=mix(copper,cream,smoothstep(-.127,.697,sun+.43*soft+.081*chalk));
    col*=.963+.153*step(.1,chime)+.149*sparkle+.981*ring+.227*wave;
  }else if(tag==6){
    col=surface*vec3(1.11,.975,.83)*(.86+.187*sin(21.*q.x-6.1*time));
  }else if(tag==7){
    vec3 blue=vec3(.094,.287,.461);
    float z=dot(n,normalize(vec3(.641,.23,.498)));
    float rock=.41+.413*z+.286*soft+.241*chalk+.151*mortar;
    float cut=smoothstep(.176,.594,starfield+mortar*.32);
    col=blue*rock+ice*(.058*edge+.019*chalk+.087*back+.079*wave+.034*cut);
    float fall=length(vec2(local.x+.848,local.z-1.42));
    col+=ice*.374*exp(-fall*2.7);
    col+=cream*(.028+.18*max(0.,n.y))*(.39+starfield*.549+wave*.61);
  }else if(tag==8){
    float stars=smoothstep(.22,.69,3.41*mortar-1.+chalk);
    float top=smoothstep(.061,.51,n.y);
    col=vec3(.023,.091,.169)+surface*(.118+(.672+.429*soft+.388*chalk)*top);
    col+=vec3(.776,.413,.146)*(.188+.67*stars)*wash;
    col+=ice*(.046+.181*stars)*edge;
  }else if(tag==9){
    col=ice*(1.3+.14*chalk);
  }
  col+=mix(ice,cream,.5+.5*soft)*glow*1.17;
  col+=(.06*wave+.023+.123*ring)*vec3(1.,.504,.18);
  float fog=1.-exp(-distance(world,cameraPosition)*.00232);
  gl_FragColor=vec4(mix(col,vec3(.181,.232,.423),fog),0.);
}`

export class Crown{
  private mesh:Mesh
  private flares:Sparks
  private host:Singer
  constructor(stage:Stage,singer:Singer,castle=palace()){
    this.host=singer
    this.mesh=new Mesh(castle,new ShaderMaterial({vertexShader,fragmentShader,
      uniforms:singer.uniforms,side:DoubleSide}))
    this.mesh.frustumCulled=false
    stage.scene.add(this.mesh)
    this.flares=new Sparks(stage,1390,true)
  }
  draw(t:number,low:boolean){
    const lights=this.flares
    const live=this.mesh.visible=lights.mesh.visible=t>40.46
    if(!live)return
    const k=low?.46:1
    for(const tower of towers){
      const {x,z,top,r,flash,lantern,appear}=tower
      const a=t-flash
      const note=a<0?0:Math.exp(-a*1.72)*k
      const p:Pt=[x,lantern,z+r*1.16]
      const lamp=birth(...p,tower)
      const u=smooth(lamp,lamp+.147,t)
      const tip:Pt=[x,top,z]
      const v=smooth(appear,appear+.077,t)
      const ignition=t<appear?0:k*Math.exp(-4.52*(t-appear))
      const light=this.host.swim.at(p),spire=this.host.swim.at(tip)
      lights.dot(light,12*r,candle,u*(.239+.573*note),aura)
      lights.dot(light,6.7*r,milk,u*(.162+.284*note),coreLight)
      lights.dot(light,18.5*r,milk,u*(.063+.294*note),star,t*.066)
      lights.dot(spire,1.013+note*.87+ignition*1.64,candle,v*.42+.887*note+1.04*ignition,star,.075*t+.1*x)
      lights.dot(spire,1.74+note*1.93+ignition*1.35,candle,v*.139+.404*note+ignition*.366,aura)
      if(t<40.83||t>appear+.48)continue
      const begin=birth(x,1.333,z,tower)
      for(let i=0;i<246;i++){
        const seed=i*14.37+top*7.39
        const u=rand(seed)
        const delay=t-begin-u*(appear-begin)
        if(delay<-.6||delay>.47)continue
        const alpha=smooth(-.59,-.02,delay)*(1-smooth(.016,.436,delay))
        const spin=TAU*rand(seed+24.7)+delay*4.84
        const follow=Math.min(0,delay)
        const width=(1.08+.22*rand(seed*3.56)+4.11*follow*follow)*(1-smooth(.52,1,u))*r
        const py=1.333+(top-1.333)*u-.772*follow*follow
        const spark=this.host.swim.at([x+Math.cos(spin)*width,py,z+Math.sin(spin)*width])
        lights.dot(spark,.051+.157*rand(8.43+seed)**2,milk,.721*k*alpha,coreLight)
      }
    }
    lights.done()
  }
}
