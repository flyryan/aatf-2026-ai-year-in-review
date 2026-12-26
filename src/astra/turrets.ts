import {Float32BufferAttribute,type BufferGeometry} from 'three'
import {rand,TAU} from '../stage/math.ts'
import {Build,type Surface} from './build.ts'
import {jointAt} from './body.ts'
import {hits} from './cues.ts'
import type {Pt} from './route.ts'

// Five belfries answer the five strokes of the pencil. Scattered
// around the crown, from the short western turret to the tall keep.
export const towers=[
  [-2.42,.013,2.78,.179], [2.49,.172,3.092,.185],
  [-1.41,-.187,3.504,.229], [1.416,-.109,3.934,.25],
  [-.134,.03,4.504,.341]
].map(([x,z,top,r],i)=>({x,z,top,r,appear:hits.crown[i],flash:hits.song[i],lantern:top-r*3.64}))

export function birth(x:number,y:number,z:number,tower?:typeof towers[number]){
  const base=41.206+.094*x+.067*z
  if(!tower)return base+(y-.993)*.72
  const root=41.382+.094*tower.x+.067*tower.z
  return root+(y-1.182)*(tower.appear-root)/(tower.top-1.182)
}

const ink=0x172548,stone:Surface=[0xcba484,1],lightStone:Surface=[0xe7c18f,1]
const gold:Surface=[0xf9b459,2],slate:Surface=[0x3095aa,3],tile:Surface=[0xba533b,3]
const snow:Surface=[0xe1f4fc,4],lit:Surface=[0xffbf50,5],cloth:Surface=[0xe94434,6]
const cliff:Surface=[0x447898,7],pine:Surface=[0x168586,8]
export const spring:Pt=[-.848,1.526,1.399]
const salt:Surface=[0x84e8ff,9]
const carriage:Surface=[0x553647,1]

function lighthouse(b:Build,i:number){
  const {x,z,r,top,lantern:y}=towers[i]
  const start=1.002-.076*Math.abs(x)
  const ring=(bottom:number,high:number,r0:number,r1:number,s:Surface,n=10)=>
    b.rod([x,bottom,z],[x,high,z],r0*r,s,n,r1*r)
  const rim=(h:number,width:number,material:Surface,height=.103)=>
    ring(y+r*h,y+r*(h+height),width,width,material)

  // Taper the tower down into its stone foot. The two floors have
  // different spacing and real openings in the lantern on top.
  ring(start,y-.862*r,1.134,.84,i%2?stone:lightStone)
  ring(y-.986*r,y-.691*r,.859,1.083,carriage)
  rim(-.749,1.107,gold,.051)
  rim(-.705,1.132,stone,.19)
  rim(-.522,1.025,ink)
  rim(-.464,1.08,snow,.076)
  ring(y-.396*r,y+.567*r,.667,.667,lit)
  for(let j=0;j<10;j++){
    const angle=TAU*(j-.5)/10,c=Math.cos(angle),s=Math.sin(angle)
    const a=x+.877*r*c,h=z+.877*r*s
    b.rod([a,y-.421*r,h],[a,y+.55*r,h],r*.112,stone,6,r*.098)
    const lo=y-r*(i===4?2.66:2.34)
    const u=x+.983*r*c,v=z+.983*r*s
    const point=(w:number,height:number,d=0):Pt=>[u-r*s*w+c*d,lo+r*height,v+r*c*w+s*d]
    b.face(point(.132,0),point(-.132,0),point(-.132,.694),point(.132,.694),ink)
    b.face(point(.061,.049,.006),point(-.061,.049,.006),point(-.061,.572,.006),point(.061,.572,.006),lit)
    b.tri(point(.13,.689),point(-.13,.689),point(0,.873),ink)
  }
  rim(.478,1.03,ink,.14)
  rim(.562,1.209,gold,.069)
  rim(.632,1.198,snow,.075)
  // Two breaks in the slope of the roof catch the reflected lights.
  const roof=i===0||i===3?slate:tile
  ring(y+r*.705,y+r*.946,1.275,.902,roof)
  ring(y+r*.944,y+r*1.896,.904,.391,roof)
  ring(y+r*1.894,y+r*2.537,.395,.092,roof)
  rim(.935,.971,gold,.042)
  rim(1.866,.431,gold,.046)
  ring(y+2.426*r,top,.069,.019,gold,5)
  b.bead(x,y+2.581*r,z,r*.132,r*.186,r*.132,gold,8,5)
  b.bead(x,top,z,.031,.043,.031,lit,6,4)

  // The pennant's leading edge stays sewn to the spar.
  if(i===4){
    const v=(u:number,t:number):Pt=>[x-u*.67,top-.055-t*(.199-.038*u),z]
    for(let j=0;j<18;j++){
      const u=j/18,w=(j+1)/18
      b.face(v(u,1),v(w,1),v(w,0),v(u,0),cloth)
    }
  }
}

function hall(b:Build,x:number,z:number,w:number,height:number,front:number,rows:number,id:number){
  const y=.89+.038*x
  const roof=height+w*(.338+.171*rand(18.42+id*7))
  const plaster:Surface=[[0xd9a478,0xc9936c,0xd3b58c,0xe5ac82,0xdba16c][id%5],1]
  b.taper(x,y,z,w*.979,front,height,w,front,plaster,ink)
  b.box(x,height-.025,z,w*1.07,.056,front+.055,carriage)
  b.box(x,height+.022,z,w*1.12,.033,front+.085,gold)
  b.taper(x,height+.035,z,w*1.148,front+.117,roof,w*.041,front*.901,id%3?tile:slate)
  b.box(x,roof,z,w*.079,.041,front*.94,snow)
  const count=w>.716?4:id%2?3:2
  for(let h=0;h<rows;h++){
    const y=height-h*.244-.193
    const frontZ=z+front/2
    b.box(x,y-.091,z,w*1.02,.024,front+.042,carriage)
    b.box(x,y-.11,z,w*1.021,.021,front+.044,lightStone)
    for(let j=0;j<count;j++){
      const q=x+w*((j+.5)/count-.5)
      b.box(q,y,z+front/2,.089,.147,.014,ink)
      b.box(q,y+.005,frontZ+.009,.054,.101,.011,(id+h+j)%6?lit:carriage)
      b.box(q,y+.024,frontZ+.017,.063,.013,.006,carriage)
      b.box(q,y-.075,frontZ+.024,.124,.017,.055,lightStone)
      b.tri([q-.042,y+.074,z+front/2+.01],[q+.042,y+.074,z+front/2+.01],
        [q,y+.105,z+front/2+.01],ink)
    }
  }
  for(const d of [-1,1]){
    const y=height-.245
    b.box(x+w*.49*d,y,z,.044,.51,front+.037,lightStone)
    b.box(x+w*.44*d,y,z+front*.49,.03,.51,.039,carriage)
    b.beam([x+w*.57*d,height+.045,z+front*.51],[x,roof,z+front*.47],.04,.024,gold,[0,0,1])
  }
  b.box(x+w*.23,height+w*.234,z-.041,.077,.236,.084,stone)
  b.box(x+w*.23,height+w*.355,z-.041,.106,.036,.115,snow)
}

function ground(b:Build){
  // The island is inset into the back. The lip of the cliff projects
  // out past the arch, so water can fall clear of the animal.
  const rings=12,panels=67
  function hill(v:number,j:number):Pt{
    const a=TAU*(j%panels)/panels
    const r=Math.sin(v*1.871)
    const w=.944+.046*Math.sin(a*13)+.135*rand((j%panels)*4.73+1)
    const x=Math.cos(a)*3.116*w*r
    const z=Math.sin(a)*1.18*r*w*(1+x*.044)
    const cap=1.948+.069*x+.079*Math.cos(2.91*x)-.152*Math.sin(2.53*z)
    const cliff=1.33*v**2.74+.223*Math.cos(a*19)*v*v+.161*rand((j%panels)*8.14+51)*v
    return [x,cap-cliff,z]
  }
  for(let j=0;j<panels;j++){
    for(let k=0;k<rings;k++){
      const u=k/rings,v=(k+1)/rings
      const a=hill(u,j),c=hill(v,j),d=hill(v,j+1),e=hill(u,j+1)
      const color=u>.479+.159*rand(8+j*.76)?cliff:pine
      b.tri(a,d,c,color)
      if(k)b.tri(a,e,d,color)
    }
    const p=hill(1,j),q=hill(1,j+1)
    const low=(p:Pt):Pt=>[p[0]*.78,.51,p[2]*.8]
    b.face(p,q,low(q),low(p),cliff)
  }
  for(let j=0;j<61;j++){
    const a=TAU*j/61
    const u=rand(j*56+9)
    const [x,y,z]=hill(.386+.205*rand(83+j*13.7),Math.floor(j*panels/61))
    if(Math.abs(x+.83)<.481&&Math.sin(a)>.48)continue
    const h=.186+.504*u,r=h*.258
    for(let k=0;k<3;k++){
      const px=x+.019*Math.cos(k*8+a),pz=z+.01*k
      const level=y+h*(.254*k-.139)
      const rad=r*(1-k*.151)
      b.rod([px,level,pz],[px,level+h*.573,pz],rad,pine,6,.001)
      b.rod([px,level+.063*h,pz],[px,level+h*.487,pz],rad*.943,pine,6,.001)
    }
    b.rod([x+.019*Math.cos(16+a),y+h*.744,z+.02],[x+.019*Math.cos(16+a),y+h*.96,z+.02],r*.253,snow,6,.001)
  }
  // Side walls and a passage through the near cliff.
  const [archX,h,z]=spring
  b.taper(archX,.919,.978,.277,.221,h-.052,.655,.789,cliff)
  b.box(archX,h-.025,1.042,.662,.072,.71,stone)
  b.box(archX,h,.993,.342,.024,.811,salt)
  b.box(archX,h+.116,.983,.349,.23,.104,ink)
  for(const direction of [-1,1]){
    const x=archX+direction*.206
    b.box(x,h+.153,1.124,.095,.369,.375,stone)
    b.box(x,h+.318,1.117,.142,.047,.45,gold)
    b.box(x,h+.053,z-.246,.154,.112,.483,lightStone)
  }
  const path:Pt[]=[]
  for(let j=0;j<=16;j++){
    const angle=TAU*.5*j/16
    const u=Math.cos(angle),v=Math.sin(angle)
    path.push([archX+.204*u,h+.329+.192*v,1.278])
  }
  b.wire(path,.056,lightStone)
  b.wire(path.map(([x,y,z])=>[x,y,z+.047]),.016,gold)
  b.box(archX,h+.516,1.266,.099,.128,.129,lightStone)
}

export function palace(){
  const work=raising()
  for(;;){const {done,value}=work.next();if(done)return value}
}
export function* raising():Generator<void,BufferGeometry>{
  const b=new Build(),fix:number[]=[]
  const place=(j:number,tower?:typeof towers[number],x?:number)=>{
    const n=j*3,a=b.xyz[n],y=b.xyz[n+1],z=b.xyz[n+2]
    fix.push(jointAt(x??a),tower?.flash??-60,birth(a,y,z,tower))
  }
  const rigid=(x:number,f:()=>void,tower?:typeof towers[number])=>{
    const base=b.xyz.length/3
    f()
    for(let j=base;j<b.xyz.length/3;j++)place(j,tower,x)
  }
  ground(b)
  for(let j=0;j<b.xyz.length/3;j++)place(j)
  yield
  const houses=[
    [-1.855,.252,.58,2.104,.421,2],[-.856,-.071,.741,2.404,.528,2],
    [-.354,.515,.561,2.194,.441,1],[.453,.222,.696,2.747,.65,3],
    [.954,.571,.491,2.384,.439,2],[1.863,.147,.617,2.167,.483,1],
    [2.238,.331,.47,1.96,.327,1]
  ]
  houses.forEach(([x,z,w,h,d,n],i)=>rigid(x,()=>hall(b,x,z,w,h,d,n,i)))
  yield
  for(const [i,tower] of towers.entries()){
    if(i===towers.length>>1)yield
    rigid(tower.x,()=>lighthouse(b,i),tower)
  }
  yield
  const geometry=b.geometry()
  geometry.setAttribute('fix',new Float32BufferAttribute(fix,3))
  return geometry
}
