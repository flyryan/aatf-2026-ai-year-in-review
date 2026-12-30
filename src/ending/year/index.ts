import {Group} from 'three'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {upright} from '../shape.ts'
import {long,made as film,released,today} from './numbers.ts'
import {Count} from './count.ts'
import {World} from './world.ts'
import {cue,lasts,smooth,sat} from './time.ts'
import {look} from './moves.ts'
import {letters,type Letters} from './letters.ts'
import {cut,days,every,how,names,signs,stand,times,widthOf} from './signs.ts'

export const make:Make=(kit:Kit):Station=>{
  const group=new Group(),world=World.of(kit),count=new Count();group.add(count.root)
  let signsOn:Record<string,Letters>={},made='',badge:HTMLImageElement|undefined
  const clear=()=>{for(const l of Object.values(signsOn)){group.remove(l.root);l.dispose()}signsOn={}}
  function *hang(w:number,h:number,now:boolean):Generator<Step>{
    const phone=upright(w,h),key=w+'x'+h
    if(made===key||!badge)return
    clear();made=key
    yield* count.make(kit,w,h,now)
    const all=signs(phone,badge),from=world.sparks()
    for(const name of names){
      const wide=widthOf(name,w/h),width=Math.min(1900,Math.max(500,w*wide*1.06)),s=stand(name,w/h),c=Math.cos(s.turn),n=Math.sin(s.turn)
      // The windows as the sign sees them.
      const seen=from.map(([x,y,z])=>{const q=[x-s.at[0],y-s.at[1],z-s.at[2]];return [(q[0]*c-q[2]*n)/s.size,q[1]/s.size,(q[0]*n+q[2]*c)/s.size] as const})
      const l=yield* letters(kit,all[name],width,phone?5000:9000,seen,now)
      l.root.position.set(...s.at);l.root.rotation.y=s.turn;l.root.scale.setScalar(s.size)
      signsOn[name]=l;group.add(l.root)
      yield 'work'
    }
  }
  return {
    group,early:1.6,late:0,
    red:{enter:[-.62,.05,6],until:cue.enter},
    says:[[cue.sentence,'Every story in this film comes from AI News Daily, news.aatf.ai. '+every],
      [cue.days[0],'How long the film was after each day: '+film.lengths.map((l,i)=>'day '+(i+1)+', '+long(l)).join('; ')+'.'],[cue.made,cut+'. The red pencil circles it, and windows go dark.'],
      [cue.again,'They light up again, and new ones are added: day '+released.day+', '+long(today)+'. '+days+', '+how+'.']],
    stills:[[0,2.4],[cue.light,8.6],[cue.days[0]-.6,cue.days[3]+1.18],[cue.days[4],cue.days[6]+1.1],[cue.made,25],[cue.again,27.6],[cue.lift,31.8]],
    *prepare():Generator<Step>{
      yield* world.prepare()
      let failed:unknown
      kit.picture('brand/aatf.webp').then(p=>{badge=p},e=>{failed=e})
      while(!badge){if(failed)throw failed;yield 'wait'}
      group.add(world.group)
      const c=kit.renderer.domElement;yield* hang(c.width,c.height,false)
    },
    view:({t,w,h}:Frame):View=>look(t,w/h),
    hall:({t}:Frame)=>1-smooth(-.4,1.4,t),
    update({t,w,h,phone}:Frame){
      for(const _ of hang(w,h,true));
      if(t<lasts&&world.group.parent!==group)group.add(world.group)
      // The city steps back a little while a sentence stands above it.
      const quiet=.26*smooth(cue.sentence,cue.address+.4,t)*(1-smooth(cue.clear,cue.streetsEnd,t))
      world.update(t,phone,1-quiet)
      count.set(t)
      for(const [name,[a,b,c,d]] of Object.entries(times))signsOn[name]?.set(sat((t-a)/(b-a)),sat((t-c)/(d-c)))
    },
    dispose(){clear();count.dispose();group.remove(world.group);world.release()}
  }
}
