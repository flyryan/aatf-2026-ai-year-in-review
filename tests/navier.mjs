import test from 'node:test'
import assert from 'node:assert/strict'
import {h,A,D,XR,qAt,velocity,core,trace,streamlines,scale} from '../src/september/streamlines.ts'

import {segments,makeFlow,projector,openingPose,diameter} from '../src/september/flow-map.ts'

const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*(1+Math.abs(b)),a+' != '+b)
test('A.7 profile is sampled before collapse, off axis and inside the reference region',()=>{
  assert.throws(()=>core(0))
  assert.throws(()=>qAt(.1,0))
  assert.throws(()=>velocity(0,1))
  assert.throws(()=>velocity(3,.02))
  for(const tau of [1,.75,.1,.001,.000001]){
    for(const Z of [-2.3,-.82,-.1,0,.02,1,2.3]){
      const {width,height,speed,angle}=core(tau)
      const r=1.3*width,z=Z*height
      const {ur,uz,ut,omega,q}=velocity(r,z,tau),steady=velocity(1.3,Z)
      near(q-z*z*q**(2*h),tau)
      near(q,tau*steady.q)
      near(ut,speed*steady.ut)
      near(uz,speed*steady.uz)
      near(ur,steady.ur/width)
      near(omega*tau,angle*steady.omega)
      near(height,tau**D); near(speed,tau**(-A))
      // Independent numerical check of the incompressibility constraint
      // in cylindrical coordinates, including the symmetry plane.
      const dr=width*1e-5,dz=height*1e-5
      const flux=x=>x*velocity(x,z,tau).ur
      const divR=(flux(r+dr)-flux(r-dr))/(2*dr*r)
      const divZ=(velocity(r,z+dz,tau).uz-velocity(r,z-dz,tau).uz)/(2*dz)
      near(tau*(divR+divZ),0,1e-8)
    }
  }
})
test('r²u_z is constant, spin is one way and flow exits both ends',()=>{
  const streams=streamlines()
  assert.equal(streams.length,117)
  for(const {points,time,theta,omega,direction} of streams){
    let invariant
    for(let i=0;i<points.length;i++){
      const [x,y,z,pen]=points[i].map(v=>v/scale)
      const r=Math.hypot(x,y)
      const v=velocity(r,z)
      assert.ok(r>0&&r*r/(2*v.q)<=XR&&pen>=0)
      if(i===0){
        invariant=r*r*v.uz
        assert.ok(v.ur<0)
      }else{
        near(r*r*v.uz,invariant)
        assert.ok(time[i]>time[i-1]&&theta[i]>theta[i-1])
      }
      near(v.omega,omega[i])
      assert.equal(Math.sign(v.uz),direction)
    }
  }
})
test('time and azimuth quadrature converge and match a velocity tangent',()=>{
  for(const side of [1,-1]){
    const steps=2048
    const path=n=>trace(2,.018*side,2.32*side,.7,n)
    const full=path(steps),a=path(176).at(-1),b=full.at(-1)
    near(a.time,b.time,1e-7); near(a.theta,b.theta,1e-7)
    for(let i=1;i<steps;i+=11){
      const {z,r}=full[i]
      const v=velocity(r,z)
      const d=k=>(full[i+1][k]-full[i-1][k])/(full[i+1].time-full[i-1].time)
      near(d('r'),v.ur,5e-6);near(d('theta')*r,v.ut,5e-6);near(d('z'),v.uz,5e-6)
    }
  }
})

test('screen lookup preserves the integrated path and the same camera after a seek',()=>{
  const map=makeFlow(),rows=streamlines()
  const straight=projector(map,{...openingPose(34),perspective:0,tau:1,tilt:0,azimuth:0})
  for(const [i,curve] of rows.entries()){
    for(const s of [0,.5,1]){
      const [x,y,z]=curve.points[s*(curve.points.length-1)]
      const sample=straight(i,s)
      near(sample.x*diameter,x,2e-6)
      near(sample.y*diameter,z,2e-6)
      near(sample.z*diameter,y,2e-6)
      near(map.clocks[(segments+1)*i+segments*s],curve.time[s*(curve.time.length-1)],1e-6)
    }
  }
  for(const t of [27,28.5,33,35.42,36,39.25,28.5]){
    const at=projector(map,openingPose(t))
    for(let i=0;i<map.count;i++)for(let j=0;j<segments;j+=7){
      const {x,y,depth}=at(i,j/segments)
      assert.ok(Math.abs(x)<.5&&Math.abs(y)<.6&&depth>=0&&depth<=1)
    }
  }
})
