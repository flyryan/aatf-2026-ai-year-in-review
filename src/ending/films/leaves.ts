import {BoxGeometry,BufferAttribute,DoubleSide,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedBufferGeometry,LinearFilter,Matrix4,Mesh,NoColorSpace,ShaderMaterial,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {tone} from '../world/glsl.ts'
import {layouts,type Box,type Layout} from './layout.ts'

// A real page, standing in the hall. Its parts were photographed from the page
// itself (art/ending/films/windows.mjs) and lie on one sheet. Here they are laid
// out again as the page has them, each on a leaf that can turn on its hinge or
// slide, and what moves on the page moves here. One draw call.
export type Ink=readonly [r:number,g:number,b:number]
export const hex=(n:number):Ink=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
const shapes={plain:1,round:2,star:3,down:4,up:5,ring:6} as const
const most=72,leaves=6

export class Leaves{
  readonly root=new Group()
  readonly leaf=Array.from({length:leaves},()=>new Matrix4())
  readonly bright={value:1}
  readonly show={value:1}
  private readonly mesh:Mesh<InstancedBufferGeometry,ShaderMaterial>
  private readonly rim:Mesh<InstancedBufferGeometry,ShaderMaterial>
  private readonly box=this.list(4)
  private readonly cut=this.list(4)
  private readonly ink=this.list(4)
  private readonly how=this.list(2)
  private readonly bar=this.list(4,16)
  private readonly on=this.list(1,16)
  private n=0
  private bars=0
  constructor(private readonly page:Layout,private readonly map:Texture,mirrored:boolean){
    const flat=new InstancedBufferGeometry()
    flat.setAttribute('position',new BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));flat.setIndex([0,2,1,0,3,2])
    for(const [k,a] of Object.entries({box:this.box,cut:this.cut,ink:this.ink,how:this.how}))flat.setAttribute(k,a)
    const uniforms={map:{value:map},leaf:{value:this.leaf},bright:this.bright,show:this.show}
    this.mesh=new Mesh(flat,new ShaderMaterial({uniforms,transparent:true,side:DoubleSide,
      // What is laid down later lies on top, by less than a hair.
      vertexShader:`attribute vec4 box;attribute vec4 cut;attribute vec4 ink;attribute vec2 how;uniform mat4 leaf[${leaves}];
        varying vec2 at;varying vec2 p;varying vec2 size;varying vec4 col;flat varying int kind;
        void main(){vec2 q=box.xy+position.xy*box.zw;at=cut.xy+position.xy*cut.zw;p=(position.xy-.5)*box.zw;size=box.zw;col=ink;kind=int(how.x+.5);
          gl_Position=projectionMatrix*modelViewMatrix*leaf[int(how.y+.5)]*vec4(q.x,-q.y,0.,1.);
          gl_Position.z-=float(gl_InstanceID)*1.5e-6*gl_Position.w;}`,
      fragmentShader:`uniform sampler2D map;uniform float bright;uniform float show;varying vec2 at;varying vec2 p;varying vec2 size;varying vec4 col;flat varying int kind;${tone}
        void main(){
          vec4 s=texture2D(map,at);vec2 q=p/size*2.;float f=max(length(fwidth(p))*.7,1e-4),a=col.a;vec3 c=light(col.rgb);
          if(kind==0){c=light(s.rgb)*c;a*=s.a;}
          else if(kind==2)a*=smoothstep(f,-f,length(p)-size.x*.5);
          else if(kind==3){vec2 k=abs(q);float d=sqrt(k.x)+sqrt(k.y),halo=exp(-dot(q,q)*5.)*.34;float in1=smoothstep(1.06,.86,d);c=mix(c,vec3(1.),in1*.6)*(1.+in1);a*=max(in1,halo)*smoothstep(1.,.8,length(q));}
          else if(kind==4)a*=smoothstep(f,-f,abs(p.x)-size.x*.5*(.5-p.y/size.y));
          else if(kind==5)a*=smoothstep(f,-f,abs(p.x)-size.x*.5*(.5+p.y/size.y));
          else if(kind==6)a*=smoothstep(f,-f,abs(length(p)-size.x*.5+1.5)-1.2);
          // A leaf that has not opened yet shows its plain back.
          if(!gl_FrontFacing){if(kind!=0)discard;c=vec3(.006,.026,.040);}
          a*=show;if(a<.015)discard;
          gl_FragColor=vec4(c*bright,a);}`}))
    // The frame: narrow bars of glass round every leaf, lit from inside, with some
    // thickness of their own, so that a page is a thing one could take hold of.
    const cube=new BoxGeometry(),slab=new InstancedBufferGeometry();slab.index=cube.index;slab.setAttribute('position',cube.getAttribute('position'));slab.setAttribute('normal',cube.getAttribute('normal'))
    slab.setAttribute('bar',this.bar);slab.setAttribute('on',this.on)
    this.rim=new Mesh(slab,new ShaderMaterial({uniforms,transparent:true,
      vertexShader:`attribute vec4 bar;attribute float on;uniform mat4 leaf[${leaves}];varying vec3 n;varying vec3 q;
        void main(){n=normal;q=position;gl_Position=projectionMatrix*modelViewMatrix*leaf[int(on+.5)]*vec4(bar.x+(position.x+.5)*bar.z,-bar.y-(position.y+.5)*bar.w,(position.z-.42)*9.,1.);}`,
      fragmentShader:`uniform float bright;uniform float show;varying vec3 n;varying vec3 q;
        void main(){vec3 c=vec3(.10,.30,.27)*(abs(n.z)>.5?.62:1.25)+vec3(.05,.07,.06)*smoothstep(.2,.5,abs(q.z));gl_FragColor=vec4(c*mix(.5,1.,bright),show);if(show<.02)discard;}`}))
    for(const m of [this.mesh,this.rim]){m.frustumCulled=false;m.layers.set(mirrored?0:1);this.root.add(m)}
    this.rim.renderOrder=0;this.mesh.renderOrder=1
  }
  private list(n:number,length=most){const a=new InstancedBufferAttribute(new Float32Array(length*n),n);a.setUsage(DynamicDrawUsage);return a}
  begin(){this.n=this.bars=0}
  private put(leaf:number,[x,y,w,h]:Box,cut:Box,ink:Ink,a:number,kind:number){
    if(a<=.01||this.n>=most||w<=0||h<=0)return
    const i=this.n++,[W,H]=this.page.sheet
    this.box.setXYZW(i,x,y,w,h);this.cut.setXYZW(i,cut[0]/W,1-cut[1]/H,cut[2]/W,-cut[3]/H);this.ink.setXYZW(i,...ink,a);this.how.setXY(i,kind,leaf)
  }
  // A part of the page where the page has it, or somewhere else. `only` is the
  // piece of it that lies on this leaf.
  part(leaf:number,id:string,{at,a=1,only,ink=[1,1,1]}:{at?:readonly [number,number],a?:number,only?:Box,ink?:Ink}={}){
    const {at:own,cut}=this.page.parts[id],k=cut[2]/own[2],[x,y]=at??own
    if(!only){this.put(leaf,[x,y,own[2],own[3]],cut,ink,a,0);return}
    const l=Math.max(only[0],x),t=Math.max(only[1],y),r=Math.min(only[0]+only[2],x+own[2]),b=Math.min(only[1]+only[3],y+own[3])
    this.put(leaf,[l,t,r-l,b-t],[cut[0]+(l-x)*k,cut[1]+(t-y)*k,(r-l)*k,(b-t)*k],ink,a,0)
  }
  // One digit out of the ten that lie in a row.
  digit(leaf:number,n:number,[x,y,w,h]:Box){
    const {at,cut}=this.page.parts.digits,one=at[2]/10*(cut[2]/at[2]),k=cut[2]/at[2]
    // The last row of the photograph may hold what lay under it on the page.
    this.put(leaf,[x,y+h/2-at[3]/2,w,at[3]-1],[cut[0]+n*w*k,cut[1],Math.min(one,w*k),cut[3]-k],[1,1,1],1,0)
  }
  shape(leaf:number,kind:keyof typeof shapes,box:Box,ink:Ink,a=1){this.put(leaf,box,[0,0,0,0],ink,a,shapes[kind])}
  // The four sides of a leaf, or as many of them as are free: top, right, bottom, left.
  edge(leaf:number,[x,y,w,h]:Box,sides:string,thick=4){
    for(const [s,b] of [['t',[x,y-thick,w,thick]],['r',[x+w,y-(sides.includes('t')?thick:0),thick,h+(sides.includes('t')?thick:0)+(sides.includes('b')?thick:0)]],['b',[x,y+h,w,thick]],['l',[x-thick,y-(sides.includes('t')?thick:0),thick,h+(sides.includes('t')?thick:0)+(sides.includes('b')?thick:0)]]] as const)
      if(sides.includes(s)&&this.bars<16){this.bar.setXYZW(this.bars,...b);this.on.setX(this.bars++,leaf)}
  }
  end(){
    this.mesh.geometry.instanceCount=this.n;this.rim.geometry.instanceCount=this.bars
    for(const a of [this.box,this.cut,this.ink,this.how])a.needsUpdate=true
    for(const a of [this.bar,this.on])a.needsUpdate=true
  }
  dispose(){
    this.root.removeFromParent();this.map.dispose()
    for(const m of [this.mesh,this.rim]){m.geometry.dispose();m.material.dispose()}
  }
}
// A leaf turned by `angle` on a hinge that runs across (x) or down (y) the page.
const a=new Matrix4(),b=new Matrix4()
export function hinge(m:Matrix4,axis:'x'|'y',at:number,angle:number){
  const x=axis==='y'?at:0,y=axis==='x'?-at:0
  return m.makeTranslation(x,y,0).multiply(axis==='x'?a.makeRotationX(angle):a.makeRotationY(angle)).multiply(b.makeTranslation(-x,-y,0))
}
export function* sheet(kit:Kit,name:keyof typeof layouts):Generator<Step,Texture>{
  const t=yield* kit.texture('ending/films/'+name+'.webp',{color:NoColorSpace,aniso:8});t.magFilter=LinearFilter
  return t
}
