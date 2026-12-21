import test from 'node:test'
import assert from 'node:assert/strict'
import {casting,flat,floor} from '../src/november/workshop/castings.ts'
import {arm,forearm,digit,packing,release} from '../src/november/workshop/conveyor.ts'

const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b)

// Undo perspective division to measure the geometry in the moving camera's
// coordinates. A flat drawing scaled vertically cannot pass this check.
function camera(p,x,d,h){
  const [u,v]=p.project(x,d,h),k=p.scale(x,d,h)
  return [(u-p.principal[0])/k,(v-p.principal[1])/k,p.distance/k]
}

test('The rigid casting and tray keep their dimensions through the crane move and both match cuts',()=>{
  const start=packing(42)
  near(distance(start.project(start.x,0,start.lift),[536,421]),0)
  for(let i=0;i<=300;i++){
    const p=packing(42+i/60)
    for(const [x,h] of [[p.x,p.lift],[p.tray,0],[p.tray-111,0]]){
      const center=camera(p,x,0,h+36)
      for(const [u,d] of casting){
        near(distance(camera(p,x+u,d,h),center),Math.hypot(u,d,36))
      }
    }
    near(distance(camera(p,p.tray,0,0),camera(p,p.tray-111,0,0)),111)
    near(distance(camera(p,p.tray-182,-108,0),camera(p,p.tray+182,108,0)),Math.hypot(364,216))
  }
  const end=packing(47)
  for(const x of [-182,182])for(const d of [-108,108]){
    near(distance(end.project(end.tray+x,d,0),[end.tray+x,floor+d]),0)
  }
})

test('The pads meet the casting flats and the forearm clears the part and tool in three dimensions',()=>{
  for(const dir of [-1,1]){
    const depths=casting.filter(([x])=>x===dir*flat).map(([,d])=>d)
    assert.ok(Math.min(...depths)<=-13&&Math.max(...depths)>=13)
  }
  for(let i=0;i<=600;i++){
    const t=42+i/120,p=packing(t),[x,d,h]=p.grip
    const [shoulder,bend,wrist]=[p.shoulder,p.bend,p.wrist].map(p.space)
    near(distance(shoulder,bend),arm)
    near(distance(bend,wrist),forearm)
    const [pin,knee,pad]=digit(p.gap)
    near(distance(pin,knee),42)
    near(distance(knee,pad),41)
    if(t<=release){
      near(p.gap,flat)
      near(distance([x,d,h],[p.x,0,p.lift]),0)
    }else{
      assert.ok(p.gap>flat&&h>p.lift)
    }
    // Bound the casting and gripper by boxes. Allow for the width of
    // the forearm sleeve when testing the clearance of its centreline.
    const boxes=[[[p.x,0,p.lift+18],[48,74,18]],[[x,d,h+83],[39,15,10]]]
    const links=[]
    for(const dir of [-1,1]){
      boxes.push([[x+dir*(p.gap+7.5),d,h+14.5],[7.5,13,14.5]])
      for(const [a,b] of [[pin,knee],[knee,pad]]){
        links.push([x+dir*a[0],h+a[1],dir*(b[0]-a[0]),b[1]-a[1]])
      }
    }
    for(let j=0;j<=32;j++){
      const q=bend.map((n,i)=>n+(wrist[i]-n)*j/32)
      for(const [center,half] of boxes){
        const delta=q.map((v,k)=>Math.max(0,Math.abs(v-center[k])-half[k]))
        assert.ok(Math.hypot(...delta)>28,'clash at '+t)
      }
      for(const [u,v,dx,dz] of links){
        const k=Math.max(0,Math.min(1,((q[0]-u)*dx+(q[2]-v)*dz)/(dx*dx+dz*dz)))
        assert.ok(distance(q,[u+k*dx,d,v+k*dz])>37,'forearm crossed a finger at '+t)
      }
    }
  }
})
