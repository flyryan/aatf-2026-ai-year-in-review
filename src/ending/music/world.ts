import * as T from 'three'
import type {C} from '../../overture/paint.ts'
import type {Kit,Step} from '../station.ts'
import {oval,paint,spot,tint,type} from '../../overture/paint.ts'
import {lettered} from '../../overture/stream.ts'
import {rail as rails} from '../../june/train.ts'
import {tone} from '../world/glsl.ts'
import {base,f} from '../swirl/glsl.ts'
import {glowing} from '../swirl/lights.ts'
import {S,coachesBehind,cues,drift,pace,rail,speed,staff,track,water} from './place.ts'
import {pano} from './grains.ts'

// July, painted: every plane of it stands at its own distance. The paintings
// are the film's own, the wheels, rods, rails, bridge, water and light are
// drawn here.
type U=Record<string,T.IUniform>
const sheet=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')!}
export interface Art{engine:T.Texture,coach:T.Texture,town:T.Texture,sky:T.Texture,wheel:T.Texture,rod:T.Texture,bay:T.Texture,ties:T.Texture}
// Everything painted, on the graphics card strip by strip. `sent` holds what is
// there so far: whoever stops in the middle can give it back.
export function* paintings(kit:Kit,sent:T.Texture[],engine:HTMLImageElement,coach:HTMLImageElement,town:HTMLImageElement,sky:HTMLImageElement):Generator<Step,Art>{
  const o={color:T.NoColorSpace},r=kit.renderer,g=r.getContext() as WebGL2RenderingContext
  let typed=false;lettered(['bold 25px Newsreader']).finally(()=>{typed=true})
  while(!typed)yield 'wait'
  const bind=(t:T.Texture)=>r.state.bindTexture(g.TEXTURE_2D,(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture)
  // The bridge and the track go on for ever.
  const endless=(t:T.Texture)=>{bind(t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);t.wrapS=T.RepeatWrapping;return t}
  function* send(image:HTMLImageElement|HTMLCanvasElement){const t=yield* kit.send(image,o);sent.push(t);return t}
  const e=yield* send(engine),W=engine.naturalWidth,H=engine.naturalHeight,k=W/555
  let there=false;engine.decode().catch(()=>{}).then(()=>{there=true});while(!there)yield 'wait'
  // Only two places of the engine are painted over: its name plate, and the
  // hubs behind its wheels. In units of the drawing: left, top, right, bottom.
  for(const [x0,y0,x1,y1] of [[160,84,328,117],[163,151,339,204]]){
    const x=Math.floor(x0*k),y=Math.floor(y0*k),w=Math.min(W,Math.ceil(x1*k))-x,h=Math.min(H,Math.ceil(y1*k))-y,c=sheet(w,h)
    c.drawImage(engine,x,y,w,h,0,0,w,h);c.translate(-x,-y);engineArt(c,W);yield 'work'
    let piece:ImageBitmap|undefined,failed:unknown
    createImageBitmap(c.canvas,{imageOrientation:'flipY',premultiplyAlpha:'none'}).then(b=>{piece=b},b=>{failed=b??Error('piece')})
    while(!piece){if(failed)throw failed;yield 'wait'}
    bind(e)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
    g.texSubImage2D(g.TEXTURE_2D,0,x,H-y-h,w,h,g.RGBA,g.UNSIGNED_BYTE,piece);piece.close();yield 'work'
  }
  bind(e);g.generateMipmap(g.TEXTURE_2D);yield 'work'
  const c=yield* send(coach),t=yield* send(town),m=yield* send(sky)
  const wheel=wheelArt();yield 'work';const rod=rodArt();yield 'work';const bay=bayArt();yield 'work';const ties=trackArt();yield 'work'
  return {engine:e,coach:c,town:t,sky:m,wheel:yield* send(wheel),rod:yield* send(rod),bay:endless(yield* send(bay)),ties:endless(yield* send(ties))}
}
// ---- drawn once
function wheelArt(){
  const c=sheet(256,256);c.translate(128,128);c.scale(4.9,4.9)
  const ink='#191721',bevel=['#593220','#be8951','#fce5a9','#bd8953','#714124','#33212a']
  oval(c,0,0,23.45,23.8,'#231d1b',0,1.7,'#b98f5c')
  for(let i=0;i<10;i++){c.save();c.rotate(i*Math.PI/5)
    paint(c,'M-2 -3L-1.55 -22Q-.25 -24 1.55 -22L2 -3Z','#8a6442',.8,'#231b17');paint(c,'M-.98 -21L-1.27 -5',null,.93,'#e4c58a');c.restore()}
  paint(c,'M-20 -10A22.3 22.3 0 0 0 -20 10L-11 6V-6Z','#80634a',1.05,ink)
  oval(c,0,0,7.6,7.6,tint(c,0,-7,0,7,...bevel),0,1.1,ink);oval(c,0,0,3.5,3.5,'#473a2e')
  return c.canvas
}
function rodArt(){
  const c=sheet(512,64);c.translate(16,32);c.scale(480/122.2,480/122.2);c.lineCap='round'
  paint(c,'M0 0H122.2',null,6.9,'#241b1a');paint(c,'M0 0H122.2',null,4.5,'#ac875e');paint(c,'M0 -1.16H122.2',null,1.5,'#fff1cb')
  for(const x of [0,61,122.2]){oval(c,x,0,4.4,4.4,'#bd9250',0,1.1,'#231716');oval(c,x,0,2.3,2.3,'#523c31')}
  return c.canvas
}
// Where Georgia is missing, as on Android, the film's own serif stands in.
const plate='bold Georgia, Newsreader, serif'
function engineArt(c:CanvasRenderingContext2D,wide:number){
  c.scale(wide/555,wide/555)
  for(const x of [189.9,250.9,312.1])oval(c,x,177.45,23.8,24.3,'#16131a')
  paint(c,'M170 87H322Q324 112 316 114H162Z',tint(c,0,86,0,113,'#0b2933','#21505b','#0c2c31'),1.17,'#a88352')
  type(c,'Fable 5',243,108.9,24.8,'#382b22',plate,'center');type(c,'Fable 5',243,107.45,24.8,'#ffe4a1',plate,'center')
  for(const x of [175,311])oval(c,x,100,2.05,2.05,'#ffdf9d')
}
// 423 units of track. The film lays nine sleepers on them, 47 apart. In a
// thirtieth of a second the train does 18, and that is so near to half a gap that
// the eye may take the next sleeper for the last one and see the track run after
// the train. So six of the film's sleepers lie here, half a gap further apart:
// row by row, each with the bare track beside it drawn out.
const apart=47,wider=70.5
function trackArt(){
  const k=3,film=sheet(423*k,100*k),c=sheet(423*k,100*k)
  film.scale(k,k);film.translate(0,43);rails(film as C,0,423,0,false)
  const put=(from:number,wide:number,y:number,to:number,out:number)=>{for(const n of [-423,0,423])if(to+n<423&&to+n+out>0){
    // Nothing is drawn across the seam: both ends of the sheet are the same place.
    const cut=Math.max(0,-(to+n)),over=Math.max(0,to+n+out-423),part=wide/out
    c.drawImage(film.canvas,(from+cut*part)*k,y,Math.max(.01,(out-cut-over)*part*k),1,(to+n+cut)*k,y,(out-cut-over)*k,1)
  }}
  for(let y=0;y<100*k;y++){
    const lean=.94*(y/k-43)
    for(let i=0;i<423/wider;i++){
      // A sleeper from the middle of the sheet, never one that is cut off
      const from=apart*(3+i%4)-lean,to=wider*i-lean
      put(from-14,38,y,to-14,38);put(from+26,2,y,to+23.9,wider-37.8)
    }
  }
  return c.canvas
}
// One bay of the viaduct, 372 by 190 units, open under its arch.
function bayArt(){
  const k=3,c=sheet(372*k,190*k);c.scale(k,k)
  const body='M0 0H372V190H290V108Q288 42 186 40Q84 42 82 108V190H0Z'
  paint(c,body,tint(c,0,0,0,190,'#5a3d3c','#54404a','#3a2f45','#262338'),0)
  c.save();c.clip(new Path2D(body))
  // Courses of stone
  for(let y=14,r=0;y<190;y+=11,r++){
    c.fillStyle='#1b172a55';c.fillRect(0,y,372,1.3)
    for(let x=(r%2)*13-6;x<372;x+=26){c.fillStyle='#1b172a4a';c.fillRect(x,y,1.2,11);const n=Math.abs(Math.sin(x*12.9+r*78.2)*43758.5)%1;if(n>.72){c.fillStyle=n>.86?'#c48a6420':'#0d0c1c30';c.fillRect(x+1,y+1,25,10)}}
  }
  const soffit=c.createLinearGradient(0,40,0,120);soffit.addColorStop(0,'#0b0b18cc');soffit.addColorStop(1,'#0b0b1800')
  c.strokeStyle=soffit;c.lineWidth=16;c.stroke(new Path2D('M82 190V108Q84 42 186 40Q288 42 290 108V190'))
  c.restore()
  // Ring of the arch, with its lit edge
  paint(c,'M82 190V108Q84 42 186 40Q288 42 290 108V190',null,6.5,'#1d1a2c')
  paint(c,'M78 190V107Q80 38 186 36Q292 38 294 107V190',null,2.6,'#b98a6a')
  for(let i=1;i<14;i++){const a=Math.PI*i/14,x=186-105*Math.cos(a),y=108-70*Math.sin(a);paint(c,`M${x} ${y}L${186-116*Math.cos(a)} ${108-79*Math.sin(a)}`,null,1.4,'#2a2337')}
  paint(c,'M174 30H198L193 45H179Z','#7b5a4c',1.6,'#191728')
  c.fillStyle=tint(c,0,0,0,13,'#c29a78','#8a6656','#4a3640','#231d30');c.fillRect(0,0,372,12)
  for(let i=0;i<5;i++)oval(c,37.2+74.4*i,20,2.6,2.6,'#a3866e',0,1.2,'#1d1a2c')
  // Lamp under the keystone
  spot(c,186,60,30,26,'#ffcf7a90','#ff9a2e30','#ff7a0000')
  oval(c,186,50,2.6,3.4,'#fff0bd')
  return c.canvas
}
// ---- planes
// `nose` is where the engine is in the picture, `travel` how far it has run, in
// units of the drawing, and `gone` how far the ground has gone by, in metres.
// What stands on the ground at u.x is what the train reaches after u.x more.
const plane=`
uniform float time,nose,travel,flip;
varying vec2 at;
varying vec3 seen;
vec3 stand(vec2 u,float z){
  vec3 p=vec3(nose+${f(S)}*u.x,${f(rail)}-${f(S)}*u.y,z);
  if(flip>.5)p.y=${f(2*water)}-p.y;
  return p;
}
void put(vec3 p){seen=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`
// What the water does to everything that stands above it
const wet=`
uniform float time,flip,power,sun,dusk;
varying vec2 at;
varying vec3 seen;
vec2 rippled(vec2 uv,float amount){
  if(flip<.5)return uv;
  float deep=${f(water)}-seen.y;
  float w=sin(seen.y*13.+time*2.6+sin(seen.x*1.3+time)*1.6)*.55+sin(seen.y*31.-time*4.1+seen.x*2.)*.45;
  return uv+vec2(w*amount*(.35+.25*deep),0.);
}
vec4 finish(vec3 c,float a){
  if(flip>.5){
    float deep=${f(water)}-seen.y;
    c=mix(c,vec3(.07,.10,.20),.30)*.62;a*=(1.-smoothstep(1.2,7.2,deep))*(.78+.22*sin(seen.y*17.+time*3.))*smoothstep(0.,.35,dusk);
  }
  return vec4(light(c)*power,a);
}`
const day=`
// Evening light from behind and above, warm from the west (the right)
vec3 lit(vec3 c,float up){
  vec3 cool=c*vec3(.74,.82,1.02),warm=c*vec3(1.16,1.02,.86);
  return mix(cool,warm,sun)*(1.+.10*sun*up);
}`
// What the ground does while the shutter is open: it runs a little to the left,
// as far as it does in a fortieth of a second.
const shutter=`
uniform float haste;
vec4 passing(sampler2D map,vec2 uv,float wide){
  vec4 s=vec4(0.);for(int i=0;i<6;i++)s+=texture2D(map,uv+vec2((float(i)-2.5)*haste*${f(speed/40/6)}/wide,0.));
  return s/6.;
}`
// The painting goes on as its own mirror image.
const mirrored='float across(float x){float k=mod(x/1000.,2.);return clamp(k>1.?2.-k:k,.002,.998);}'
// The river after the sun, with a last shine far out. The dark houses and the bridge lie in it,
// each below its own waterline, and their windows, broken by the waves: art/ending/music/skyline.py.
const dark=`
vec3 late_(vec3 c,vec3 river,float look,float tip){
  float low=smoothstep(0.,.16,-look);
  // Along the quays the picture's colours bleed a little.
  river=max(vec3(0.),river*1.15-.15);
  c*=mix(vec3(.30,.20,.22),vec3(.055,.065,.11),low);
  return c*mix(.55,1.20,river.r)+vec3(1.,.62,.26)*river.b*mix(.60,.27,low)*(.55+.9*smoothstep(-.2,.35,tip));
}`
export function world(uniforms:U,art:Art){
  const made:{dispose():void}[]=[],keep=<X extends {dispose():void}>(x:X)=>{made.push(x);return x}
  const group=new T.Group()
  const {wheel,rod,bay,ties}=art
  const quad=keep(new T.PlaneGeometry(2,2))
  const make=(g:T.BufferGeometry,vertexShader:string,fragmentShader:string,order:number,more:U={},flip=0,blending:T.Blending=T.NormalBlending)=>{
    const m=keep(new T.ShaderMaterial({uniforms:{...uniforms,...more,flip:{value:flip}},vertexShader,fragmentShader,transparent:true,depthWrite:order>=3&&!flip&&blending===T.NormalBlending,depthTest:!flip,side:T.DoubleSide,blending}))
    const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=order;mesh.layers.set(order>6.1&&!flip||order===31?0:1);group.add(mesh)
    return mesh
  }
  // Sky and far bank
  const evening=[make(quad,`uniform float away;varying vec3 seen,eye_;void main(){seen=vec3(position.x*170.+9.,position.y*62.+${f(water)}+62.,away);eye_=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(seen,1.);}`,
  base+tone+`
uniform sampler2D town,sky;uniform float time,power,rise,down,gone,leave;varying vec3 seen,eye_;
${mirrored}${dark}
void main(){
  vec2 p=vec2((seen.x-9.)/${f(pano.unit)}+500.,${f(pano.bank)}-(seen.y-${f(water)})/${f(pano.unit)});
  p.x+=gone*${f(drift/pace)};
  vec2 uv=vec2(across(p.x),1.-max(p.y,3.)/428.57);
  vec3 c=texture2D(town,uv).rgb;
  // 1 in the sky, 0 on houses and bridges
  vec3 river=texture2D(sky,uv).rgb,painted=c;
  float open=p.y<3.?1.:p.y<226.?river.r:0.,wet=p.y<226.?0.:river.g;
  // A lit window is brighter than the wall around it.
  float lit=0.;
  if(down>0.&&open<1.&&p.y>3.)lit=smoothstep(.15,.33,c.r-min(textureLod(town,uv,4.6).r,textureLod(town,uv,5.8).r))*smoothstep(.10,.30,c.r-c.b)*smoothstep(.45,.70,c.r)*(1.-open);
  // Above the painting the same evening goes on.
  float above=smoothstep(30.,-30.,p.y);
  if(above>0.){
    vec3 high=mix(vec3(.105,.135,.285),vec3(.035,.060,.150),smoothstep(0.,-330.,p.y));
    float cl=fbm(vec2(p.x*.006+time*.012,p.y*.016))-.42;
    high+=vec3(.20,.13,.22)*max(0.,cl)*smoothstep(-300.,0.,p.y);
    vec2 g=floor(vec2(p.x,p.y)*.8);float star=step(.9965,hash2(g+7.));
    high+=star*(.4+.6*sin(time*2.+hash2(g)*40.))*.55;
    c=mix(c,high,above);
  }
  // Night first, then the light comes up from the west.
  vec3 night=c*vec3(.42,.52,.82);
  // The top of the sky stays deep, so that the lights of the notes can shine.
  c=mix(night,c*mix(vec3(1.05,.98,.95),vec3(.66,.66,.80),smoothstep(200.,20.,p.y)),rise);
  vec2 w=vec2((p.x-600.)/420.,(p.y-215.)/120.);
  c+=vec3(1.,.52,.22)*exp(-dot(w,w)*1.6)*.42*rise*(1.-.55*down);
  // The sun goes down behind the far bridge. The sky keeps its light at the
  // horizon longest, and the houses stand dark before it.
  float high_=clamp((${f(pano.bank)}-p.y)/${f(pano.bank)},0.,1.5);
  vec3 late=c*mix(vec3(.84,.64,.62),vec3(.22,.29,.46),smoothstep(.02,.66,high_));
  c=mix(c,late,down*open);
  vec2 s=vec2(p.x-603.,p.y-mix(196.,262.,ease(0.,.62,down)));
  float r=length(s),disc=1.-smoothstep(11.,12.6,r);
  c+=open*rise*(vec3(1.,.80,.50)*disc*.85+vec3(1.,.46,.16)*(.34*exp(-r*.045)+.20*exp(-abs(s.y)*.07-abs(s.x)*.012)))*(1.-smoothstep(.55,.95,down));
  // Where the painter lit a window it stays lit as its house grows dark, until the
  // new city puts on its own.
  // Between the quays and the horizon it is water already, and grows dark as the river does.
  if(down>0.){
    vec3 dim=c*vec3(.055,.055,.075)+vec3(.010,.014,.030)+vec3(1.,.62,.26)*lit*.55;
    if(wet>0.)dim=mix(dim,late_(painted*mix(vec3(.42,.52,.82),vec3(1.08,.98,.93),rise)*1.03,river,normalize(seen-eye_).y,0.),wet);
    c=mix(c,dim,down*(1.-open));
  }
  // Searchlights over the stadium
  if(down<1.&&p.y<206.)for(int i=0;i<4;i++){
    float k=float(i),a=-1.57+.50*sin(time*(.5+.13*k)+k*1.9)+(k-1.5)*.20;
    vec2 q=p-vec2(700.+30.*k,206.);
    float l=dot(q,vec2(cos(a),sin(a))),s=abs(dot(q,vec2(-sin(a),cos(a))));
    c+=vec3(1.,.86,.62)*step(0.,l)*exp(-s*s/((2.5+l*.055)*(2.5+l*.055)))*exp(-l*.0062)*.26*(.35+.65*rise)*smoothstep(0.,14.,l)*(1.-down);
  }
  // Town lights breathe.
  float hot=smoothstep(.70,.95,c.r)*smoothstep(203.,212.,p.y)*step(p.y,246.);
  if(hot*(1.-down)>0.)c+=c*hot*(1.-down)*.5*(noise2(vec2(p.x*.7+time*1.3,p.y*.8-time))-.35);
  gl_FragColor=vec4(light(c)*power,leave);
}`,2.5,{town:{value:art.town},sky:{value:art.sky}}),
  // Water: the evening in it, broken by waves, and the light of the train
  make(keep(new T.PlaneGeometry(1,1,1,1)),`uniform float away;varying vec3 seen,eye_;void main(){seen=vec3(position.x*360.,${f(water)},mix(away,40.,uv.y));vec4 q=modelViewMatrix*vec4(seen,1.);eye_=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*q;}`,
  base+tone+`
uniform sampler2D town,sky;uniform float time,power,sun,rise,down,nose,leave,gone,away;varying vec3 seen,eye_;
${mirrored}${dark}
void main(){
  vec3 ray=normalize(seen-eye_);float d=length(seen-eye_);
  // The river goes by as fast as the bridge does.
  vec2 w=vec2(seen.x+gone,seen.z);
  // Waves as a painter sets them: long flat strokes, each one tipped to
  // another height of the sky.
  float a=noise2(vec2(w.x*.20+time*.2,w.y*1.3-time*.35)),b=noise2(vec2(w.x*.5-time*.25,w.y*3.4+time*.5)),e=noise2(vec2(w.x*1.3+time*.5,w.y*8.5-time*.8));
  // Right below us it lies calmer.
  float calm=mix(1.,.42,smoothstep(.10,.45,-ray.y));
  float near=1./(1.+d*.022);
  float tip=(a-.5)*.75+(b-.5)*.75*near+(e-.5)*.45*near*near;
  vec3 r=normalize(vec3(ray.x+(b-.5)*.06,abs(ray.y)*.27+.02+tip*.13*calm,ray.z));
  float k=(away-seen.z)/min(r.z,-.05);
  vec3 hit=seen+r*k;
  vec2 p=vec2((hit.x-9.)/${f(pano.unit)}+500.+gone*${f(drift/pace)},${f(pano.bank)}-max(0.,hit.y-${f(water)})/${f(pano.unit)});
  vec3 c=texture2D(town,vec2(across(p.x),1.-clamp(p.y,3.,${f(pano.bank)})/428.57)).rgb;
  c=mix(c,vec3(.105,.135,.285)*.8,smoothstep(20.,-160.,p.y));
  c=mix(c*vec3(.42,.52,.82),c*vec3(1.05,.98,.95),rise);
  float graze=pow(1.-clamp(-ray.y,0.,1.),3.);
  c=mix(vec3(.045,.070,.150),c,.42+.55*graze);
  c*=.80+.42*smoothstep(-.35,.5,tip);
  // As far as the bridge it is the river of the painting, and it moves.
  vec3 on=eye_+ray*((away-eye_.z)/min(-.05,ray.z));
  float row=max(0.,(${f(water)}-on.y)/${f(pano.unit)});
  vec2 u=vec2((on.x-9.)/${f(pano.unit)}+500.+gone*${f(drift/pace)}+(b-.5)*row*.16,${f(pano.bank)}+row+((a-.5)*.9+(b-.5)*.6)*min(9.,row*.35));
  vec3 painted=texture2D(town,vec2(across(u.x),1.-clamp(u.y,${f(pano.bank)},424.)/428.57)).rgb;
  painted*=mix(vec3(.42,.52,.82),vec3(1.08,.98,.93),rise)*(.86+.34*smoothstep(-.3,.4,tip));
  c=mix(c,painted,1.-smoothstep(66.,128.,row));
  // After the sun it lies dark, with a last shine far out.
  if(down>0.)c=mix(c,late_(c,textureLod(sky,vec2(across(u.x),1.-clamp(u.y,${f(pano.bank)},424.)/428.57),0.).rgb,ray.y,tip),down);
  // Sun on the crests, under the stadium and towards us
  float off1=(seen.x-16.+.16*(seen.z+11.))/(9.+.25*max(0.,-seen.z)),way=exp(-off1*off1);
  float crest=smoothstep(.66,.86,e*.55+b*.55);
  c+=vec3(1.,.70,.38)*crest*(.05+.60*sun*way)*(.4+.6*near);
  // Under the bridge it is dark, and along the train it is gold.
  float off2=(seen.z-${f(track+2.2)})/2.6,by=exp(-off2*off2);
  c=mix(c,c*.40+vec3(.52,.30,.10)*(.35+.9*smoothstep(.45,.75,b)),by*.66*smoothstep(nose+3.,nose-3.,seen.x));
  gl_FragColor=vec4(light(c)*power,leave);
}`,2.6,{town:{value:art.town},sky:{value:art.sky}})]
  // Behind everything of its own, and at the end in front of the next station's city,
  // over which this picture goes out as a whole.
  for(const m of evening)m.material.depthTest=false
  for(const flip of [1,0]){
    const o=flip?3:6
    // Viaduct
    make(quad,plane+`void main(){vec2 u=vec2(position.x*4600.,mix(190.,0.,uv.y)-8.);at=vec2((u.x+travel)/372.,uv.y);put(stand(u+vec2(0.,8.+${f(Math.round((rail-water)/S-190+0))}*0.+0.)+vec2(0.,0.),${f(track+.35)}));}`,
    base+tone+wet+day+shutter+`uniform sampler2D map;uniform float drumA,drumB;void main(){
      vec2 uv=rippled(at,.006);vec4 s=passing(map,uv,372.);if(s.a<.02)discard;
      vec3 c=lit(s.rgb,at.y)*.92;
      float lamp=exp(-dot((vec2(fract(at.x),at.y)-vec2(.5,.70))*vec2(4.6,3.2),(vec2(fract(at.x),at.y)-vec2(.5,.70))*vec2(4.6,3.2)));
      // The hard cut is a flash already: the drums reach the lamps a little later.
      c+=vec3(1.,.62,.24)*lamp*(.10+mix(.45,1.15,ease(${f(cues.third+.9)},${f(cues.third+2.2)},time))*max(drumA,.8*drumB));
      gl_FragColor=finish(c*dusk,s.a*smoothstep(0.,.15,dusk));}`,o,{map:{value:bay}},flip)
    make(quad,plane+`void main(){vec2 u=vec2(position.x*4600.,mix(57.,-43.,uv.y));at=vec2((u.x+travel)/423.,uv.y);put(stand(u,${f(track-.05)}));}`,
    base+tone+wet+day+shutter+`uniform sampler2D map;void main(){vec4 s=passing(map,rippled(at,.006),423.);gl_FragColor=finish(lit(s.rgb,1.)*dusk,smoothstep(0.,.15,dusk));}`,o+.1,{map:{value:ties}},flip)
    // Coaches, and their windows answer to the music
    const coach=new T.InstancedBufferGeometry();coach.index=quad.index;coach.setAttribute('position',quad.getAttribute('position'));coach.setAttribute('uv',quad.getAttribute('uv'))
    coach.setAttribute('number',new T.InstancedBufferAttribute(Float32Array.from({length:coachesBehind},(_,i)=>i+1),1));coach.instanceCount=coachesBehind;keep(coach)
    make(coach,plane+`attribute float number;varying float which;void main(){at=uv;which=number-1.;
      float rock=1.1*sin(time*9.+number*2.1)*.5;
      put(stand(vec2(-519.*number+12.-527.+uv.x*555.,-180.5+(1.-uv.y)*237.86+rock),${f(track)}));}`,
    base+tone+wet+day+`uniform sampler2D map;uniform float row[50];varying float which;
      // Ten windows in a coach: low notes behind, high notes in front.
      void main(){
        vec2 uv=rippled(at,.008);vec4 s=texture2D(map,uv);if(s.a<.02)discard;
        vec3 c=lit(s.rgb,at.y);
        vec2 u=vec2(uv.x*1400.,(1.-uv.y)*600.);
        float n=floor((u.x-200.)/110.6+.18);
        vec2 mid=vec2(n<.5?215.:n>8.5?1185.:312.+111.*(n-1.),278.),half1=vec2(n<.5||n>8.5?20.:36.,30.);
        vec2 q=abs(u-mid)-half1;
        float pane=(1.-smoothstep(-1.,5.,max(q.x,q.y)))*step(-.5,n)*step(n,9.5);
        int i=int(which+.5)*10+int(clamp(n,0.,9.));
        float on=row[i];
        c=mix(c,s.rgb*vec3(1.,.90,.70)*(.20+1.55*on)+vec3(1.,.72,.34)*.42*on*on,pane);
        c+=vec3(1.,.58,.20)*.17*on*exp(-max(0.,max(q.x,q.y))*.035)*(1.-pane)*s.a*step(-1.,n)*step(n,10.);
        gl_FragColor=finish(c,s.a);}`,o+.2,{map:{value:art.coach}},flip)
    make(quad,plane+`void main(){at=uv;put(stand(vec2(-527.5+uv.x*555.,-208.+(1.-uv.y)*237.86+.6*sin(time*9.)),${f(track+.01)}));}`,
    base+tone+wet+day+`uniform sampler2D map;void main(){vec4 s=texture2D(map,rippled(at,.008));if(s.a<.02)discard;gl_FragColor=finish(lit(s.rgb,at.y)*1.06,s.a);}`,o+.3,{map:{value:art.engine}},flip)
    const wheels=new T.InstancedBufferGeometry();wheels.index=quad.index;wheels.setAttribute('position',quad.getAttribute('position'));wheels.setAttribute('uv',quad.getAttribute('uv'))
    wheels.setAttribute('number',new T.InstancedBufferAttribute(new Float32Array([189.9,250.9,312.1]),1));wheels.instanceCount=3;keep(wheels)
    make(wheels,plane+`attribute float number;void main(){at=uv;float a=travel/30.45;vec2 v=position.xy*vec2(1.,-1.)*26.1;v=vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));put(stand(vec2(number-527.5,177.45-208.)+v,${f(track+.02)}));}`,
    base+tone+wet+day+`uniform sampler2D map;uniform float drumA;void main(){
      // Ten spokes, and nearly one gap further with every picture of a film: sharp
      // ones would seem to turn backwards. While the shutter is open they become a
      // haze, as they do for the eye, and the counterweight shows the way round.
      vec4 s=vec4(0.);for(int i=0;i<12;i++){float a=(float(i)-5.5)*${f(speed/30.45/28/12)};vec2 v=at-.5;s+=texture2D(map,.5+vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a)))/12.;}if(s.a<.02)discard;gl_FragColor=finish(lit(s.rgb,1.)*(1.+.8*drumA),s.a);}`,o+.4,{map:{value:wheel}},flip)
    make(quad,plane+`void main(){at=uv;float a=travel/30.45;put(stand(vec2(189.9-527.5-4.07+uv.x*130.3,177.45-208.+(uv.y-.5)*-16.3)+15.1*vec2(cos(a),sin(a)),${f(track+.03)}));}`,
    base+tone+wet+day+`uniform sampler2D map;void main(){vec4 s=texture2D(map,at);if(s.a<.02)discard;gl_FragColor=finish(lit(s.rgb,1.),s.a);}`,o+.5,{map:{value:rod}},flip)
  }
  // Head lamp and its beam
  make(quad,plane+`void main(){at=position.xy;put(stand(vec2(-33.+at.x*230.,-113.-at.y*230.),${f(track+.06)}));}`,
  tone+`uniform float power,time,drumA;varying vec2 at;void main(){float r=length(at);float c=exp(-r*7.5)*1.5+exp(-r*2.6)*.20*(1.-smoothstep(.6,1.,r));
    c+=.5*exp(-abs(at.y)*46.)*exp(-abs(at.x)*3.2)*(1.-smoothstep(.6,1.,abs(at.x)));
    gl_FragColor=vec4(light(min(vec3(1.),vec3(1.,.80,.46)*c*(1.+.35*drumA)))*power*1.3,1.);}`,30,{},0,T.AdditiveBlending)
  make(quad,plane+`void main(){at=vec2(uv.x,position.y);put(stand(vec2(-33.+uv.x*1500.,-113.+uv.x*74.-position.y*(9.+uv.x*250.)),${f(track+.05)}));}`,
  base+tone+`uniform float power,time;varying vec2 at;void main(){float s=1.-smoothstep(0.,1.,abs(at.y));float c=s*s*exp(-at.x*2.7)*(1.-smoothstep(.7,1.,at.x))*smoothstep(0.,.02,at.x)*(.75+.5*noise2(vec2(at.x*9.-time*2.4,at.y*3.)));
    gl_FragColor=vec4(light(vec3(1.,.78,.46)*c*.72)*power,1.);}`,29,{},0,T.AdditiveBlending)
  // The last coach carries a red lamp.
  make(quad,plane+`void main(){at=position.xy;put(stand(vec2(-527.5-${f(519*coachesBehind)}+4.+at.x*70.,-62.-at.y*70.),${f(track+.07)}));}`,
  tone+`uniform float power;varying vec2 at;void main(){float r=length(at);gl_FragColor=vec4(light(vec3(1.,.13,.06)*(exp(-r*9.)*1.6+exp(-r*3.)*.35*(1.-smoothstep(.6,1.,r))))*power*1.5,1.);}`,31,{},0,T.AdditiveBlending)
  return {group,evening,dispose(){for(const x of made)x.dispose();group.clear()}}
}
// Steam: it leaves over the bell, rolls back over the train and takes the
// colour of the lights beneath it.
export function steam(uniforms:U){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3])
  const n=90;g.setAttribute('number',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1));g.instanceCount=n
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:base+`
uniform float time,nose;attribute float number;varying vec2 at;varying float a,seed;
void main(){
  float life=3.6,k=number/${n}.,phase=time/life+k,age=fract(phase)*life;seed=hash(number+floor(phase)*7.);
  float p=age/life;
  vec3 c=vec3(nose-1.55-age*5.2+.3*sin(seed*30.+age),${f(rail)}+2.62+.95*sqrt(age)*(.55+.6*seed)+.12*sin(age*4.+seed*20.),${f(track-.12)}+(seed-.5)*.5);
  float r=.16+1.15*p;
  vec4 q=modelViewMatrix*vec4(c,1.);q.xy+=position.xy*r*vec2(1.35,1.);
  at=position.xy;a=smoothstep(0.,.05,p)*pow(1.-p,1.6);gl_Position=projectionMatrix*q;}`,
  fragmentShader:base+tone+`uniform float time,power,sun,dusk;varying vec2 at;varying float a,seed;
void main(){
  float r=length(at);if(r>1.)discard;
  float n=fbm(at*1.7+seed*40.+vec2(time*.35,0.));
  float d=smoothstep(1.,.15,r+(n-.45)*1.1)*a;
  vec3 c=mix(vec3(.42,.46,.60),vec3(1.,.80,.62),.30+.55*sun*smoothstep(-.6,.7,at.y+n-.4));
  c+=vec3(.5,.26,.08)*smoothstep(.3,-.9,at.y)*.6;
  gl_FragColor=vec4(light(c*(.25+.75*dusk))*power,d*.46*smoothstep(0.,.3,dusk));}`}))
  m.frustumCulled=false;m.renderOrder=5.5;m.layers.set(1)
  return m
}
// Poles beside the track, one for each bar: the bar lines of the score.
export function poles(uniforms:U,gap:number){
  const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(2,2)
  g.index=q.index;g.setAttribute('position',q.getAttribute('position'));g.setAttribute('uv',q.getAttribute('uv'))
  g.setAttribute('number',new T.InstancedBufferAttribute(Float32Array.from({length:9},(_,i)=>i-6),1));g.instanceCount=9
  const top=staff.low+4*staff.gap+.45
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:base+`
uniform float time,nose,start;attribute float number;varying vec2 at;
void main(){float x=nose-1.9+mod(start-time*${f(gap)}/bar_,${f(gap)})+number*${f(gap)};at=vec2(position.x*.75,mix(${f(rail)},${f(top)},uv.y));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x+at.x,at.y,${f(staff.z-.03)},1.);}`.replace('bar_',f(gap/(541.2*S))),
  fragmentShader:tone+`uniform float show,final,power,sun,dusk;varying vec2 at;
void main(){
  float aa=fwidth(at.x)*.7,w=.042;
  float post=1.-smoothstep(w-aa,w+aa,abs(at.x));float a=post,knob=0.;
  for(int i=0;i<5;i++){float y=${f(staff.low)}+${f(staff.gap)}*float(i);
    float arm=(1.-smoothstep(.020,.020+aa,abs(at.y-y+.05)))*step(abs(at.x),.20);
    vec2 k=(at-vec2(0.,y));float r=length(k*vec2(1.,.8));a=max(a,arm);knob=max(knob,1.-smoothstep(.05,.05+aa,r));}
  a=max(a,knob);if(a<.01)discard;
  vec3 drawn=vec3(1.,.84,.54)*.5*(step(abs(abs(at.x)-w*.8),.016)+knob);
  vec3 wood=mix(vec3(.055,.05,.085),vec3(.36,.22,.16),smoothstep(-.01,.04,at.x)*(.35+.65*sun))+knob*vec3(.35,.42,.40);
  gl_FragColor=vec4(light(mix(drawn,wood*dusk,final)),a*show*mix(.8,1.,final)*smoothstep(0.,.2,dusk));}`}))
  m.frustumCulled=false;m.renderOrder=5.2;m.layers.set(1)
  return m
}
