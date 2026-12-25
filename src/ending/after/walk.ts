import {Group,Mesh,NoBlending,NoColorSpace,OrthographicCamera,PlaneGeometry,LinearFilter,LinearMipmapLinearFilter,Scene,ShaderMaterial,Vector3,WebGLRenderTarget,type Texture} from 'three'
import type {Step} from '../../overture/shaders.ts'
import {mix,smooth} from '../../stage/math.ts'
import type {Frame,Kit,Point,Station,View} from '../station.ts'
import {line,type Line} from '../world/line.ts'
import {pane,type Pane} from '../world/pane.ts'
import type {Story} from './stories.ts'

// Metres from one picture to the next, how far they stand beside the line, how
// much they turn towards whoever comes, their size and the height of their middle.
const gap=7.4,beside=2.35,turn=.42,wide=3.2,tall=1.8,high=1.62
const side=(i:number)=>i%2?1:-1
const centre=(i:number)=>new Vector3(side(i)*beside,high,-5.2-i*gap)
const facing=(i:number)=>new Vector3(-side(i)*Math.sin(turn),0,Math.cos(turn))
// How high the glass is in the frame when we stand close, and where its middle
// is. It never lies under the button in the corner or behind the words.
export function standing(aspect:number,phone:boolean,{left,top,foot}:{left:number,top:number,foot:number}){
  const most=Math.min(.6,(phone?.93:.94)*aspect*tall/wide),head=.5-most*wide/tall/aspect/2<left?top:.04
  const high=Math.max(.2,Math.min(most,foot-head)),middle=Math.max(head+high/2,Math.min(phone?.41:.365,foot-high/2))
  return {high,middle}
}
// Two versions of one picture, wiped from left to right behind a gold edge.
class Wipe{
  readonly to=new WebGLRenderTarget(1280,720,{depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter})
  private readonly eye=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly paint=new ShaderMaterial({blending:NoBlending,depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},k:{value:0}},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader:`uniform sampler2D a;uniform sampler2D b;uniform float k;varying vec2 at;
      void main(){
        float edge=mix(-.01,1.01,k),d=at.x-edge,on=step(.0001,k)*step(k,.9999);
        vec3 c=d<0.?texture2D(b,at).rgb:texture2D(a,at).rgb;
        c=mix(c,vec3(1.,.83,.47),on*(smoothstep(.0026,.0012,abs(d))+.16*exp(-abs(d)*60.)));
        gl_FragColor=vec4(c,1.);
      }`})
  private readonly scene=new Scene()
  constructor(){this.to.texture.anisotropy=8;const m=new Mesh(new PlaneGeometry(),this.paint);m.frustumCulled=false;this.scene.add(m)}
  draw(kit:Kit,a:Texture,b:Texture,k:number){
    const r=kit.renderer,was=r.getRenderTarget(),u=this.paint.uniforms
    u.a.value=a;u.b.value=b;u.k.value=k
    r.setRenderTarget(this.to);r.render(this.scene,this.eye);r.setRenderTarget(was)
  }
  dispose(){this.to.dispose();(this.scene.children[0] as Mesh).geometry.dispose();this.paint.dispose()}
}
export class Walk implements Station{
  readonly group=new Group()
  readonly says=[] as const
  // Where we stand, counted in pictures, how close we are to it (0 to 1), and
  // which of its versions is on the glass: 1.5 is half way from the second to
  // the third.
  place=0
  close=0
  version=0
  // What the page leaves free of the frame, from 0 to 1: under the button in the
  // corner, which reaches as far as `left`, and above the words.
  free={left:0,top:0,foot:1}
  private readonly panes:Pane[]=[]
  private readonly films:Texture[]=[]
  private path!:Line
  private far:number[]=[]
  private drawn=0
  private readonly wipe=new Wipe()
  // The versions of the one picture that is being compared.
  private open?:{index:number,maps:Texture[],loading?:Generator<Step>}
  private dead=false
  constructor(private readonly kit:Kit,private readonly stories:readonly Story[]){}
  private map(id:string,k:number){return this.kit.texture('ending/films/'+id+'-'+(k+1)+'.webp',{color:NoColorSpace})}
  *prepare():Generator<Step>{
    const {kit,group,stories}=this,points:Point[]=[[0,.02,1.6],[.12,.02,-1.4]]
    for(const [i,s] of stories.entries()){
      const c=centre(i),n=facing(i),map=yield* this.map(s.id,s.says.length-1)
      this.films.push(map)
      const p=pane(kit,{picture:map,raw:true,w:wide,h:tall,height:high});this.panes.push(p)
      p.root.position.copy(c);p.root.rotation.y=-side(i)*turn;group.add(p.root)
      points.push([c.x+n.x*1.1,.02,c.z+n.z*1.1],[side(i)*.35,.02,c.z-gap*.36]);yield 'work'
    }
    this.path=line(kit,{points,seed:27});group.add(this.path.root);yield 'work'
    // How far along the line each picture stands.
    const l=this.path,spots=stories.map((_,i)=>{const c=centre(i),n=facing(i);return new Vector3(c.x+n.x*1.1,.02,c.z+n.z*1.1)})
    this.far=spots.map(()=>0)
    const near=spots.map(()=>1e9)
    for(let m=0;m<l.length;m+=.08){
      const p=l.at(m)
      spots.forEach((s,i)=>{const d=p.distanceTo(s);if(d<near[i]){near[i]=d;this.far[i]=m}})
    }
    yield 'work'
  }
  // Whoever compares needs all versions of one picture. They come when they are
  // asked for, a strip in each frame, and go when another one is asked for.
  compare(index:number|undefined){
    if(this.open?.index===index)return
    this.shut()
    if(index===undefined)return
    const s=this.stories[index],maps:Texture[]=[],one={index,maps,loading:undefined as Generator<Step>|undefined},self=this
    one.loading=(function*(){for(let k=0;k<s.says.length-1;k++)maps.push(yield* self.map(s.id,k));maps.push(self.films[index])})()
    this.open=one;this.version=s.says.length-1
  }
  get ready(){return !!this.open&&!this.open.loading}
  private shut(){
    const o=this.open;if(!o)return
    this.open=undefined;o.loading?.return(undefined)
    this.panes[o.index]?.picture(this.films[o.index])
    for(const m of o.maps)if(m!==this.films[o.index])m.dispose()
  }
  // Where the camera stands before a picture so that all of it is seen, with
  // room for the words below it.
  private before(i:number,f:Frame,close:number){
    const fov=f.phone?52:40,up=Math.tan(fov*Math.PI/360),aspect=f.w/f.h
    const fill=(high1:number,wide1:number)=>Math.min(high1,wide1*aspect*tall/wide),spot=standing(aspect,f.phone,this.free)
    const d=tall/(2*up)*mix(1/fill(.50,f.phone?1.02:.62),1/spot.high,close)
    // Seen from a little nearer to the line until somebody wants it straight on.
    const n=facing(i),at=centre(i),p=at.clone().addScaledVector(n,d);p.x*=mix(.72,1,close)
    // The middle of the picture sits above the middle of the frame.
    const drop=mix(f.phone?.05:.085,.5-spot.middle,close)*2*d*up
    p.y=mix(1.58,high-drop*.5,close);at.y-=drop
    return {p,at,fov,d}
  }
  private seen(f:Frame){
    const last=this.stories.length-1,s=Math.min(last,Math.max(0,this.place)),i=Math.min(last-1,Math.floor(s)),u=s-i,k=u*u*(3-2*u)
    const a=this.before(i,f,i===Math.round(s)?this.close:0),b=this.before(i+1,f,i+1===Math.round(s)?this.close:0)
    const p=a.p.clone().lerp(b.p,k),on=Math.sin(Math.PI*k)
    // On the way we look down the line, not across it.
    p.x*=1-.6*on
    const target=a.at.clone().lerp(b.at,smooth(.1,.9,u));target.z-=1.6*on
    return {p,target,fov:a.fov,d:mix(a.d,b.d,k)}
  }
  view(f:Frame):View{
    const {p,target,fov}=this.seen(f)
    return {position:[p.x,p.y,p.z],target:[target.x,target.y,target.z],fov,focus:p.distanceTo(target),blur:.22*(1-this.close)}
  }
  update(f:Frame){
    const {kit,open}=this
    if(open?.loading){
      // Two small steps in each frame, as long as they are short.
      for(let n=0;n<2&&open.loading;n++){const r=open.loading.next();if(r.done)open.loading=undefined;else if(r.value==='wait')break}
    }
    if(open&&!open.loading){
      const v=Math.min(open.maps.length-1,Math.max(0,this.version)),i=Math.min(open.maps.length-2,Math.floor(v))
      this.wipe.draw(kit,open.maps[i],open.maps[i+1],v-i)
      this.panes[open.index].picture(this.wipe.to.texture)
    }
    this.panes.forEach((p,i)=>{
      const d=Math.abs(i-this.place),near=1-smooth(.15,1.1,d)
      p.set({lit:.20+.80*near,edge:.10+.45*near+.25*near*this.close,show:1-smooth(3.2,4.2,d)})
    })
    // The line runs ahead of us to the next picture, and stays where it has been.
    const last=this.far.length-1,ahead=Math.min(last,this.place+.85),i=Math.min(last-1,Math.floor(ahead)),to=last>0?mix(this.far[i],this.far[i+1],ahead-i):this.path.length
    this.drawn=f.low?Math.max(this.drawn,to):this.drawn+Math.max(0,to-this.drawn)*.08
    this.path.set(this.drawn,0,0,1)
  }
  // Which picture lies under a point of the frame (0 to 1, from the top left).
  hit(x:number,y:number){
    return this.boxes.findIndex(b=>b&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)
  }
  private get boxes(){
    const c=this.kit.camera
    return this.panes.map((p,i)=>{
      if(Math.abs(i-this.place)>1.6)return
      let left=9,right=-9,top=9,bottom=-9
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const v=p.root.localToWorld(new Vector3(x*wide/2,y*tall/2,0)).project(c)
        if(v.z>1)return
        left=Math.min(left,v.x*.5+.5);right=Math.max(right,v.x*.5+.5);top=Math.min(top,.5-v.y*.5);bottom=Math.max(bottom,.5-v.y*.5)
      }
      return {left,right,top,bottom}
    })
  }
  // How wide the nearest picture is in the frame, as a part of it.
  get across(){const b=this.boxes[Math.round(this.place)];return b?b.right-b.left:1}
  dispose(){
    if(this.dead)return
    this.dead=true;this.shut()
    for(const p of this.panes)p.dispose()
    for(const m of this.films)m.dispose()
    this.path?.dispose();this.wipe.dispose()
  }
}
