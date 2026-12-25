import {BufferAttribute,BufferGeometry,DoubleSide,DynamicDrawUsage,Group,LinearFilter,LinearMipmapLinearFilter,Mesh,OneFactor,type PerspectiveCamera,Scene,ShaderMaterial,Texture,Vector3} from 'three'
import {mix,sat} from '../stage/math.ts'
import {bump,ramp} from './clock.ts'
import {lighting,overlay,stamp,type World} from './paper.ts'

// He hands the pencil over: his left forearm, painted for this, on a sheet of
// its own that bends. The rest of him stays in the studio behind the town.
// The arm comes out over the roofs, so the town can be in front of it or
// under it, and its shadow falls on the snow.

// From a place in the drawing to one in the picture, -1 to 1 on both axes.
export type Seat=(u:number,v:number)=>readonly [number,number]
// Where the two pieces are in the drawing and on their sheet, tools/opus/reach.py:
// left, top, width, height.
type Box=readonly [number,number,number,number]
const forearm={at:[.595,.725,.19,.15] as Box,on:[8/880,8/320,304/880,240/320] as Box,across:18,down:12}
const paw={at:[.39,.671875,.34,.184375] as Box,on:[328/880,8/320,544/880,295/320] as Box,across:22,down:14}
const elbow=[.75,.812],wrist=[.65,.80],grip=[.535,.845],along=[0,-.8]

// How far out the arm is. It arrives with "yours.", eases on a little while he
// offers the pencil, and goes back when he ducks behind the page.
export const out=(b:number)=>(.98*ramp(127.2,130,b)+.02*ramp(129.2,131.6,b))*(1-ramp(131.15,132.15,b))-.035*bump(127.05,.42,b)
// The paw as a whole: where the wrist is, its size and its turn. The drawing
// shows it at the end of the reach. The pencil lies level all the way, so it
// is never handed over by its point or upside down. Close to him it points a
// little into the picture and comes round to us as he reaches.
export function held(b:number){
  // Out and back the pencil goes over the tips of the little trees.
  const k=out(b),round=ramp(127.3,130.3,b)*(1-ramp(131.1,132.1,b)),l=1-k,up=bump(127.95,.7,b),back=bump(131.78,.4,b)
  return {k,over:1.4*back+2.2*bump(128.4,.6,b),size:1/mix(1/.77,1,k),turn:.05*(1-round)-.03*bump(129.2,.7,b),yaw:.6*(1-round),
    // Across his chest at first. From there the forearm swings out to us.
    x:l*l*.612+2*l*k*.606+k*k*wrist[0],y:l*l*.793+2*l*k*.785+k*k*wrist[1]-.034*up-.085*back}
}
export type Held=ReturnType<typeof held>
const carry=(h:Held,u:number,v:number)=>{
  const c=Math.cos(h.turn)*h.size,s=Math.sin(h.turn)*h.size,p=1/(1-Math.sin(h.yaw)*(u-wrist[0])/1.1),x=(u-wrist[0])*Math.cos(h.yaw)*p,y=(v-wrist[1])*p
  return [h.x+c*x-s*y,h.y+s*x+c*y] as const
}
// How much a point of the forearm goes with the paw: nothing at the elbow.
const far=(u:number,v:number)=>{
  const x=wrist[0]-elbow[0],y=wrist[1]-elbow[1],t=sat(((u-elbow[0])*x+(v-elbow[1])*y)/(x*x+y*y))
  return t*t*(3-2*t)
}
export const pieces=[forearm,paw]
// Where a place in the drawing is while the arm moves.
export function reachOf(h:Held,U:number,V:number,p:typeof forearm){
  const [X,Y]=carry(h,U,V),k=p===paw?1:far(U,V)
  return [mix(U,X,k),mix(V,Y,k)]
}
// Where a spot on the sheet is in the drawing at a beat.
export function onto(u:number,v:number,b:number){
  for(const p of pieces){
    const x=(u-p.on[0])/p.on[2],y=(v-p.on[1])/p.on[3]
    if(x>=0&&x<=1&&y>=0&&y<=1)return reachOf(held(b),p.at[0]+x*p.at[2],p.at[1]+y*p.at[3],p)
  }
}
// Without the paper town the arm is drawn like the rest of him, held out.
export function flat(draw:(sx:number,sy:number,sw:number,sh:number,u:number,v:number,w:number,h:number)=>void){
  for(const {at,on} of [forearm,paw])draw(...on,...at)
}

const vertexShader=/* glsl */`
// The drawing lies flat in the picture, however steeply its sheet stands in depth.
attribute float lens;varying vec3 on;varying vec3 w;varying float away;varying float close;uniform float plate;
void main(){w=position;away=lens;close=smoothstep(1.,.8,lens/plate);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);on=vec3(uv,1.)*gl_Position.w;}`
const look=/* glsl */`
uniform sampler2D arm;uniform float plate;varying vec3 on;varying vec3 w;varying float away;varying float close;`

const joints=12
// So much of a caster is there: shadows are taken or left spot by spot.
const some=/* glsl */`if(a<=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;gl_FragColor=vec4(1.);`

export class Reach{
  readonly root=new Group()
  readonly texture:Texture
  // What the sun sees of it, drawn by itself: only the arm, not its sheet.
  readonly shade=new Scene()
  private geometry=new BufferGeometry()
  // The sun sees the paw as it is painted. The forearm's sheet stands on edge
  // to it, so a band as wide as the arm throws the shadow instead.
  private fist=new BufferGeometry()
  private limb=new BufferGeometry()
  private band=new BufferAttribute(new Float32Array(3*2*(joints+1)),3).setUsage(DynamicDrawUsage)
  private dark:ShaderMaterial
  private dim:ShaderMaterial
  // How far behind the town the studio is.
  private readonly studio={value:66}
  private place:BufferAttribute
  private lens:BufferAttribute
  private readonly points:[u:number,v:number,far:number][]=[]
  private readonly sun:Vector3
  constructor(u:World,image:HTMLImageElement,aniso:number){
    this.sun=u.sun.value
    const t=this.texture=new Texture(image)
    t.premultiplyAlpha=true;t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=aniso;t.needsUpdate=true
    const uv:number[]=[],index:number[]=[]
    for(const p of [forearm,paw]){
      const first=this.points.length,[x,y,w,h]=p.at,[a,b,c,d]=p.on
      for(let j=0;j<=p.down;j++)for(let i=0;i<=p.across;i++){
        const U=x+w*i/p.across,V=y+h*j/p.down
        this.points.push([U,V,p===paw?2:far(U,V)]);uv.push(a+c*i/p.across,1-b-d*j/p.down)
        if(i<p.across&&j<p.down){const n=first+j*(p.across+1)+i,m=n+p.across+1;index.push(n,m,n+1,n+1,m,m+1)}
      }
    }
    const n=this.points.length
    this.place=new BufferAttribute(new Float32Array(n*3),3).setUsage(DynamicDrawUsage)
    this.lens=new BufferAttribute(new Float32Array(n),1).setUsage(DynamicDrawUsage)
    this.geometry.setAttribute('position',this.place).setAttribute('lens',this.lens).setAttribute('uv',new BufferAttribute(new Float32Array(uv),2)).setIndex(index)
    const arm={value:t},plate=this.studio,make=(m:ConstructorParameters<typeof ShaderMaterial>[0])=>new ShaderMaterial({vertexShader,side:DoubleSide,...m})
    // The painted light stays. The houses only warm the edge that is turned to
    // them, as much as they warm the snow at the same distance.
    const paint=make({...overlay,blendSrc:OneFactor,premultipliedAlpha:true,uniforms:{...u,arm,plate},fragmentShader:`${look}${lighting}
      void main(){
        vec2 at=on.xy/on.z;
        vec4 c=texture2D(arm,at,1.4*close);if(c.a<.004)discard;
        vec3 warm=vec3(0.);
        for(int i=0;i<10;i++){vec4 l=lamps[i];if(l.w<=0.)continue;vec3 v=l.xyz-w;float r2=dot(v,v);warm+=lampColour*l.w*max(0.,.25-.75*v.y/sqrt(r2+.01))/(1.+1.6*r2);}
        float under=1.-texture2D(arm,at-vec2(0.,.022),3.).a;
        vec3 lit=c.rgb+(c.rgb*1.6+.22*under*c.a)*warm;
        // The air over the town is on him too, the further out he reaches.
        gl_FragColor=vec4(mix(lit,air(lit/max(c.a,.01),away)*c.a,close),c.a);
      }`})
    // To the lens he is one figure: the arm gets half of the softness that the
    // rest of him has, or it would look cut out and laid on top.
    const tell=make({...stamp,depthWrite:true,uniforms:{arm,plate},fragmentShader:`${look}
      void main(){vec2 at=on.xy/on.z;if(texture2D(arm,at,1.4*close).a<.5)discard;gl_FragColor=vec4(0.,0.,0.,1./mix(1./away,1./plate,.55));}`})
    // Its shadow is as soft at the edge as it is high above the snow.
    this.dark=make({colorWrite:false,uniforms:{arm,plate,density:{value:1}},fragmentShader:`${look}uniform float density;
      void main(){
        vec2 at=on.xy/on.z;
        float a=smoothstep(.15,.85,texture2D(arm,at,3.6).a)*density;
        ${some}
      }`})
    // Across the band and along it, from the wrist to where it gets lost.
    this.dim=new ShaderMaterial({side:DoubleSide,colorWrite:false,uniforms:{density:this.dark.uniforms.density},
      vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 at;uniform float density;void main(){float a=(1.-smoothstep(.45,1.,abs(at.x)))*(1.-smoothstep(.2,.85,at.y))*density;${some}}`})
    ;[paint,tell].forEach((m,i)=>{const o=new Mesh(this.geometry,m);o.renderOrder=6+i;o.frustumCulled=false;this.root.add(o)})
    this.fist.setAttribute('position',this.place).setAttribute('lens',this.lens).setAttribute('uv',this.geometry.getAttribute('uv')).setIndex(index.slice(forearm.across*forearm.down*6))
    const along:number[]=[],strip:number[]=[]
    for(let i=0;i<=joints;i++){along.push(-1,i/joints,1,i/joints);if(i<joints)strip.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3)}
    this.limb.setAttribute('position',this.band).setAttribute('uv',new BufferAttribute(new Float32Array(along),2)).setIndex(strip)
    for(const o of [new Mesh(this.fist,this.dark),new Mesh(this.limb,this.dim)]){o.frustumCulled=false;o.layers.enableAll();this.shade.add(o)}
    this.root.visible=false
  }
  private readonly ray=new Vector3()
  // Along the line of sight, so that it stays exactly where the drawing has it.
  pose(c:PerspectiveCamera,b:number,seat:Seat,plate:number){
    const h=held(b),{ray,points}=this
    const sight=(u:number,v:number)=>{const [x,y]=seat(u,v);return ray.set(x,y,.5).unproject(c).sub(c.position).normalize()}
    // The desk is painted with him in it. Between the desk and the page on it
    // is behind the whole town.
    const {y:eye}=c.position,behind=(q:Vector3)=>Math.min(200,(eye+.085)/Math.max(.01,-q.y))
    // The paw is a little higher than the chimneys. Before he lifts it and
    // when he ducks, the arm is behind the town with him. Mixed as one over
    // distance, the sheet gets no folds that would collect shade. The forearm
    // stays behind the tall fir and comes round it only just before the wrist.
    const [gu,gv]=carry(h,grip[0],grip[1]),fall=Math.max(.02,-sight(gu,gv).y),high=sat(h.k*2.6),over=ramp(127.7,128,b)*(1-ramp(131.64,131.84,b))
    const near=Math.min(plate*1.1,(eye-mix(Math.max(4.1,.15*eye),4.8,high*high*(3-2*high))-h.over)/fall),tilt=mix(7,15,sat(h.k))
    const spot=(u:number,v:number,f:number)=>{
      const [x,y]=carry(h,u,v),k=Math.min(1,f),q=sight(mix(u,x,k),mix(v,y,k)),back=behind(q)
      const paws=Math.min(back,near+(f>1?((u-grip[0])*along[0]+(v-grip[1])*along[1])*tilt:1.6))
      const d=1/mix(1/back,1/paws,over*k**2.2)
      q.multiplyScalar(d).add(c.position)
    }
    // The lens only sees it come nearer with the reach. How high he lifts it
    // over the trees on the way must not pull the focus.
    const rest=Math.min(plate,(eye-4.8)/Math.max(.02,-sight(grip[0],grip[1]).y))
    points.forEach(([u,v,f],i)=>{
      spot(u,v,f);this.place.setXYZ(i,ray.x,ray.y,ray.z)
      this.lens.setX(i,1/mix(1/plate,1/rest,sat(h.k)*Math.min(1,f)**2.2))
    })
    // The middle of the forearm, and half its width to both sides of the light.
    const wide=sight(wrist[0],wrist[1]).clone().distanceTo(sight(wrist[0]+.045,wrist[1]))*near
    const middle=Array.from({length:joints+1},(_,i)=>{const t=i/joints,u=mix(wrist[0],elbow[0],t),v=mix(wrist[1],elbow[1],t);spot(u,v,far(u,v));return ray.clone()})
    middle.forEach((p,i)=>{
      const side=middle[Math.min(joints,i+1)].clone().sub(middle[Math.max(0,i-1)]).cross(this.sun).normalize().multiplyScalar(wide)
      this.band.setXYZ(i*2,p.x-side.x,p.y-side.y,p.z-side.z);this.band.setXYZ(i*2+1,p.x+side.x,p.y+side.y,p.z+side.z)
    })
    this.studio.value=plate;this.place.needsUpdate=this.lens.needsUpdate=this.band.needsUpdate=true
    // The shadow comes with the reach and goes with it.
    this.dark.uniforms.density.value=.86*sat(h.k*1.15)*over
  }
  get casts(){return this.root.visible&&this.dark.uniforms.density.value>.01}
  dispose(){for(const o of [this.geometry,this.fist,this.limb,this.dark,this.dim])o.dispose();this.texture.dispose()}
}
