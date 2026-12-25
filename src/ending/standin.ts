import {Group} from 'three'
import type {Kit,Station,Frame,View} from './station.ts'
import {type StationId,lasts} from './timing.ts'
import {pane} from './world/pane.ts'
import {line} from './world/line.ts'
import {mix,smooth} from '../stage/math.ts'

// What stands in the hall where a station could not be built: three dim panes, and
// the line past them. Visitors see it, so there is no word on it.
export const standin=(id:StationId)=>(kit:Kit):Station=>{
  const group=new Group(),long=lasts[id]
  const paint=()=>{
    const c=document.createElement('canvas').getContext('2d')!;c.canvas.width=800;c.canvas.height=450
    const g=c.createLinearGradient(0,0,800,450);['#0b2338','#1d5063','#c98b3a'].forEach((v,i)=>g.addColorStop(i/2,v))
    c.fillStyle=g;c.fillRect(0,0,800,450)
    return c.canvas
  }
  let done=()=>{}
  const parts:{set(t:number):void,dispose():void}[]=[]
  return {group,says:[],red:{enter:[-2.4,.03,-1],until:.4,leave:[2.2,.03,-22],from:long-3},
    *prepare(){
      for(let i=0;i<3;i++){
        const p=pane(kit,{picture:paint()});p.root.position.set(i%2?1.7:-1.7,1.55,-5-6.4*i);p.root.rotation.y=i%2?-.3:.3
        group.add(p.root);parts.push({set(t){const k=smooth(i*long/4-1,i*long/4+1,t);p.set({lit:.1+.8*k,edge:.3+.5*k})},dispose(){p.dispose()}})
        yield 'work'
      }
      const r=line(kit,{points:[[-2.4,.03,-1],[0,.5,-3],[1.4,1.2,-6],[-1,.7,-11],[1.6,.9,-17],[2.2,.03,-22]]});group.add(r.root)
      parts.push({set(t){r.set(r.length*smooth(0,long,t),0,1)},dispose(){r.dispose()}})
      done=()=>parts.forEach(p=>p.dispose())
      yield 'work'
    },
    view({t,phone}:Frame):View{
      const k=t/long,z=mix(1.5,-17,k)
      return {position:[Math.sin(k*5)*.6,1.5,z],target:[Math.sin(k*5+1)*1,1.35,z-6],fov:phone?62:38,blur:.4,focus:5}
    },
    update({t}){for(const p of parts)p.set(t)},
    dispose(){done()}
  }
}
