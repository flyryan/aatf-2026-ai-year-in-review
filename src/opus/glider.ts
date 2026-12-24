import {BufferAttribute,BufferGeometry,Group,Mesh,Quaternion,Vector3,Euler} from 'three'
import {parts,nose,type Leaf} from '../december/fold.ts'
import {type Paper} from './paper.ts'
import {rgb,type V3} from './kit.ts'
import {unit} from './land.ts'
import {ramp,sat} from './clock.ts'
import {flex,fly} from './opening.ts'

// The plane's creases, with a little air between the layers of paper so
// that no two of them ever share a plane.
const angles=[Math.PI/4,Math.PI/8,.125],air=[.7,2.1,0]
function hinge([x,y,z]:V3,a:number,b:number):V3{
  const u=-Math.cos(a),v=Math.sin(a),c=Math.cos(b),s=Math.sin(b),dx=x-nose,dot=u*dx+v*y
  return [nose+dx*c+v*z*s+u*dot*(1-c),y*c-u*z*s+v*dot*(1-c),z*c+(u*y-v*dx)*s]
}
function point(f:Leaf,uv:readonly number[],progress:number[]):V3{
  let p:V3=[uv[0],uv[1],0]
  f.active.forEach((on,j)=>{if(on){p=hinge(p,angles[j]*f.side,progress[j]*f.side*(j===2?1.131:-Math.PI));p[2]+=air[j]*Math.min(1,progress[j]*3)}})
  p=hinge(p,0,-1.39*f.side*progress[3]);p[1]+=f.side*.5*progress[3]
  return p
}
// The red plane from the shot before, on the same creases, unfolding.
export class Glider{
  readonly root=new Group()
  // In the film it has a whole bar more to come in.
  early:false|'wide'|'upright'=false
  private geometry=new BufferGeometry()
  private xyz:Float32Array;private norm:Float32Array
  private index:[number,number][]=[]
  constructor(paint:Paper){
    parts.forEach((p,i)=>{for(let k=1;k<p.uv.length-1;k++)this.index.push([i,0],[i,k],[i,k+1])})
    const n=this.index.length
    this.xyz=new Float32Array(n*3);this.norm=new Float32Array(n*3)
    const c=rgb(0xfbf0d4),paper=new Float32Array(n*4),ink=new Float32Array(n*4),place=new Float32Array(n*2),rim=new Float32Array(n*4).fill(9)
    this.index.forEach(([i,k],v)=>{paper.set([...c,0],v*4);const q=parts[i].uv[k];place.set([q[0]*unit,q[1]*unit],v*2)})
    const g=this.geometry
    g.setAttribute('position',new BufferAttribute(this.xyz,3));g.setAttribute('normal',new BufferAttribute(this.norm,3))
    g.setAttribute('paper',new BufferAttribute(paper,4));g.setAttribute('ink',new BufferAttribute(ink,4))
    g.setAttribute('place',new BufferAttribute(place,2));g.setAttribute('rim',new BufferAttribute(rim,4))
    const m=new Mesh(g,paint);m.frustumCulled=false;m.layers.enable(1);this.root.add(m)
  }
  // Fold order: corner, corner, keel and wings. It opens the other way round.
  fold(b:number){
    const open=(a:number,c:number)=>1-ramp(a,c,b)
    return [open(5.75,6.9),open(4.95,6.1),open(3.55,4.9),open(3.4,4.6)]
  }
  pose(b:number){
    this.root.visible=b<7.4
    if(!this.root.visible)return
    const f=this.fold(b),p=this.xyz,n=this.norm
    if(this.early)f[2]-=flex(b)
    let floor=0
    const pts=this.index.map(([i,k]):V3=>{
      const q=point(parts[i],parts[i].uv[k],f)
      // The sheet's own up is z. Lift inner layers a hair off each other.
      const y=q[2]*unit;floor=Math.min(floor,y)
      return [q[0]*unit,y,-q[1]*unit]
    })
    pts.forEach((q,v)=>{p[v*3]=q[0];p[v*3+1]=q[1]-floor;p[v*3+2]=q[2]})
    const a=new Vector3(),c=new Vector3(),d=new Vector3()
    for(let v=0;v<pts.length;v+=3){
      a.set(...pts[v]);c.set(...pts[v+1]).sub(a);d.set(...pts[v+2]).sub(a);c.cross(d).normalize()
      for(let k=0;k<3;k++){n[(v+k)*3]=c.x;n[(v+k)*3+1]=c.y;n[(v+k)*3+2]=c.z}
    }
    this.geometry.getAttribute('position').needsUpdate=true;this.geometry.getAttribute('normal').needsUpdate=true
    if(this.early){fly(this.root,b,this.early==='upright');return}
    // In over the reader's shoulder, one lazy bank, down onto the desk.
    const u=sat((b+.6)/3.6),e=1-(1-u)**2.1,r=this.root
    const x=-34+34*e+7*Math.sin(Math.PI*u)*0,z=30*(1-e)**1.25-9*Math.sin(Math.PI*u)*(1-u)
    r.position.set(x,Math.max(.03,16*(1-e)**1.5+1.4*Math.sin(Math.PI*Math.min(1,u*1.0))*(1-u)),z)
    const land=1-sat((b-1.6)/1.5)
    r.quaternion.copy(new Quaternion().setFromEuler(new Euler(-.55*Math.sin(u*Math.PI*1.35)*land,.78*(1-e)-.0,-.32*land*(1-u*.4)+.12*Math.exp(-(((b-2.45)/.35)**2)),'YZX')))
  }
}
