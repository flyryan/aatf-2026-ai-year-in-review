import {LinearFilter,LinearMipmapLinearFilter,Mesh,NoColorSpace,OrthographicCamera,PlaneGeometry,Scene,ShaderMaterial,Texture,Vector2,Vector3,Vector4,WebGLRenderTarget} from 'three'
import type {Kit,Step} from '../station.ts'
import {cues,ease,held,mix,pushed,sat,second} from './cues.ts'

// What the leaves show. Every leaf has a few dozen pictures of the same gesture and, for each, how far
// every part of it moves until the next (art/ending/lamp/cut.py): in between, the parts travel.
const early=[21.4,21.44,21.48,21.52,21.56,21.6,21.64,21.68,21.72,21.76,21.8,21.84,21.88,21.92,21.96]
const times=[...early,22,22.02,22.04,22.06,22.08,22.1,22.12,22.16,22.22,22.26,22.3,22.38,22.46,22.54,22.62,22.7,22.78]
const close=[21.8,21.82,21.84,21.86,21.88,21.9,21.92,21.94,21.96,21.98,22,22.01,22.02,22.03,22.04,22.05,22.06,22.08,22.1,22.12]
const place=(list:readonly number[],s:number)=>{let i=0;while(i<list.length-2&&s>=list[i+1])i++;const k=sat((s-list[i])/(list[i+1]-list[i]));return [i,i+1,k] as const}
// The eight single pictures of the study: each one stands for a beat at least.
const stands=[21.47,21.58,21.72,21.88,22.12,22.3,22.55]

const still=(t:number)=>stands.filter(s=>held(t)>=s-1e-4).length
const rules=/* glsl */`
vec3 tile(sampler2D s,vec4 g,vec2 q,float i){vec2 e=.5/g.zw;q=clamp(q,e,1.-e);vec2 at=(vec2(mod(i,g.x),floor(i/g.x+.001))+q)/g.xy;return texture2D(s,vec2(at.x,1.-at.y)).rgb;}
vec2 way(sampler2D s,vec4 g,vec2 q,float i){vec2 e=vec2(.02);q=clamp(q,e,1.-e);vec2 at=(vec2(mod(i,g.x),floor(i/g.x+.001))+q)/g.xy*vec2(1.,.5);
  return (vec2(texture2D(s,vec2(at.x,1.-at.y)).g,texture2D(s,vec2(at.x,.5-at.y)).g)*255.-128.)/4./g.zw;}
vec3 moving(sampler2D s,sampler2D m,vec4 g,vec2 q,vec3 at){vec2 f=way(m,g,q,at.x);return mix(tile(s,g,q-f*at.z,at.x),tile(s,g,q+f*(1.-at.z),at.y),at.z);}`
// Where a leaf's cut lies in the stored pictures: they go from 90 to 640 of 960 across.
const cut=(phone:boolean)=>phone?new Vector4(0,0,1,400/540):new Vector4(40/550,0,470/550,1)
// The foot of the lever on the leaf, in the close painting and in the whole one, and how much closer that is.
const foot=(phone:boolean)=>phone?{near:[116/990,398/720],far:[151.5/550,364.5/400],k:800/720*2}:{near:[80/626,398/720],far:[111.5/470,364.5/540],k:3}
export function painting(t:number,phone:boolean){
  const {near,far,k}=foot(phone),z=Math.exp(Math.log(k)*(1-ease(cues.widen[0]+.4,cues.widen[1]+.15,t))),u=(z-1)/(k-1)
  return {z,k,at:[mix(far[0],near[0],u),mix(far[1],near[1],u)] as const,near,far}
}
export type Sheet={art:Texture,way?:Texture,grid:Vector4}
export interface Shown{
  readonly maps:readonly Texture[]
  // Draws the leaves as they are at second t.
  draw(t:number):void
  // The pages of the light study as Blender made them.
  light():Sheet|undefined
  // Is there what this second shows? And one step towards it. `next`: what comes after it without motion. `all`: nothing is given back.
  whole(t:number,fresh?:boolean):boolean
  step(t:number,next:number,all?:boolean):Step|undefined
  dispose():void
}
// Every set of pictures is on the graphics card only while it is needed: seen from `from` until
// `to`, fetched `lead` seconds before. `films` leaves until 4.9, and only then the second
// leaf comes: together they would need more than anything else in the ending. And `year` comes from 27.8 on.
const until=27.4,past=63.6
type Id='study'|'figure'|'push'|'film'|'lever'|'hook'|'near'|'light'|'window'
export interface Need{id:Id,file:string,cols:number,rows:number,from:number,to:number,lead:number,moves?:string,fine?:boolean}
export const needs=(own:string):readonly Need[]=>[
  {id:'study',file:'study',cols:4,rows:2,from:-1.6,to:until,lead:20},
  {id:'figure',file:'figure',cols:8,rows:4,from:cues.figure-.3,to:until,lead:2.2,moves:'figure-moves'},
  {id:'push',file:'push-'+own,cols:6,rows:4,from:cues.painting-.3,to:cues.widen[0]+.6,lead:4,moves:'push-moves-'+own},
  {id:'film',file:'film',cols:8,rows:4,from:cues.film-.3,to:until,lead:6,moves:'film-moves'},
  {id:'lever',file:'lever',cols:4,rows:5,from:cues.film-.3,to:until,lead:6,moves:'lever-moves'},
  {id:'near',file:'hook-near',cols:1,rows:1,from:cues.widen[0]-.1,to:until,lead:6},
  {id:'hook',file:'hook',cols:8,rows:4,from:cues.widen[0]-.1,to:until,lead:6,moves:'hook-moves'},
  {id:'light',file:'light-'+own,cols:2,rows:3,from:cues.blender[0]-.1,to:cues.film2[1]+.1,lead:6,fine:true},
  {id:'window',file:'window-'+own,cols:4,rows:5,from:55.2,to:past,lead:12}
]
export function* shown(kit:Kit,phone:boolean):Generator<Step,Shown>{
  const own=phone?'phone':'wide',r=kit.renderer,scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,0,1),g=new PlaneGeometry(2,2),view=cut(phone)
  const sizes=phone?[[880,642],[880,642],[880,642],[1232,898]]:[[640,736],[640,736],[640,736],[1216,1398]]
  const targets=sizes.map(([w,h])=>{const o=new WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter,colorSpace:NoColorSpace});o.texture.anisotropy=8;return o})
  const make=(uniforms:Record<string,{value:unknown}>,main:string,names:string)=>new ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{cut:{value:view},...uniforms},
    vertexShader:'varying vec2 p;void main(){p=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 p;uniform vec4 cut;'+names+rules+'void main(){'+main+'}'})
  const V=()=>new Vector3(),none=null as Texture|null
  const u={art:{value:none},moves:{value:none},grid:{value:new Vector4(1,1,1,1)},at:{value:V()},tint:{value:new Vector3(1,1,1)}}
  const single=make(u,'gl_FragColor=vec4(tile(art,grid,cut.xy+p*cut.zw,at.x)*tint,1.);','uniform sampler2D art;uniform vec4 grid;uniform vec3 at,tint;')
  const moved=make(u,'gl_FragColor=vec4(moving(art,moves,grid,cut.xy+p*cut.zw,at)*tint,1.);','uniform sampler2D art,moves;uniform vec4 grid;uniform vec3 at,tint;')
  const three={push:{value:none},pushMoves:{value:none},hook:{value:none},hookMoves:{value:none},near:{value:none},gridP:{value:new Vector4(1,1,1,1)},gridH:{value:new Vector4(1,1,1,1)},atP:{value:V()},atH:{value:V()},
    foot:{value:new Vector4()},home:{value:new Vector2()},zoom:{value:new Vector2(1,1)},share:{value:new Vector2()},night:{value:0}}
  // The painting: at first close to the lever, where he pushes it away. Then, from the same point, all of him, and he pulls.
  const painted=make(three,`vec2 a=foot.xy+(p-home)*zoom.y/zoom.x,b=foot.zw+(p-home)/zoom.x,q=cut.xy+b*cut.zw;vec3 c=vec3(96.,106.,116.)/255.,wall=c;
    if(share.x<1.){vec2 in1=step(abs(a-.5),vec2(.5));c=mix(wall,moving(push,pushMoves,gridP,a,atP),in1.x*in1.y);}
    if(share.x>0.){vec3 d=share.y<1.?texture2D(near,vec2(q.x,1.-q.y)).rgb:wall;if(share.y>0.)d=mix(d,moving(hook,hookMoves,gridH,q,atH),share.y);
      // The second painting is painted over the first, from the lever to the right, with a gold edge.
      float g=p.x*.92+(1.-p.y)*.08+.010*sin(p.y*7.+1.),m=smoothstep(0.,.03,share.x*1.1-.03-g);c=mix(c,d,m)+vec3(.55,.36,.12)*m*(1.-m)*3.;}
    float plain=1.-smoothstep(.05,.15,length(c-wall));c*=mix(vec3(1.),mix(vec3(.62,.68,.80),vec3(.17,.23,.34),plain),night);gl_FragColor=vec4(c,1.);`,
    'uniform sampler2D push,pushMoves,hook,hookMoves,near;uniform vec4 gridP,gridH,foot;uniform vec3 atP,atH;uniform vec2 home,zoom,share;uniform float night;')
  const four={film:{value:none},filmMoves:{value:none},lever:{value:none},leverMoves:{value:none},gridF:{value:new Vector4(1,1,1,1)},gridL:{value:new Vector4(1,1,1,1)},atF:{value:V()},atL:{value:V()},sharp:{value:0}}
  // The film, and around the lever the same seconds of it once more, drawn twice as large.
  const filmed=make(four,`vec2 q=cut.xy+p*cut.zw;vec3 c=moving(film,filmMoves,gridF,q,atF);
    if(sharp>0.){vec2 l=(q-vec2(70./550.,265./540.))/vec2(288./550.,160./540.),e=smoothstep(vec2(0.),vec2(.09,.14),l)*smoothstep(vec2(0.),vec2(.09,.14),1.-l);float k=e.x*e.y*sharp;if(k>0.)c=mix(c,moving(lever,leverMoves,gridL,l,atL),k);}
    gl_FragColor=vec4(c,1.);`,'uniform sampler2D film,filmMoves,lever,leverMoves;uniform vec4 gridF,gridL;uniform vec3 atF,atL;uniform float sharp;')
  const last={art:{value:none},grid:{value:new Vector4(4,5,1,1)},at:{value:V()},part:{value:new Vector4(0,0,1,1)}}
  const windowed=make(last,'vec2 q=part.xy+p*part.zw;gl_FragColor=vec4(mix(tile(art,grid,q,at.x),tile(art,grid,q,at.y),at.z),1.);','uniform sampler2D art;uniform vec4 grid,part;uniform vec3 at;')
  const quad=new Mesh(g,single);quad.frustumCulled=false;scene.add(quad)
  const plan=needs(own),have=new Map<Id,Sheet>()
  let loading:{id:Id,run:Generator<Step,void>}|undefined
  const get=(name:string,fine=false)=>kit.texture('ending/lamp/'+name+'.avif',{color:NoColorSpace,mipmaps:fine,aniso:fine?8:1})
  // Whoever stops in the middle gives back what had come so far.
  function* load({id,file,cols,rows,moves,fine}:Need):Generator<Step,void>{
    const made:Texture[]=[];let done=false
    try{
      const art=yield* get(file,fine);made.push(art);const way=moves?yield* get(moves):undefined;if(way)made.push(way)
      const {width:w,height:h}=art.image as {width:number,height:number}
      have.set(id,{art,way,grid:new Vector4(cols,rows,w/cols,h/rows)});done=true
    }finally{if(!done)for(const t of made)t.dispose()}
  }
  const free=(id:Id)=>{
    if(loading?.id===id){loading.run.return();loading=undefined}
    const s=have.get(id);if(s){s.art.dispose();s.way?.dispose();have.delete(id)}
  }
  const paint=(i:number,m:ShaderMaterial)=>{quad.material=m;r.setRenderTarget(targets[i]);r.render(scene,camera)}
  const set=(o:{art:{value:unknown},moves:{value:unknown},grid:{value:Vector4}},s:Sheet)=>{o.art.value=s.art;o.moves.value=s.way??null;o.grid.value=s.grid}
  const own1:Shown={
    maps:targets.map(t=>t.texture),
    // Also what comes in the next second. After a jump what comes in the next three: one wait
    // there, and none right after it.
    whole:(t,fresh)=>plan.every(p=>t<p.from-(fresh?Math.min(p.lead,3):1)||t>=p.to||have.has(p.id)),
    step(t,after,all){
      const due=(p:Need)=>all||after>=p.from-p.lead&&t<p.to
      for(const p of plan)if(!due(p))free(p.id)
      const next=plan.find(p=>due(p)&&!have.has(p.id))
      if(!next)return
      if(loading?.id!==next.id){loading?.run.return();loading={id:next.id,run:load(next)}}
      const step=loading.run.next();if(step.done){loading=undefined;return 'work'}return step.value
    },
    light:()=>have.get('light'),
    draw(t){
      const was=r.getRenderTarget(),auto=r.autoClear;r.autoClear=false
      const [a,b,k]=place(times,second(t)),off=ease(cues.click,cues.click+.12,t)
      const study=have.get('study'),figure=have.get('figure'),film=have.get('film'),lever=have.get('lever'),outside=have.get('window')
      if(study){set(u,study);u.at.value.set(still(t),0,0);u.tint.value.setScalar(1);paint(0,single)}
      if(figure&&t>cues.figure-.3){set(u,figure);u.at.value.set(a,b,k);u.tint.value.set(mix(1,.20,off),mix(1,.27,off),mix(1,.42,off));paint(1,moved)}
      if(t>cues.painting-.3&&t<until){
        const push=have.get('push'),hook=have.get('hook'),near=have.get('near'),p=painting(t,phone),i=Math.min(22.999,pushed(t)),n=Math.floor(i),over=ease(cues.widen[0]-.05,cues.widen[0]+.55,t)
        if((push||over===1)&&(hook&&near||over===0)){
          three.push.value=push?.art??null;three.pushMoves.value=push?.way??null;if(push)three.gridP.value=push.grid
          three.hook.value=hook?.art??null;three.hookMoves.value=hook?.way??null;if(hook)three.gridH.value=hook.grid;three.near.value=near?.art??null
          three.atP.value.set(n,n+1,i-n);three.atH.value.set(a,b,k);three.foot.value.set(p.near[0],p.near[1],p.far[0],p.far[1]);three.home.value.set(...p.at);three.zoom.value.set(p.z,p.k)
          three.share.value.set(over,ease(cues.widen[1]-.1,cues.widen[1]+.15,t));three.night.value=off;paint(2,painted)
        }
      }
      if(film&&lever&&t>cues.film-.3){
        four.film.value=film.art;four.filmMoves.value=film.way!;four.gridF.value=film.grid;four.lever.value=lever.art;four.leverMoves.value=lever.way!;four.gridL.value=lever.grid
        four.atF.value.set(a,b,k);four.atL.value.set(...place(close,second(t)));four.sharp.value=ease(21.81,21.86,second(t))*(1-ease(22.10,22.12,second(t)));paint(3,filmed)
      }
      if(outside&&t>55.2){
        // The film's own window, from just after the burst, a little slower.
        const x=sat((t-cues.burst-2.6)/4.6)*18.999,n=Math.floor(x);last.art.value=outside.art;last.grid.value=outside.grid;last.at.value.set(n,n+1,x-n)
        if(phone)paint(3,windowed);else for(const i of [2,3]){last.part.value.set((i-2)/2,0,.5,1);paint(i,windowed)}
      }
      r.autoClear=auto;r.setRenderTarget(was)
    },
    dispose(){for(const p of plan)free(p.id);for(const t of targets)t.dispose();g.dispose();for(const m of [single,moved,painted,filmed,windowed])m.dispose()}
  }
  // Every shader once, so that none is built while the film runs.
  let ok=false
  try{for(const m of [single,moved,painted,filmed,windowed]){const was=r.getRenderTarget();paint(0,m);r.setRenderTarget(was);yield 'work'}ok=true;return own1}finally{if(!ok)own1.dispose()}
}
