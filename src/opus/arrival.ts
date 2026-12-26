import {AlwaysDepth,BufferAttribute,BufferGeometry,CanvasTexture,CustomBlending,Group,LinearFilter,LinearMipmapLinearFilter,Mesh,MirroredRepeatWrapping,NoBlending,OneFactor,
  OneMinusSrcAlphaFactor,OneMinusSrcColorFactor,ShaderMaterial,ZeroFactor,type WebGLRenderer} from 'three'
import {type C} from '../overture/paint.ts'
import {coupling} from '../june/train.ts'
import {coding,crossing} from '../december/schedule.ts'
import {sat} from '../stage/math.ts'
import {berth,face,nose,over,railAt,ride,unit,type Berth} from './berth.ts'
import {beat} from './cues.ts'
import {lighting,stamp,type World} from './paper.ts'
import {away,ramp} from './clock.ts'

// The next page of the pop-up book. While the paper train runs, the station it
// is heading for folds up round it: the back wall behind, the track under its
// wheels, the edge of the platform in front. A painted cover stretches back over
// the train itself. Every card carries the station's own painting, seen from the
// last camera, so once they are flat the two pictures are the same.
export type Next={
  ready():boolean
  // Its art, ready to be drawn. What comes back lets go of it.
  decode():Promise<()=>void>
  // The station without its trains, then the parts of the train, each with its
  // nose on the rail at the origin.
  station(c:C,w:number,h:number):void
  engine(c:C,travel:number):void,coach(c:C):void,lamps(c:C):void
}
export const cue={wall:137.55,track:138.3,cover:138.75,front:138.4,lamp:140}

const vertexShader=/* glsl */`
attribute vec3 rim;
attribute float fold;
varying vec2 vUv;
varying vec3 vRim;
varying float vFold;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFar;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vec4 v=viewMatrix*w;
  vUv=uv;vRim=rim;vFold=fold;vNormal=normal;vWorld=w.xyz;vFar=length(v.xyz);
  gl_Position=projectionMatrix*v;
}`
const fragmentShader=/* glsl */`
uniform sampler2D map;
uniform float power;
varying vec2 vUv;
varying vec3 vRim;
varying float vFold;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vFar;
${lighting}
void main(){
  vec4 c=texture2D(map,vUv);
  #ifdef LIGHT
  gl_FragColor=vec4(c.rgb*power,0.);return;
  #endif
  #ifdef MASK
  if(c.a<.5)discard;
  gl_FragColor=vec4(0.,0.,0.,vFar);return;
  #endif
  vec3 n=normalize(vNormal);
  if(!gl_FrontFacing)n=-n;
  // Lying flat it is the painting itself, with nothing added. Each pleat that
  // is still folded turns towards the lamp or away from it.
  float open=smoothstep(.93,.9998,abs(n.z));
  vec3 key=vec3(-.36,.44,.82);
  float tone=clamp(1.+.95*(dot(n,key)/key.z-1.),.34,1.5);
  float px=fwidth(vFold);
  float crease=1.-smoothstep(.4*px,2.*px,min(vFold,1.-vFold));
  vec3 paint=c.rgb*mix(tone,1.,open)*(1.-.4*crease*(1.-open));
  #ifdef CUT
  gl_FragColor=vec4(paint,c.a);
  #else
  // The cut edge of the card, until the edges meet.
  #ifndef THIN
  float e=min(min(vRim.x,vRim.y),vRim.z),wide=vFar*.0011;
  paint=mix(paint,vec3(.93,.87,.75)*tone,(1.-smoothstep(.012,.02+wide,e))*(1.-open));
  #endif
  gl_FragColor=vec4(paint,vFar);
  #endif
}`

type Panel={x0:number,x1:number,y0:number,y1:number,z:number,uv:readonly [number,number,number,number]}
// Panels of pleated paper. Each opens upwards from its foot, or backwards from
// its right-hand edge. Openness is how much of its full length it has. A cover
// is as tall as what it has yet to swallow, and draws in as it pulls flat.
class Bellows{
  readonly geometry=new BufferGeometry()
  private p:Float32Array;private n:Float32Array
  constructor(private panels:Panel[],private pleats:number,private up:boolean,private side:number,private mouth=1){
    const count=panels.length*pleats*6
    this.p=new Float32Array(count*3);this.n=new Float32Array(count*3)
    const uv:number[]=[],rim:number[]=[],fold:number[]=[]
    for(const {x0,x1,y0,y1,uv:[u0,u1,v0,v1]} of panels)for(let j=0;j<pleats;j++)for(const [a,b] of corners){
      const s=(j+b)/pleats
      const u=up?a:1-s,v=up?s:a
      uv.push(u0+(u1-u0)*u,v0+(v1-v0)*v);fold.push(b)
      rim.push((x1-x0)*u,(x1-x0)*(1-u),(y1-y0)*(1-v))
    }
    const add=(name:string,data:Float32Array,size:number)=>{const at=new BufferAttribute(data,size);this.geometry.setAttribute(name,at);return at}
    add('position',this.p,3);add('normal',this.n,3)
    add('uv',new Float32Array(uv),2);add('rim',new Float32Array(rim),3);add('fold',new Float32Array(fold),1)
  }
  // Returns where the far edge of the last panel has got to.
  pose(open:(panel:number,pleat:number)=>number){
    const {p,n,pleats,up,side,mouth}=this
    let i=0,end=0
    this.panels.forEach(({x0,x1,y0,y1,z},m)=>{
      const long=(up?y1-y0:x1-x0)/pleats
      const draw=(j:number)=>mouth+(1-mouth)*away(.35,1,sat(open(m,Math.max(0,Math.min(pleats-1,j)))))
      let a=0,rise=0
      for(let j=0;j<pleats;j++){
        const k=sat(open(m,j)),run=long*k,deep=long*Math.sqrt(1-k*k)*Math.min(1,k*9)*side,to=j%2?0:deep
        // A folded pleat leans, and so does the light on it.
        const near=j?(draw(j-1)+draw(j))/2:draw(0),far=j<pleats-1?(draw(j)+draw(j+1))/2:draw(j)
        const l=Math.hypot(run,to-rise)||1,na=-(to-rise)/l,nz=k<.002?1:run/l
        for(const [u,v] of corners){
          const s=a+run*v,d=rise+(to-rise)*v
          p[i]=up?x0+(x1-x0)*u:x1-s;p[i+1]=up?y0+s:(y0+(y1-y0)*u)*(near+(far-near)*v);p[i+2]=z+d
          n[i]=up?0:-na;n[i+1]=up?na:0;n[i+2]=nz
          i+=3
        }
        a+=run;rise=to
      }
      end=up?y0+a:x1-a
    })
    this.geometry.attributes.position.needsUpdate=this.geometry.attributes.normal.needsUpdate=true
    return end
  }
}
// Two triangles, facing the camera, across the panel and along its folds.
const corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]] as const

const engineBox=[-562,130,-206,36] as const,tip=9,coachBox=[-530,32,-182,58] as const,lampBox=[-200,300,-222,14] as const
type Box=readonly [number,number,number,number]
class Sheet{
  readonly canvas=document.createElement('canvas')
  readonly texture=new CanvasTexture(this.canvas)
  constructor(mips:boolean,clear:boolean){
    this.canvas.width=this.canvas.height=2
    this.texture.generateMipmaps=mips;this.texture.minFilter=mips?LinearMipmapLinearFilter:LinearFilter;this.texture.anisotropy=mips?4:1
    this.texture.premultiplyAlpha=clear
  }
  draw(w:number,h:number,paint:(c:C)=>void){
    const {canvas}=this,c=canvas.getContext('2d')!
    if(canvas.width!==w||canvas.height!==h){this.texture.dispose();canvas.width=w;canvas.height=h}
    else{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)}
    c.save();paint(c);c.restore();this.texture.needsUpdate=true
  }
  box([l,r,t,b]:Box,k:number,paint:(c:C)=>void,fill?:string){
    const w=Math.round((r-l)*k),h=Math.round((b-t)*k)
    this.draw(w,h,c=>{if(fill){c.fillStyle=fill;c.fillRect(0,0,w,h)}c.scale(w/(r-l),h/(b-t));c.translate(-l,-t);paint(c)})
  }
}

const columns=9,spare=4,tiles=18,coaches=3,fronts=5
export class Arrival{
  readonly root=new Group()
  private wall=new Sheet(true,false)
  private engine=new Sheet(false,true)
  private coach=new Sheet(true,true)
  private light=new Sheet(false,false)
  private size=[0,0]
  private made=0
  private parts?:{wall:Bellows,front:Bellows,track:Bellows,engine:Bellows,coach:Bellows,glow:Mesh}
  private moving:Mesh[]=[]
  private materials:Record<'solid'|'track'|'engineMask'|'engine'|'coachMask'|'coach'|'lamp',ShaderMaterial>
  private berth!:Berth
  private asked=false
  private done?:()=>void
  // How far the painted cover and the painted track have got, and how far the
  // lens and the soft shadows have let go of the picture.
  front=1e6;track=-1e6;plain=0;soft=1;full=false
  constructor(u:World,private next:Next){
    const make=(sheet:Sheet,defines:Record<string,number>,rest:Partial<ShaderMaterial>)=>
      new ShaderMaterial({vertexShader,fragmentShader,defines,uniforms:{...u,map:{value:sheet.texture},power:{value:0}},...rest})
    const over={transparent:true,depthWrite:false,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor} as const
    const mask={...stamp,depthWrite:true}
    this.materials={
      solid:make(this.wall,{},{blending:NoBlending}),
      // The painted track lies on top of the paper one, whatever is there.
      track:make(this.wall,{THIN:1},{blending:NoBlending,transparent:true,depthFunc:AlwaysDepth}),
      coachMask:make(this.coach,{MASK:1},mask),coach:make(this.coach,{CUT:1},over),
      engineMask:make(this.engine,{MASK:1},mask),engine:make(this.engine,{CUT:1},over),
      lamp:make(this.light,{LIGHT:1},{...over,blendDst:OneMinusSrcColorFactor})
    }
    // The camera is still coming in from the left when the wall goes up.
    this.wall.texture.wrapS=MirroredRepeatWrapping
    this.root.visible=false
  }
  get possible(){return this.next.ready()}
  resize(w:number,h:number,scale:number){
    const W=Math.round(w*scale),H=Math.round(h*scale)
    if(this.size[0]===W&&this.size[1]===H)return
    this.size=[W,H];this.made=0;this.berth=berth(w/h);this.fold()
  }
  get wanting(){return this.made<4&&this.possible}
  // The painting, a piece at a time while nothing much is moving.
  ahead(r:WebGLRenderer){
    if(!this.wanting)return
    if(!this.asked){this.asked=true;this.next.decode().then(done=>{this.done=done;this.made||=1},()=>{this.made||=1});return}
    if(this.made)this.make(r)
  }
  private make(r?:WebGLRenderer){
    const [w,h]=this.size,{K}=this.berth,k=K*coding.scale*h/1080
    const step=Math.max(1,this.made)
    if(step===1){this.wall.draw(w,h,c=>this.next.station(c,w,h))}
    if(step===2){
      this.coach.box(coachBox,k,c=>this.next.coach(c));this.light.box(lampBox,k*.5,c=>this.next.lamps(c),'#000')
      this.paint(over)
      this.done?.()
    }
    if(step===3&&r)for(const s of [this.wall,this.coach,this.light,this.engine])r.initTexture(s.texture)
    this.made=step+1
  }
  private paint(b:number){
    const k=this.berth.K*coding.scale*this.size[1]/1080
    this.engine.box(engineBox,k,c=>this.next.engine(c,crossing((b-over)*beat)/coding.scale))
  }
  // Cut the cards for this shape of frame.
  private fold(){
    this.clear()
    const {w,h,rail,K,eye,at,f}=this.berth,edge=4,m=this.materials
    const card=(X0:number,X1:number,Y0:number,Y1:number,z:number):Panel=>{
      const [x0,y0]=at(X0,Y1,z),[x1,y1]=at(X1,Y0,z)
      return {x0,x1,y0,y1,z,uv:[X0/w,X1/w,1-Y1/h,1-Y0/h]}
    }
    const split=(n:number,l=-edge,r=w+edge)=>Array.from({length:n},(_,i)=>[l+(r-l)*i/n,l+(r-l)*(i+1)/n] as const)
    // The wall stands on the page, just behind the track.
    const wallAt=railAt-.86,foot=h/2+(eye[1]-.012)*f/(eye[2]-wallAt)
    // The platform stands on the desk, close to the lens.
    const frontAt=eye[2]-(eye[1]+.09)*f/(h/2+edge),lip=rail+K*5
    const wall=new Bellows(split(columns+spare,-edge-spare*(w+2*edge)/columns).map(([a,b])=>card(a,b,-edge,foot,wallAt)),10,true,-1)
    const front=new Bellows(split(fronts).map(([a,b])=>card(a,b,lip,h+edge,frontAt)),4,true,-1)
    const track=new Bellows(split(tiles).map(([a,b])=>card(a,b,rail-K*30,lip,railAt-.6)),1,true,-1)
    const piece=([l,r,t,b]:Box,z:number,shift=0,from=l,to=r):Panel=>
      ({x0:(from+shift)*unit,x1:(to+shift)*unit,y0:-b*unit,y1:-t*unit,z,uv:[(from-l)/(r-l),(to-l)/(r-l),0,1]})
    // Ahead of the nose there is only its shadow, which has no folds in it.
    const engine=new Bellows([piece(engineBox,0,0,tip),piece(engineBox,0,0,engineBox[0],tip)],8,false,1,1.3)
    const coach=new Bellows(Array.from({length:coaches},(_,i)=>piece(coachBox,-.004,-(i+1)*coupling)),7,false,1,1.8)
    const still=(g:Bellows,material:ShaderMaterial,order:number)=>{const o=new Mesh(g.geometry,material);o.frustumCulled=false;o.renderOrder=order;this.root.add(o);return o}
    still(wall,m.solid,0);still(front,m.solid,0);still(track,m.track,10)
    this.moving=[[coach,m.coachMask,12],[coach,m.coach,13],[engine,m.engineMask,14],[engine,m.engine,15]].map(([g,s,o])=>still(g as Bellows,s as ShaderMaterial,o as number))
    const beam=new Bellows([piece(lampBox,.004)],1,false,1);beam.pose(()=>1)
    const glow=still(beam,m.lamp,16);this.moving.push(glow)
    this.parts={wall,front,track,engine,coach,glow}
  }
  pose(b:number){
    const on=b>cue.wall&&this.possible
    this.root.visible=on;this.front=1e6;this.track=-1e6;this.plain=0;this.soft=1;this.full=false
    if(!on||!this.parts)return
    while(this.made<3)this.make()
    this.paint(b)
    const {parts:p}=this,x=ride(b)+nose
    // Up behind the train, from the page it came from to the one it is going to.
    p.wall.pose(i=>away(0,1.45,b-cue.wall-.11*Math.abs(i-spare)))
    p.front.pose(i=>away(0,1.15,b-cue.front-.09*i))
    p.track.pose(i=>away(0,.5,b-cue.track-.085*i))
    const {at,w,rail}=this.berth
    this.track=at(w*sat((b-cue.track-.22)/(.085*tiles)),rail,railAt)[0]
    // The nose lies flat first. Each pleat after it follows a moment later.
    const pull=(from:number,long:number,lag:number)=>(j:number)=>ramp(0,1,(b-from)/long*(1+lag)-lag*j)
    const lead=pull(cue.cover,1.2,.4),of=(j:number)=>lead(j/7)
    let end=p.engine.pose((i,j)=>i?of(j):1)
    const follow=(i:number)=>pull(cue.cover+.95+.34*i,.8,.3)
    p.coach.pose((i,j)=>follow(i)(j/6))
    for(let i=0;i<coaches;i++){
      let long=0;for(let j=0;j<7;j++)long+=follow(i)(j/6)/7
      if(long>.02)end=Math.min(end,(coachBox[1]-(i+1)*coupling-(coachBox[1]-coachBox[0])*long)*unit)
    }
    for(const o of this.moving)o.position.set(x,.1,face)
    if(b>cue.cover)this.front=x+end
    this.materials.lamp.uniforms.power.value=ramp(cue.lamp,cue.lamp+.7,b)
    p.glow.visible=b>cue.lamp
    this.plain=ramp(139,140.6,b);this.soft=1-ramp(138.1,139,b);this.full=b>cue.wall+1.45+.11*columns
  }
  private clear(){
    if(this.parts)for(const g of [this.parts.wall,this.parts.front,this.parts.track,this.parts.engine,this.parts.coach])g.geometry.dispose()
    this.parts?.glow.geometry.dispose();this.root.clear();this.moving=[]
  }
  dispose(){
    this.clear()
    for(const m of Object.values(this.materials))m.dispose()
    for(const s of [this.wall,this.engine,this.coach,this.light]){s.texture.dispose();s.canvas.width=s.canvas.height=1}
  }
}
