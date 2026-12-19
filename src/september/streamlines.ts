import {rand,smooth} from '../stage/math.ts'

// Finite Time Blowup for Navier–Stokes, §§2.1, 3.1, 4.1 and (A.7).
// Render the paper's explicit *reference* field on an annulus away
// from the axis. The diagram doesn't attempt to construct the corrections,
// outer region or regular axis of the existence proof.
// Illustration parameters. The existence proof orders unspecified constants
// asymptotically and supplies no single set of plot values.
export const h=.004
export const A=.5+h, D=.5-h
export const XR=3, P=11.25, scale=2.15
export const elevation=.351
export type Sample=[x:number,y:number,z:number,r:number]
export type Stream={
  family:number,id:number,direction:number,hue:number,speed:number,
  points:Sample[],time:number[],theta:number[],omega:number[]
}

export function qAt(z:number,tau=1){
  if(!(tau>0))throw Error('Only times before the singularity are defined')
  const zz=z*z
  let q=tau+zz**(1/(1-2*h))
  for(let i=0;i<5;i++){
    const w=zz*q**(2*h)
    q-=(q-tau-w)/(1-2*h*w/q)
  }
  return q
}

export function velocity(r:number,z:number,tau=1){
  const q=qAt(z,tau),eta=z/q**D,X=r*r/(2*q)
  if(r<=0||X>XR)throw Error('Outside the sampled inner profile')
  const L=1-2*h*eta*eta
  // U=4η, so u_z=4z/q. Incompressibility gives u_r=−r∂_z(u_z)/2,
  // the radial velocity in (4.7) for this choice of U.
  const ur=-2*r/q*(1-2*eta*eta/L),uz=4*z/q
  const ut=q**(-A)*P*(X/XR)**.1/(1+eta*eta)
  return {ur,uz,ut,omega:ut/r,q}
}

export function core(tau:number) {
  if(!(tau>0))throw Error('Only times before the singularity are defined')
  return {width:Math.sqrt(tau),height:tau**D,speed:tau**(-A),angle:tau**(-h)}
}

// At fixed τ, r²u_z is constant on each streamline. Use that first
// integral instead of stepping r numerically. In σ=log|z| the other
// two integrands are dθ/dσ=uθ q/(4r) and d(time)/dσ=q/4.
// Quadrature also gives the clock for the moving beads on the tubes.
export function trace(r0:number,z0:number,z1:number,start:number,n:number){
  const k=r0*r0*Math.abs(z0)/qAt(z0), step=Math.log(z1/z0)/n
  const sample=(i:number)=>{
    const z=z0*Math.exp(step*i), r=Math.sqrt(k*qAt(z)/Math.abs(z))
    const {omega,q}=velocity(r,z)
    return {z,r,omega,clock:q/4,w:omega*q/4}
  }
  const path=[]
  let theta=start,time=0,prev=sample(0)
  for(let i=0;i<=n;i++){
    const p=i?sample(i):prev
    if(i){
      const mid=sample(i-.5)
      theta+=step/6*(prev.w+4*mid.w+p.w)
      time+=step/6*(prev.clock+4*mid.clock+p.clock)
    }
    path.push({z:p.z,r:p.r,theta,time,omega:p.omega})
    prev=p
  }
  return path
}

export function streamlines():Stream[]{
  const set:Stream[]=[]
  function add(family:number,id:number,n:number){
    const u=(j:number)=>rand(1011*family+id*17+5+j)
    const direction=id%2===0?1:-1
    // Different tracers enter the same field. The two broad intakes
    // sit on either side of the much tighter, faster central filaments.
    const side=id%4<2?0:Math.PI
    const r0=family===0?1.61+.65*u(2):family===1?1.08+.66*u(2):.33+.47*u(2)
    const z0=family===0?.0085+.124*u(4):family===1?.037+.105*u(4):.040+.206*u(4)
    const high=family===0?.43+1.41*u(3):family===1?1.39+.96*u(3):1.76+.59*u(3)
    const start=family===0?side-.32+(u(1)-.5)*1.54:side-.27+(u(1)-.5)*3.62
    const thickness=.0042+.020*u(5)+.019*(id%5===0?1:0)
    const line=trace(r0,z0*direction,high*direction,start,n)
    const points:Sample[]=[],time:number[]=[],theta:number[]=[],omega:number[]=[]
    for(let i=0;i<=n;i++){
      const t=i/n, p=line[i]
      const pen=thickness*(.25+.75*Math.sqrt(Math.sin(Math.PI*t)))*
        smooth(0,.11,t)*(1-smooth(.855,1,t))
      points.push([scale*p.r*Math.cos(p.theta),scale*p.r*Math.sin(p.theta),scale*p.z,scale*pen])
      theta.push(p.theta);time.push(p.time);omega.push(p.omega)
    }
    set.push({family,id,direction,hue:u(6),speed:time[n],points,time,theta,omega})
  }
  for(let i=0;i<53;i++)add(0,i,182)
  for(let i=0;i<36;i++)add(1,i,176)
  for(let i=0;i<28;i++)add(2,i,172)
  return set
}
