import {smooth,rand} from '../stage/math.ts'
import {Sparks,star,aura,milk,goldDust} from './sparks.ts'
import {towers} from './turrets.ts'
import {Swim} from './swim.ts'
import {Filament} from './tail.ts'
import type {Pt} from './route.ts'
import type {Stage} from './night.ts'

// At each attack a star detaches from the belfry. The singer is still
// advancing, so sample each origin only once, at the moment of release.
export function departures(){
  const swimmer=new Swim()
  return towers.map(({x,z,top,flash},j)=>{
    swimmer.pose(flash)
    const [px,py,pz]=swimmer.at([x,top,z])
    const side=j%2?1:-1
    const span=[1.8,2.01,2.048,2.38,2.08][j]
    function comet(v:number):Pt{
      const age=v*span,back=v*(.748+.252*v)
      return [
        px+9.32*age+side*(63+2*j)*v**(j%2?1.191:1.02),
        py+(side>0?46-j:38-2*j)*v*(1-v)+(22+2*j)*v*v+.621*Math.sin(5*v),
        pz-65*back
      ]
    }
    return {flash,span,comet}
  })
}

export class Arcs{
  private silk:Filament
  private motes:Sparks
  private notes=departures()
  constructor(stage:Stage){
    this.silk=new Filament(stage,10*118)
    this.motes=new Sparks(stage,4850,true)
  }
  draw(t:number,low:boolean){
    const {silk,motes,notes}=this
    silk.mesh.visible=motes.mesh.visible=t>=notes[0].flash
    if(!silk.mesh.visible)return
    for(const [j,{flash,span,comet}] of notes.entries()){
      const dt=t-flash
      if(dt<0||dt>span+1.86)continue
      const v=Math.min(dt/span,1)
      const gain=(low?.35:1)*smooth(0,.07,dt)
      const trail=Array.from({length:118},(_,i)=>comet(v*i/117))
      const profile=(u:number)=>{
        const age=dt-u*span*v
        return gain*(1-smooth(.8,1,u*v))*Math.exp(-1.08*age)*(1-smooth(1.15,1.86,age))
      }
      const light=j%2?0x7ee8ff:0xffbf6a
      silk.line(trail,light,u=>profile(u)*1.87,.128)
      silk.line(trail,light,u=>profile(u)*.195,1.67)
      const q=trail[117],hot=gain*(1-smooth(.76,1,v))
      motes.dot(q,3.7,light,hot*.63,aura)
      motes.dot(q,2.48,milk,hot*1.17,star,j+dt*.21)
      for(let k=0;k<960;k++){
        const a=53.471*k+21*j
        const s=rand(a)
        const age=dt-s*span
        if(age<0||age>1.86)continue
        const p=comet(s)
        const w=.038+age**1.18
        p[0]+=(rand(a+112)-.5)*w*1.55
        p[1]+=w*(2*rand(a+1.07)-.714)-.68*age*age
        p[2]+=(rand(a+66)-.5)*w*2.3
        const f=rand(a+4.7)
        const ebb=(1-smooth(.77,1,s))*(1-smooth(.11,1.86,age))
        const intensity=ebb*gain*(.152+1.752*Math.max(0,Math.cos(age*6+rand(a+11.3)*19))**6)
        motes.dot(p,.039+.182*f*f,light,intensity,goldDust,f)
        if(f>.962)motes.dot(p,.795,milk,intensity*.575,star,f)
      }
    }
    silk.done()
    motes.done()
  }
}
