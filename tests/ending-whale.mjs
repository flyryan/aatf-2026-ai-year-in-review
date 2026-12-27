import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Matrix4,Quaternion,Vector3} from 'three'

// Astra's whale on its way through the hall, without a graphics card: what its
// shader is given is asked, whoever works it out.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {Whale}=await load('/src/ending/films/whale.ts'),{whale:when,heard}=await load('/src/ending/films/clock.ts'),{course,dive}=await load('/src/ending/films/place.ts'),{raised}=await load('/src/ending/films/layout.ts')
const {finRest,finBase,finLength,spineLength}=await load('/src/astra/body.ts'),{Swim,leading}=await load('/src/astra/swim.ts')
const whale=new Whale(undefined),here=new Matrix4(),lifts=[raised(13,false),raised(13,true)],frame=1/60
const bones=()=>whale.mesh.material.uniforms.joints.value
const pose=(t,lift=lifts[0])=>whale.pose(t,Math.max(44.4,heard(Math.max(t,12.8))),here,lift)
const body=(j,p)=>new Vector3(...p).applyMatrix4(bones()[j]).applyMatrix4(bones()[0].clone().invert())
const hall=(j,p)=>new Vector3(...p).applyMatrix4(bones()[j]).applyMatrix4(whale.place.into.value)
const tips=[[19,[-8.4,0,0]],[27,finRest(1,1)],[34,finRest(-1,1)]],turn=j=>new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(bones()[j]))

test('its tail beats and both flippers row while one sees all of it',()=>{
  // The flippers are out of the glass at 14.2 s and the tail at 15 s. From 16.1 s on
  // we are too close to see either of them.
  const low=[9,9,9],high=[-9,-9,-9]
  for(let t=14.2;t<16.1;t+=frame){pose(t);tips.forEach(([j,p],i)=>{if(!i&&t<15)return;const {y}=body(j,p);low[i]=Math.min(low[i],y);high[i]=Math.max(high[i],y)})}
  const way=low.map((v,i)=>high[i]-v)
  // The body is 16 units long. The flipper inside the bend braces itself and rows less.
  assert(way[0]>2.4&&way[0]<5,'tail '+way[0]);assert(way[1]>2&&way[2]>1.2,'flippers '+way.slice(1))
})
test('it comes out of the glass as the picture has it, and goes under on the fifth note',()=>{
  const film=new Swim()
  for(const lift of lifts){
    pose(12.85,lift);film.pose(heard(12.85))
    bones().forEach((b,j)=>assert(b.elements.every((v,i)=>Math.abs(v-film.bones[j].elements[i])<1e-6),'joint '+j))
    for(const [t,...p] of course.filter(([t])=>t>12.8&&t<when.gone)){
      pose(t,lift);const n=hall(0,leading)
      assert(Math.hypot(n.x-p[0],n.z-p[2])<1e-6&&n.distanceTo(whale.nose)<1e-6,'nose at '+t)
      if(t>15.6)assert(Math.abs(n.y-p[1])<1e-6)
    }
    pose(when.dive,lift);assert(hall(0,leading).distanceTo(new Vector3(...dive))<1e-6)
  }
})
test('it swims without a jerk, a kink or a flipper in its side, on every shape',()=>{
  const seen=()=>[[0,[2,1.4,0]],[10,[-4,0,0]],...tips].map(([j,p])=>hall(j,p))
  for(const lift of lifts){
    let a,b
    for(let t=12.85;t<when.gone+.9;t+=frame){
      pose(t,lift);const c=seen()
      // Metres in a second, and how much of that it gains in one frame.
      if(a)c.forEach((p,i)=>{
        const fast=p.distanceTo(b[i])/frame,gains=p.clone().add(a[i]).addScaledVector(b[i],-2).length()/frame
        assert(fast<9&&gains<.8,`part ${i} at ${t.toFixed(2)}: ${fast.toFixed(1)}, ${gains.toFixed(2)}`)
      });[a,b]=[b,c]
      for(let j=1;j<spineLength;j++)assert(turn(j).angleTo(turn(j-1))<.28,`joint ${j} at ${t.toFixed(2)}`)
      for(const side of [-1,1])for(let i=2;i<finLength;i++){
        const p=body(finBase(side)+i,finRest(side,i/(finLength-1)))
        assert(side*p.z>0&&Math.hypot(p.z/1.56,p.y/1.65)>1.05,`flipper ${side} at ${t.toFixed(2)}`)
      }
    }
  }
})
test('the same second is the same picture, jumped to or played',()=>{
  pose(15.5);const first=bones().map(b=>b.elements.slice()),into=whale.place.into.value.elements.slice()
  pose(13);pose(17,lifts[1]);pose(15.5)
  assert.deepEqual(bones().map(b=>b.elements.slice()),first);assert.deepEqual(whale.place.into.value.elements.slice(),into)
})
