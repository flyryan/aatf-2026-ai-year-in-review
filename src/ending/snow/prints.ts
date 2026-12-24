import {BoxGeometry,CatmullRomCurve3,DoubleSide,Group,Mesh,Matrix4,PlaneGeometry,Quaternion,ShaderMaterial,Vector3,type Texture} from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {Kit} from '../station.ts'
import {rand,mix,smooth} from '../../stage/math.ts'
import {brass} from '../world/pane.ts'
import {lighting} from '../world/air.ts'
import {lit,noise,tone} from '../world/glsl.ts'
import type {Panel} from '../world/light.ts'
import type {Strand} from './gold.ts'
import {at,quiet} from './times.ts'
import study from './study.json' with {type:'json'}

// Ten single pictures of the study clip on the red line, a third of a second
// apart. The gold strands are the points marked by hand in study.json, every
// fourth frame, stretched out along the line: time became a place.
export const count=study.prints.length
const wide=.90,tall=wide*study.crop[3]/study.crop[2],white=.024
const radius=12,first=-.2,last=.62,centre=new Vector3(-10.76,0,-7.78)
export const height=1.60
// Along the arc, 0 is the first print and 1 the last.
export function onArc(u:number,off=0,y=height,to=new Vector3()){
  const a=mix(first,last,u),r=radius-off
  return to.set(centre.x+r*Math.cos(a),y,centre.z-r*Math.sin(a))
}
export const turn=(u:number)=>-Math.PI/2+mix(first,last,u)
const swing=(i:number,t:number)=>.035*Math.sin(t*1.05+i*1.7)+.018*Math.sin(t*2.3+i*2.9)
const rope=height+tall/2+white+.030
// The line sags between two prints and is drawn up a little at each.
export const line=()=>Array.from({length:(count-1)*4+1},(_,i)=>{
  const u=i/((count-1)*4),k=i%4/4
  return onArc(u,.004,rope-.018*Math.sin(Math.PI*k)).toArray() as [number,number,number]
})
// From print to print the hands move by a finger's breadth. The strands pass
// through the marks at each print; between prints the way there is drawn wider,
// so that the eye can follow it.
const wider=2.3
// Marks → a smooth track for each point, in parts of the print.
const tracks=study.points.map((_,j)=>new CatmullRomCurve3(study.marks.map(m=>new Vector3(
  (m[j][0]-study.crop[0])/study.crop[2]-.5,.5-(m[j][1]-study.crop[1])/study.crop[3],0)),false,'centripetal'))
export function track(j:number,frame:number,to=new Vector3()){
  const k=(frame-study.first)/study.step/(study.marks.length-1)
  return tracks[j].getPoint(Math.max(0,Math.min(1,k)),to)
}
export const hung=(i:number)=>5.5+.2*i
export const passes=(i:number)=>at.prints+i*at.apart
const before=new Vector3(),after=new Vector3()
export function place(j:number,u:number,lift:number,to=new Vector3()){
  const n=u*(count-1),i=Math.min(count-2,Math.floor(n)),f=mix(study.prints[0],study.prints[count-1],u),k=track(j,f)
  const base=track(j,study.prints[i],before).lerp(track(j,study.prints[i+1],after),n-i)
  k.sub(base).multiplyScalar(wider).add(base)
  const a=mix(first,last,u)+k.x*wide/radius
  const r=radius-lift
  return to.set(centre.x+r*Math.cos(a),height+k.y*tall,centre.z-r*Math.sin(a))
}
export function strands(ahead:number):{strands:Strand[],ends:Vector3[]}{
  const n=(count-1)*24,ends:Vector3[]=[]
  // Wrist and fingertips lead. Knuckle, far hand and thumb are thinner.
  const thick=[.0105,.0048,.0088,.0072,.0062,.0040],power=[1,.55,1,.8,.8,.5]
  const strands=study.points.map((_,j)=>{
    const path:Vector3[]=[],when:number[]=[]
    for(let i=-10;i<=n;i++){
      const u=i/n
      // Close over the paper at a print, a little off it in between.
      const k=Math.abs(Math.sin(Math.PI*u*(count-1))),lift=.026+.040*k*k*(.6+.5*rand(j+3))
      const p=place(j,Math.max(0,u),lift)
      if(i<0)p.add(new Vector3(.02*i*(j-2.5)*.3,-.012*i*i*.1+(.05*i*(j%2?1:-1))*.3,-.07*i))
      path.push(p);when.push(at.prints-ahead+u*(count-1)*at.apart)
    }
    ends.push(path[path.length-1].clone())
    return {path,when,width:thick[j],power:power[j]}
  })
  return {strands,ends}
}

export class Prints{
  readonly group=new Group()
  private readonly papers:Mesh<PlaneGeometry,ShaderMaterial>[]=[]
  private readonly clips:Mesh
  private readonly each:number
  private readonly forget:(()=>void)[]=[]
  private readonly panels:Panel[]=[]
  constructor(kit:Kit,map:Texture){
    const W=wide+white*2,H=tall+white*2+.05
    for(let i=0;i<count;i++){
      const paper=new Mesh(new PlaneGeometry(W,H,18,12),new ShaderMaterial({side:DoubleSide,
        uniforms:{...lighting(kit.lights,kit.air),map:{value:map},cell:{value:[i%3,Math.floor(i/3)]},swing:{value:0},seed:{value:i},gain:{value:0},warm:{value:0},calm:{value:1},marks:{value:Array.from({length:6},(_,j)=>track(j,study.prints[i]).clone())}},
        vertexShader:/* glsl */`uniform float swing;uniform float seed;varying vec2 at;varying vec3 w;varying vec3 n;
void main(){at=uv;vec3 p=position;float hang=1.-uv.y;
  // Paper keeps a memory of having been rolled, and it moves in the draught.
  float curl=-.030*abs(sin(seed*2.1+1.))*(uv.x-.5)*(uv.x-.5)*4.-.020*hang*hang*abs(sin(seed*3.7));
  float z=swing*hang*1.1+curl+.006*hang*sin(uv.x*5.+seed+swing*30.);
  vec3 m=normalize(vec3(-(-.030*abs(sin(seed*2.1+1.))*8.*(uv.x-.5)+.03*hang*cos(uv.x*5.+seed+swing*30.)),swing*1.1/${H.toFixed(3)},1.));
  p.z+=z;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*m);gl_Position=projectionMatrix*viewMatrix*q;}`,
        fragmentShader:/* glsl */`uniform sampler2D map;uniform vec2 cell;uniform float gain;uniform float warm;uniform float calm;uniform float seed;uniform vec3 marks[6];varying vec2 at;varying vec3 w;varying vec3 n;${tone}${noise}${lit}
float to(vec2 p,int a,int b){vec2 s=marks[a].xy*vec2(${wide.toFixed(4)},${tall.toFixed(4)}),d=marks[b].xy*vec2(${wide.toFixed(4)},${tall.toFixed(4)})-s;return length(p-s-d*clamp(dot(p-s,d)/dot(d,d),0.,1.));}
void main(){
  vec3 ray=normalize(w-cameraPosition),m=normalize(n);bool front=dot(ray,m)<0.;if(!front)m=-m;
  vec2 p=(at-.5)*vec2(${W.toFixed(4)},${H.toFixed(4)})-vec2(0.,.025);
  vec2 q=p/vec2(${wide.toFixed(4)},${tall.toFixed(4)})+.5;
  vec3 paper=vec3(.86,.77,.62)*(.92+.10*fbm(at*vec2(60.,50.)+seed*7.));
  vec3 c=paper*(lightAt(w,m,.35)*.9+vec3(.030,.034,.042)+gain*.20);
  if(front&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec2 s=(cell+vec2(q.x,1.-q.y))/vec2(3.,4.);s.y=1.-s.y;
    vec3 k=texture2D(map,s).rgb;
    c=k*(gain+lightAt(w,m,.35)*.55);
    c=mix(c,c*vec3(1.12,.96,.72),warm*.25);
    // What was marked on this picture: wrist, knuckle, fingertip, and the way
    // from one to the next.
    float l=min(min(to(p,0,1),to(p,1,2)),min(to(p,3,4),to(p,3,5))),fine=fwidth(p.x)+.0006;
    float drawn=smoothstep(.0011+fine,.0011,l)*.75;
    for(int i=0;i<6;i++){float d=length(p-marks[i].xy*vec2(${wide.toFixed(4)},${tall.toFixed(4)}));
      drawn=max(drawn,smoothstep(.0075+fine,.0075,d)*(1.-.8*smoothstep(.0052+fine,.0052,d)*step(.0036,d)));}
    c=mix(c,vec3(1.,.63,.21)*1.5,drawn*warm);
  }else if(!front)c*=.5;
  // The surface is satin: the lights of the hall run over it.
  c+=seen(w,reflect(ray,m),.30,-1)*(.035+.40*pow(1.-clamp(-dot(ray,m),0.,1.),4.));
  gl_FragColor=vec4(c*calm,1.);}`}))
      const u=i/(count-1);onArc(u,0,height+.0,paper.position);paper.position.y+=-.025
      paper.rotation.y=turn(u)
      const panel:Panel={object:paper,w:wide,h:tall,power:0,picture:map}
      this.papers.push(paper);this.group.add(paper);this.panels.push(panel)
    }
    // Two small brass pegs hold each print.
    const pegs:BoxGeometry[]=[]
    const m=new Matrix4(),q=new Quaternion(),p=new Vector3(),one=new Vector3(1,1,1),up=new Vector3(0,1,0)
    for(let i=0;i<count*2;i++){
      const u=Math.floor(i/2)/(count-1),side=(i%2?1:-1)*wide*.40
      q.setFromAxisAngle(up,turn(u));p.set(side,rope-height-.022,.004).applyQuaternion(q).add(onArc(u))
      pegs.push(new BoxGeometry(.020,.086,.030).applyMatrix4(m.compose(p,q,one)))
    }
    this.clips=new Mesh(mergeGeometries(pegs),brass(kit));pegs.forEach(g=>g.dispose());this.group.add(this.clips)
    this.each=this.clips.geometry.index!.count/count
  }
  update(t:number,now:number,visible:boolean,phone:boolean){
    this.group.visible=visible
    let hanging=0;while(hanging<count&&t>hung(hanging))hanging++
    this.clips.geometry.setDrawRange(0,this.each*hanging)
    this.papers.forEach((p,i)=>{
      const u=p.material.uniforms,on=smooth(passes(i)-3.6,passes(i)-1.4,t),since=Math.max(0,t-hung(i)),gone=smooth(at.last+1.2,at.last+3.6,t)
      u.swing.value=swing(i,now)*.55+.34*Math.exp(-1.9*since)*Math.cos(5.2*since);p.visible=t>hung(i)
      u.gain.value=on*(1-.78*gone)*.92;u.warm.value=smooth(passes(i)-.36,passes(i)-.1,t);u.calm.value=1-.62*quiet(t,phone)
      this.panels[i].power=p.visible?u.gain.value*.8:0
    })
  }
  dispose(){
    this.forget.forEach(f=>f())
    for(const p of this.papers){p.geometry.dispose();p.material.dispose()}
    this.clips.geometry.dispose();(this.clips.material as ShaderMaterial).dispose()
  }
}
