import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {piers,embankment,lanterns as harbourLights,moorings,terrace} from '../src/astra/quayside.ts'
import {floatAt,launch} from '../src/astra/launch.ts'
import {terminal,through,clearance,lanterns} from '../src/astra/station.ts'
import {rooftops} from '../src/astra/roof.ts'
import {Build,metal} from '../src/astra/build.ts'
import {town,viaduct,spanning} from '../src/astra/town.ts'
import {bells,strings,headlamp,trackZ,rail,speed,place} from '../src/astra/route.ts'
import {arcade,piers as uprights,lantern} from '../src/astra/arcade.ts'
import {hits,step} from '../src/astra/cues.ts'
import {turn,valve,steam} from '../src/astra/steam.ts'
import {angle,coupling,rodPosition} from '../src/astra/express.ts'
import {locomotive,front,wheel,wheelBase,wheelRadius} from '../src/astra/streamliner.ts'
import {wire} from '../src/astra/harp.ts'
import {casting,swing} from '../src/astra/carillon.ts'

function check(b){
  const n=b.xyz.length/3
  assert(n>0&&Number.isInteger(n))
  assert.equal(b.pigment.length,4*n)
  assert.equal(b.normals.length,3*n)
  assert.equal(b.details.length,3*n)
  assert.equal(b.indices.length%3,0)
  for(const a of [b.xyz,b.normals,b.pigment,b.details])assert(a.every(Number.isFinite))
  assert(b.indices.every(i=>Number.isInteger(i)&&i>=0&&i<n))
  for(let k=0;k<3*n;k+=3){
    const a=b.normals
    assert(Math.abs(Math.hypot(a[k],a[k+1],a[k+2])-1)<1e-5)
  }
}

test('The city can be culled in complete, nonempty batches and has one landmark clock',()=>{
  let dial=0
  for(const b of town()){
    check(b)
    for(let j=0;j<b.xyz.length;j+=3){
      if(b.pigment[4*j/3+3]===7&&!b.details[j+2]&&b.normals[j+2]>.99)dial++
    }
  }
  assert.equal(dial,4)
  for(const b of viaduct())check(b)
  assert(strings.every(({z})=>spanning(z)))
})

test('Harbour ridges sit on their own house and each dormer lights only the front pane',()=>{
  const types=new Set()
  for(let i=0;i<80;i++){
    const b=new Build(),width=12.3+.38*i/80,depth=9.2+i%5,base=23
    rooftops(b,0,base,0,width,depth,3.48+(i%7),1107+i)
    check(b)
    let corners=0,top=base,bottom=base
    for(let j=0;j<b.xyz.length;j+=3){
      const [x,y,z]=b.xyz.slice(j,j+3)
      // Neighbouring centres are 13.33 m apart, including overhangs.
      assert.ok(Math.abs(x)<13.33/2&&Math.abs(z)<depth/2+.65)
      top=Math.max(y,top);bottom=Math.min(bottom,y)
      if(b.pigment[j*4/3+3]!==3)continue
      assert.ok(b.normals[j+2]>1-1e-6)
      assert.ok(y>base&&z>depth/2&&Math.abs(x)<width/2)
      corners++
    }
    types.add(corners)
    assert.ok(top>=base+3.17&&bottom<base)
  }
  assert.deepEqual([...types].sort(),[0,4,8])
})

test('The express enters the vaulted hall during the breach and has a clear line beyond it',()=>{
  const shell=locomotive().xyz
  const halfWidth=1.83,height=4.42
  assert(halfWidth<clearance)
  assert(shell.every((v,i)=>i%3===2||(i%3===1?v<height:Math.abs(v)<halfWidth)))
  const last=headlamp(43.3)[2]
  assert(last>through&&last<terminal)
  for(const {xyz:p,indices} of town()){
    for(let i=0;i<indices.length;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
      if(Math.min(p[a+2],p[b+2],p[c+2])>-285||Math.max(p[a+2],p[b+2],p[c+2])<last-1)continue
      if(Math.max(p[a+1],p[b+1],p[c+1])<rail||Math.min(p[a+1],p[b+1],p[c+1])>rail+height)continue
      assert(Math.max(p[a],p[b],p[c])<-halfWidth||Math.min(p[a],p[b],p[c])>halfWidth)
    }
  }
  const camera=new PerspectiveCamera(55,1,.08,900)
  for(let frame=30*60;frame<=37*60;frame++){
    place(camera,frame/60,16/9)
    const {x,y,z}=new Vector3(...lanterns()[0]).project(camera)
    assert(Math.abs(x)<.96&&Math.abs(y)<.96&&Math.abs(z)<1)
  }
})

test('Eight illuminated arches carry the train from the last string to the station',()=>{
  assert.equal(uprights[2].at,hits.plunge[0])
  assert.equal(uprights[6].at,hits.breach[0])
  assert(!spanning(terminal))
  assert(uprights.every(({z,at})=>spanning(z)&&Math.abs(z-trackZ(at))<1e-7))
  assert(Math.abs(uprights[0].at-hits.harp.at(-1)-step)<1e-6)
  const b=arcade(),lamps=new Map(),trace=[Infinity,-Infinity]
  let end=Infinity
  for(let i=0;i<b.xyz.length;i+=3){
    const [x,y,z]=b.xyz.slice(i,i+3)
    const material=b.pigment[i*4/3+3]
    end=Math.min(end,z)
    assert(y<rail)
    if(material===17){
      trace[0]=Math.min(trace[0],z);trace[1]=Math.max(trace[1],z)
    }else if(material===4){
      const at=b.details[i+2]
      const side=Math.sign(x)
      assert(Math.abs(Math.abs(x)-lantern.x)<.49)
      assert(Math.abs(Math.abs(y-lantern.y)-.51)<1e-6)
      assert(Math.abs(z-trackZ(at))<.49)
      lamps.set(at,(lamps.get(at)||0)|(side>0?1:2))
    }
  }
  assert.equal(end,terminal)
  assert.deepEqual([...lamps.keys()],uprights.slice(1).map(p=>p.at))
  assert([...lamps.values()].every(pair=>pair===3))
  for(const [i,{z}] of uprights.entries())assert(Math.abs(z-uprights[0].z+i*lantern.pitch)<1e-6)
  assert(trace[0]-uprights.at(-1).z<1&&uprights[0].z-trace[1]<1)
})

test('Harbour lamps sit on their posts and the two landings are clear',()=>{
  for(const span of piers){
    const b=new Build()
    embankment(b,span)
    const lamps=new Set()
    for(let i=0;i<b.xyz.length;i+=3){
      if(b.pigment[i*4/3+3]===4&&b.xyz[i+1]>5)lamps.add(b.xyz[i])
    }
    for(const [x,,z] of harbourLights(span)){
      assert.equal(z,terrace(span)+1.583)
      assert(moorings.every(v=>Math.abs(x-v)>6))
      for(const dir of [-1,1])assert(lamps.has(x+dir*.697/2))
    }
  }
})

test('Each moored boat rides the water without drifting into its pontoon',()=>{
  const g=new Group(),p=new Vector3()
  for(const x of moorings){
    const boat=launch(x===moorings[0])
    check(boat)
    let low=Infinity,high=-Infinity
    for(let f=29*60;f<39*60;f+=2){
      floatAt(g,x,f/60)
      low=Math.min(low,g.position.y);high=Math.max(high,g.position.y)
      let y0=Infinity,y1=-Infinity,z0=Infinity
      for(let i=0;i<boat.xyz.length;i+=3){
        p.fromArray(boat.xyz,i).applyMatrix4(g.matrix)
        y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);z0=Math.min(z0,p.z)
      }
      assert(y0<-.4&&y1>2.9)
      assert(z0>terrace(8)+5.43)
    }
    assert(high-low>.121&&high-low<.216)
  }
})

test('Bell lips coincide with the mallet, hang still until struck, and decay independently of the clappers',()=>{
  for(const bell of bells){
    const b=casting(bell.t)
    check(b)
    let touched=false
    for(let i=0;i<b.xyz.length;i+=3){
      const [x,y,z]=b.xyz.slice(i,i+3)
      if(Math.abs(y-.15)<1e-6&&x>.99999&&z===0)touched=true
    }
    assert(touched)
    for(const t of [bell.t-1,bell.t]){
      const p=swing(bell,t)
      assert(!p.housing&&!p.clapper)
    }
    const response=swing(bell,bell.t+.16)
    assert(response.housing<0&&response.clapper>0)
    assert(Math.abs(swing(bell,bell.t+7).housing)<.001)
  }
})

test('Each pane wraps toward the nose with an unbroken rim on each side of the express',()=>{
  const b=locomotive()
  const edges=[new Map(),new Map()]
  let curved=0,flat=0
  for(let i=0;i<b.xyz.length/3;i++){
    if(b.pigment[4*i+3]!==16)continue
    const [x,y]=b.xyz.slice(3*i,3*i+2)
    const [u,v,width]=b.details.slice(3*i,3*i+3)
    const [nx,,nz]=b.normals.slice(3*i,3*i+3)
    assert(x*nx>0&&nz<=1e-6)
    assert(u>=0&&u<=1&&v>=0&&v<=1)
    if(width<0)flat++;else curved++
    const set=edges[x<0?0:1]
    if(!u&&!v)set.set(width,(set.get(width)||0)+1)
    assert(Math.abs(y-(width<0?3.417-.914*v:3.804-.448*v))<1e-6)
  }
  assert.equal(curved,10*4*13)
  assert.equal(flat,4*4)
  assert.deepEqual(edges[0],edges[1])
  assert.equal(Array.from(edges[0].values()).reduce((a,b)=>a+b),7)
})

test('The lamp follows the nose, the wheels do not slip, and the rod meets its pin through each revolution',()=>{
  const b=locomotive()
  check(b)
  let lensZ=Infinity
  for(let i=0;i<b.xyz.length;i+=3){
    if(b.pigment[4*i/3+3]===4&&b.details[i+2]===15.8)lensZ=Math.min(lensZ,b.xyz[i+2])
  }
  assert.equal(lensZ,front)
  for(const i of wheelBase.keys())check(wheel(wheelRadius(i),1))
  for(let n=850;n<60*31;n++){
    const t=n/60
    assert.deepEqual(headlamp(t),[0,rail+2.72,trackZ(t)+lensZ])
    for(const side of [-1,1]){
      const a=coupling(t,side)
      const y=.961-a.length*Math.sin(a.angle)
      const z=a.z+a.length*Math.cos(a.angle)
      const [,py,pz]=rodPosition(t,side)
      assert(Math.abs(py-y)<1e-6)
      assert(Math.abs(pz+wheelBase[3]-wheelBase[2]-z)<1e-6)
      assert(a.z>6&&a.z<6.92)
      for(let i=0;i<wheelBase.length;i++){
        const d=angle(t,i,side)-angle(t+1/60,i,side)
        assert(Math.abs(d*wheelRadius(i)-speed/60)<1e-6)
      }
    }
  }
})

test('Steam releases at the grating, responds to each turn and drifts behind the engine',()=>{
  assert(Math.abs(turn*speed-2*Math.PI*wheelRadius(2))<1e-9)
  assert(Math.abs(turn-3*step)<1e-10)
  for(let i=2;i<=4;i++){
    const diameter=wheelRadius(i)*2
    assert(diameter*1.034<wheelBase[3]-wheelBase[2])
    assert(diameter*1.017<1.58)
  }
  const grate=locomotive().xyz.filter((_,j)=>j%3===1)
  const y=Math.max(...grate)
  for(let k=0;k<100;k++){
    const at=valve+k*.174,p=steam(at,0,k)
    assert.equal(p.density,0)
    assert(Math.abs(p.x)<.39&&Math.abs(p.y-rail-y)<.058)
    assert(Math.abs(p.z-trackZ(at)-5.205)<.31)
    let trail=0
    for(let j=1;j<=115;j++){
      const a=j/60,r=steam(at,a,k)
      assert(r.y>rail+y&&r.y>p.y)
      assert(r.z>trackZ(at+a)+4.9+trail)
      trail=r.z-trackZ(at+a)-4.9
      if(j===115)assert.equal(r.density,0)
    }
  }
  const power=t=>steam(t,.08,10).density
  assert(power(16)>power(16+turn)&&power(18*turn+16)>power(18.5*turn+16))
})

test('Every bridge string is fretted at the impact height and stays pinned to both anchors',()=>{
  for(const [i,s] of strings.entries()){
    const b=new Build()
    wire(b,s,i)
    check(b)
    const [x,h,z]=s.contact
    const floor=rail+.754,top=rail+s.height-.275
    assert(h>floor&&h<top)
    assert(Math.abs(rail+s.height-(rail+7.5+18*((z+179.2)/51.2)**2))<1e-5)
    const unique=new Set()
    for(let j=0;j<b.xyz.length;j+=3){
      const [u,y,v]=b.xyz.slice(j,j+3)
      assert(Math.abs(Math.hypot(u-x,v-z)-(.056+.029*(1-i/strings.length)))<1e-6)
      assert.equal(b.details[j],h)
      assert.equal(b.details[j+2],s.t)
      assert(Math.abs(b.details[j+1]-(y-floor)/(top-floor))<1e-6)
      unique.add(b.details[j+1])
    }
    assert(unique.size>28&&unique.has(0)&&unique.has(1))
  }
})

test('Oblique and vertical struts keep their normals and assigned materials',()=>{
  const b=new Build(),c=metal(0xefc157)
  for(const target of [[0,2,0],[7,2,-1],[0,-2,0],[0,0,17]]){
    b.beam([0,0,0],target,.2,.4,c)
    b.rod([0,0,0],target,.12,c,17,.22)
  }
  b.bead(1,2,3,.82,1,2,c)
  check(b)
  const g=b.geometry()
  assert(g.boundingSphere.radius>8.5)
  assert(b.pigment.every((channel,i)=>i%4!==3||channel===1))
  g.dispose()
})
