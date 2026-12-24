import {tone} from '../world/glsl.ts'
import {AlwaysDepth,Group,HalfFloatType,LinearFilter,Matrix4,Mesh,PlaneGeometry,ShaderMaterial,Vector3,WebGLRenderTarget,type Texture} from 'three'
import {smooth} from '../../stage/math.ts'
import {scene} from './clock.ts'
import {desk,type V3} from './place.ts'
import {layouts} from './layout.ts'

// Where the picture of the paper camera hangs, seen from the middle of the scene
// view: across and up from the middle of our picture, how far away and how wide,
// in the town's units.
const hangs={wide:{eye:[-10.8,8.2,27] as V3,at:[4.1,2.8,2.4] as V3,right:8.62,up:4.15,far:21,w:8.4,h:4.725},
  tall:{eye:[-9.4,13,33.6] as V3,at:[3.2,7.2,2.4] as V3,right:0,up:7.3,far:27,w:10.4,h:9.45}}
// The card is the one that Claude's page lays its film on: how wide its edge is, and
// the one below with its name, both as a part of the picture's width.
const pad=.026,foot=.092
export class Inset{
  readonly root=new Group()
  readonly to=new WebGLRenderTarget(2,2,{type:HalfFloatType,samples:4,minFilter:LinearFilter,magFilter:LinearFilter})
  private readonly card:Mesh<PlaneGeometry,ShaderMaterial>
  constructor(){
    this.card=new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms:{map:{value:this.to.texture},size:{value:[1,1]},lit:{value:1},page:{value:null},name:{value:[0,0,0,0]},named:{value:[1,1]}},transparent:true,depthFunc:AlwaysDepth,
      vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D map;uniform sampler2D page;uniform vec4 name;uniform vec2 named;uniform vec2 size;uniform float lit;varying vec2 at;${tone}void main(){
        vec2 p=at*size-vec2(${pad},${foot}),q=p/(size-vec2(${2*pad},${pad+foot})),m=(at*size)/named;
        vec3 paper=vec3(1.,.886,.701)*.70,c=paper;
        vec4 s=texture2D(page,name.xy+m*name.zw);
        if(m.x<1.&&m.y<1.)c=light(s.rgb)*.70;
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)c=texture2D(map,q).rgb;
        gl_FragColor=vec4(c*lit,1.);}`}))
    // The card hangs before everything else: no thread runs across its picture, and
    // the floor, which is drawn late, stays behind it.
    this.card.renderOrder=30;this.root.add(this.card);this.root.visible=false
  }
  // The card's name, as the page prints it.
  caption(map:Texture,high:boolean){
    const p=layouts[high?'town-phone':'town-wide'],{at,cut}=p.parts.corner,k=cut[2]/at[2],[W,H]=p.sheet,[fx,fy,fw,fh]=p.film,below=fy+fh+1,left=fx-7,h=at[1]+at[3]-below-(high?4:5),w=fw*.5,u=this.card.material.uniforms
    const x=cut[0]+(left-at[0])*k,y=cut[1]+(below-at[1])*k;u.page.value=map;u.name.value=[x/W,1-(y+h*k)/H,w*k/W,h*k/H];u.named.value=[w/fw*(high?.62:1),h/fw*(high?.62:1)]
  }
  on(t:number){return t>scene.from&&t<scene.become[1]}
  pose(t:number,high:boolean){
    this.root.visible=this.on(t);if(!this.root.visible)return
    const h=hangs[high?'tall':'wide'],eye=new Vector3(...h.eye),m=new Matrix4().lookAt(eye,new Vector3(...h.at),new Vector3(0,1,0)).setPosition(eye)
    const drop=1-smooth(scene.set-.8,scene.set+.1,t),away=smooth(scene.become[0]-.1,scene.become[0]+.6,t)
    const w=h.w,H=h.h
    m.multiply(new Matrix4().makeTranslation(h.right,h.up+(drop+away)*14,-h.far)).multiply(new Matrix4().makeScale(w*(1+2*pad),H+w*(pad+foot),1))
    this.card.matrixAutoUpdate=false;this.card.matrix.copy(desk).multiply(m)
    this.card.material.uniforms.size.value=[1+2*pad,H/w+pad+foot]
  }
  // No finer than it is seen.
  size(px:number,high:boolean){
    const w=Math.min(768,Math.max(240,Math.ceil(px/32)*32)),h=Math.round(w*(high?1/1.1:9/16))
    if(this.to.width!==w||this.to.height!==h)this.to.setSize(w,h)
  }
  dispose(){this.to.dispose();this.card.geometry.dispose();this.card.material.dispose()}
}
