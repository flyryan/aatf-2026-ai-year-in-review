import {Group} from 'three'
import type {Make} from '../station.ts'
import {mix,smooth} from '../../stage/math.ts'
import {pane} from './pane.ts'
import {line} from './line.ts'
import {writing} from './note.ts'
import {label} from './label.ts'

// A place to look at the materials of the hall: ending.html?only=look
export const make:Make=kit=>{
  const group=new Group(),ends:(()=>void)[]=[]
  let set=(_t:number,_phone:boolean)=>{}
  return {group,says:[],red:{},
    *prepare(){
      const a=yield* kit.texture('overture/studio.webp'),b=yield* kit.texture('may/memphis.webp'),c=yield* kit.texture('ending/snow/first-room.webp')
      const P=pane(kit,{picture:a}),Q=pane(kit,{picture:b}),R=pane(kit,{picture:c})
      P.root.position.set(-1.55,1.55,-4.9);P.root.rotation.y=.34
      Q.root.position.set(2.7,1.55,-8.6);Q.root.rotation.y=-.38
      R.root.position.set(-1.9,1.55,-14);R.root.rotation.y=.2
      yield 'work'
      const n=yield* writing(kit,{text:'His hands look weird, and it’s like two awkward sticks typing.',width:1.75,size:.2})
      n.root.position.set(.32,2.1,-3.9);n.root.rotation.y=-.12
      const l=label(kit,{text:['7:29 PM'],size:.06});l.root.position.set(.33,1.36,-3.9);l.root.rotation.y=-.12
      const s=label(kit,{text:['First paws'],size:.075});s.root.position.set(-2.98,.5,-4.3);s.root.rotation.y=.34
      const r=line(kit,{points:[[-3.6,.03,.2],[-2.3,.02,-1.6],[-.3,.05,-2.6],[1.7,.35,-3.1],[2.35,.95,-3.7],[1.5,1.22,-3.9],[.34,1.27,-3.9]]})
      group.add(P.root,Q.root,R.root,n.root,l.root,s.root,r.root)
      ends.push(()=>{for(const o of [P,Q,R,n,l,s,r])o.dispose();for(const t of [a,b,c])t.dispose()})
      set=(t,phone)=>{
        n.root.position.set(phone?-1.62:.32,phone?.62:2.1,phone?-3.4:-3.9);n.root.rotation.y=phone?0:-.12;r.root.visible=l.root.visible=!phone
        P.set({lit:mix(.12,1,smooth(0,3,t)),edge:.35});Q.set({lit:mix(.1,1,smooth(8,11,t)),edge:.3});R.set({lit:.6,edge:.3})
        r.set(r.length*smooth(-1,7,t),0,1);n.set((t-6)/8,0,smooth(20,23,t));l.set(smooth(13,14,t));s.set(smooth(3,4,t))
        const tip=r.at(r.length*smooth(-1,7,t));if(t<7)kit.lights.spark(tip,[1.4,.16,.06],.55)
      }
      yield 'work'
    },
    view({t,phone}){
      const k=t/24,z=phone?mix(1.2,.5,k):mix(.6,-.7,k)
      return phone?{position:[mix(-1.,-.6,k),1.35,z],target:[mix(-1.2,-.75,k),1.42,-4.4],fov:62,blur:.4,focus:mix(z+4.9,z+3.42,smooth(5,8,t))}
        :{position:[mix(-.6,1.,k),mix(1.15,1.45,k),z],target:[mix(-.35,.35,k),1.38,-5],fov:40,blur:.42,focus:mix(z+4.9,z+3.95,smooth(5,8,t))}
    },
    update({t,phone}){set(t,phone)},
    dispose(){for(const e of ends)e()}
  }
}
