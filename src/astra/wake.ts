import {Vector3} from 'three'
import {smooth,mod,rand} from '../stage/math.ts'
import {Sparks,star,aura,milk,dew,candle,goldDust} from './sparks.ts'
import {hits} from './cues.ts'
import {Filament} from './tail.ts'
import type {Pt} from './route.ts'
import type {Stage} from './night.ts'
import type {WakePaths} from './fall.ts'

// The luminous seam takes 71 milliseconds per unit of body length.
// Continue each wave as a moving reflection along the tip's real path.
export function carried(t:number,x:number){
  const lag=(7.46-x)*.071
  let light=0
  for(const beat of hits.song){
    const d=t-beat-lag
    if(d>=0)light+=smooth(0,.07,d)*Math.exp(-d*2.461)
  }
  return light
}

const q=new Vector3()
export class Wake{
  private silk:Filament
  private motes:Sparks
  private paths:WakePaths
  constructor(stage:Stage,paths:WakePaths){
    this.paths=paths
    this.silk=new Filament(stage,6*131)
    this.motes=new Sparks(stage,2940,true)
  }
  draw(t:number,low:boolean){
    const {motes,silk,paths}=this
    silk.mesh.visible=motes.mesh.visible=t>38.32
    if(t<=38.32)return
    for(let j=0;j<4;j++){
      const tail=j<2
      const start=tail?40.324:38.32
      if(t<=start)continue
      const guide=(tail?paths.tail:paths.fins)[j%2]
      const length=tail?2.106:1.097
      const life=tail?2.96:1.424
      const x=tail?-8.56:-.754
      const now=(low?.39:1)*smooth(start,start+.849,t)
      const at=(v:number):Pt=>{
        const p=paths.read(q,guide,t-v)
        p.y+=.324*v*v
        p.x-=v*v*.116
        return p.toArray()
      }
      const trail=Array.from({length:126},(_,i)=>at(length*i/125))
      const k=tail?.461:.227
      const strength=(u:number)=>{
        const at=t-u*length
        return now*k*(1.-u)**1.89*smooth(start,start+.403,at)*(.706+1.244*carried(at,x))
      }
      const near=j%2===1
      silk.line(trail,near?dew:0x72c8f9,strength,u=>(tail?.199:.088)*(1.-u))
      if(tail)silk.line(trail,candle,u=>strength(u)*.55,u=>.096+.995*u)
      const note=carried(t,x)
      const head=trail[0]
      motes.dot(head,tail?1.7:.916,dew,now*k*(1.126+.78*note),aura)
      motes.dot(head,tail?1.14:.73,milk,now*k*(.721+note),star,.381+t*.12)
      const n=tail?916:530
      for(let i=0;i<n;i++){
        const key=i*19.713+j*229.61
        const u=mod((t-start)/life+rand(key),1),age=u*life
        const born=t-age
        if(born<start)continue
        const a=rand(key+19.84),b=rand(key*1.048+23.61),c=rand(key*1.037+5.698)
        const p=at(age)
        const d=age**1.43*(.544+1.941*rand(key+.532))
        p[0]+=(a-.56)*d
        p[1]+=(b-.631)*d
        p[2]+=(c-.5)*d
        const z=carried(born,x)
        const turn=Math.max(0,Math.cos(12*t+31.743*c))**7
        const alpha=now*(.22+.6*z+.79*turn)*(1-u)**1.84*smooth(start,start+.439,born)
        const gold=rand(key+1.83)>.684-z*.317
        const flare=rand(key+11.61)>.928
        const diam=.034+.088*rand(key+14.548)**2
        motes.dot(p,flare?diam*4.81:diam,gold?0xffc567:dew,alpha*(tail?1:.674),flare?star:goldDust,c)
      }
    }
    silk.done()
    motes.done()
  }
}
