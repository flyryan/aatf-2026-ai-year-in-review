import {DoubleSide,Mesh,OrthographicCamera,PlaneGeometry,Scene,ShaderMaterial,Vector2,Vector4,WebGLRenderTarget,type WebGLRenderer} from 'three'
import {Lens} from '../opus/lens.ts'

// A reading glass in a card ring. Through it there is nothing but the writing,
// three times as large.
export const larger=3.2
export class Glass{
  readonly lens:Lens
  readonly picture=new WebGLRenderTarget(1,1,{depthBuffer:false})
  private scene=new Scene()
  private camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private pass:Mesh<PlaneGeometry,ShaderMaterial>
  private size=0
  constructor(private renderer:WebGLRenderer){
    this.lens=new Lens(renderer,false)
    this.pass=new Mesh(new PlaneGeometry(),new ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,side:DoubleSide,
      uniforms:{picture:{value:this.picture.texture},at:{value:new Vector4()},screen:{value:new Vector2()}},
      vertexShader:`uniform vec4 at;uniform vec2 screen;varying vec2 p;
      void main(){p=position.xy*4.4;vec2 q=(at.xy+p*at.z)/screen*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}`,
      // One is the radius of the glass, and y runs down like the page.
      fragmentShader:`uniform sampler2D picture;uniform vec4 at;varying vec2 p;
      float bar(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;float h=clamp(dot(q-a,d)/dot(d,d),0.,1.);return length(q-a-d*h)-r;}
      void main(){
        float px=1.2/at.z,r=length(p);
        float ring=max(r-1.09,.985-r),grip=max(bar(p,vec2(.80,.80),vec2(1.34,1.34),.095),1.06-r);
        float card=min(ring,grip);
        // The shadow falls down and to the right, away from the lamp.
        vec2 s=p-vec2(.07,.11);
        float under=min(length(s)-1.09,bar(s,vec2(.80,.80),vec2(1.34,1.34),.095));
        vec4 c=vec4(.01,.02,.05,.5*smoothstep(.17,-.05,under));
        float lit=clamp(dot(normalize(p+1e-4),normalize(vec2(-.6,-.8))),-1.,1.);
        vec3 brass=mix(vec3(.62,.38,.12),vec3(.98,.76,.36),.5+.5*lit);
        brass*=1.-.35*smoothstep(1.05,1.01,r)*step(ring,grip);
        vec3 wood=mix(vec3(.78,.24,.16),vec3(.55,.14,.10),smoothstep(-.05,.09,p.y-p.x));
        c=mix(c,vec4(ring<grip?brass:wood,1.),smoothstep(px,-px,card));
        if(r<1.02){
          // The rim bends the lines a little, as a lens does.
          vec2 q=p*(1.-.10*pow(r,6.));
          vec3 seen=texture2D(picture,vec2(q.x,-q.y)*.5+.5).rgb;
          seen*=1.-.42*smoothstep(.72,1.,r);
          seen+=vec3(.75,.88,1.)*.10*smoothstep(.13,.0,abs(length(p-vec2(.16,.20))-.98))*smoothstep(.1,-.9,p.x+p.y);
          c=mix(c,vec4(seen,1.),smoothstep(1.+px,1.-px,r));
        }
        gl_FragColor=vec4(c.rgb,c.a*at.w);
      }`}))
    this.pass.frustumCulled=false;this.scene.add(this.pass)
  }
  // In pixels of the canvas, twice the radius.
  resize(size:number){
    if(size===this.size)return
    this.size=size;this.lens.resize(size,size);this.picture.setSize(size,size)
  }
  draw(x:number,y:number,radius:number,w:number,h:number,show:number){
    const r=this.renderer,{at,screen}=this.pass.material.uniforms
    at.value.set(x,y,radius,show);screen.value.set(w,h)
    r.autoClear=false;r.setRenderTarget(null);r.render(this.scene,this.camera);r.autoClear=true
  }
  dispose(){this.lens.dispose();this.picture.dispose();this.pass.geometry.dispose();this.pass.material.dispose()}
}
