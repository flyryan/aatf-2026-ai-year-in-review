import {Group,Vector3} from 'three'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {World,parting} from '../year/world.ts'
import {cue,lasts as before,smooth,sat} from '../year/time.ts'
import {december} from '../year/numbers.ts'
import {look} from '../year/moves.ts'
import {line,type Line} from '../world/line.ts'
import {addressOnCard,board,cards,company,paintCard,promise,sourceAt,title,turn,type Board,type Marks} from './cards.ts'

const distance=9
// The company's mark is a drawing without a size of its own. Give it one before
// it is painted, or some browsers paint nothing.
async function mark(kit:Kit){
  const image=await kit.picture(company.logo)
  const text=await (await fetch(image.currentSrc||image.src)).text()
  const url=URL.createObjectURL(new Blob([text.replace('<svg ','<svg width="1870" height="380" ')],{type:'image/svg+xml'})),own=new Image()
  own.src=url
  try{await own.decode()}catch{return image}finally{URL.revokeObjectURL(url)}
  return own
}
export const make:Make=(kit:Kit):Station=>{
  const group=new Group(),world=World.of(kit)
  let boards:Board[]=[],made='',marks:Marks|undefined,stroke:Line|undefined
  const clear=()=>{for(const b of boards){group.remove(...b.meshes);b.dispose()}boards=[];if(stroke){group.remove(stroke.root);stroke.dispose();stroke=undefined}}
  function *hang(w:number,h:number,now:boolean):Generator<Step>{
    const key=w+'x'+h
    if(made===key||!marks)return
    clear();made=key
    // A place in the picture, as a place in the world: the camera rests here.
    const v=look(before+4,w/h),eye=new Vector3(...v.position),ahead=new Vector3(...v.target).sub(eye).normalize()
    const right=ahead.clone().cross(new Vector3(0,1,0)).normalize(),up=right.clone().cross(ahead),g=Math.tan(v.fov*Math.PI/360)
    const at=(x:number,y:number,far=distance)=>eye.clone().addScaledVector(ahead,far).addScaledVector(right,(x*2-1)*g*w/h*far).addScaledVector(up,(1-2*y)*g*far)
    const rest=cards[cards.length-1],box=addressOnCard((rest.from+rest.to)/2,w,h)!,low=sourceAt(w,h).end
    world.goals(at(box.x-box.width*.47,low,distance+.6),at(box.x+box.width*.47,low,distance+.6),g*w/h)
    for(const card of cards){
      const p=yield* paintCard(card,w,h,marks,now)
      if(!now)yield 'work'
      const b=yield* board(kit,p,w,h,distance,now)
      boards.push(b);group.add(...b.meshes)
      if(p.under){
        // The person's line, once, under the person's name.
        const [a,c,y]=p.under,s=c-a,lift=w/h<1?.045:0,curve=[[-.02,.10],[.12,-.03],[.3,.02],[.52,-.05],[.74,0],[.9,-.06],[1.03,-.14]]
        stroke=line(kit,{points:curve.map(([x,q])=>{const v3=at((a+s*x)/w,lift+(y+s*q*.16)/h);return [v3.x,v3.y,v3.z] as const}),width:.052,unrest:.6,seed:5})
        stroke.root.renderOrder=71
        stroke.root.traverse(o=>{if(o.userData.over)o.layers.set(3)})
        group.add(stroke.root)
      }
      yield 'work'
    }
  }
  return {
    group,early:0,late:1.6,
    red:{leave:parting,leaves:.10,from:35.4},
    says:cards.map(c=>[c.from,c.badge?'AI News Daily, news.aatf.ai. '+promise:
      [c.head?[c.head.role,c.head.name,c.head.by].filter(Boolean).join(', '):'',...(c.id==='ryan'?[title,company.name]:[]),...(c.lines??[]),...[...c.entries??[],...c.foot?[c.foot]:[]].map(e=>e.role+': '+e.name+(e.by?', '+e.by:''))].filter(Boolean).join('. ').replaceAll('|',' ').replaceAll('~',', ')] as const),
    stills:cards.map(c=>[Math.max(0,c.from-.4),c.badge?c.to-2.7:(c.from+c.to)/2] as const),
    *prepare():Generator<Step>{
      yield* world.prepare()
      if(!world.group.parent)group.add(world.group)
      let failed:unknown
      Promise.all([kit.picture('brand/aatf.webp'),mark(kit)]).then(([badge,logo])=>{marks={badge,logo}},e=>{failed=e})
      while(!marks){if(failed)throw failed;yield 'wait'}
      const c=kit.renderer.domElement;yield* hang(c.width,c.height,false)
    },
    view:({t,w,h}:Frame):View=>({...look(before+t,w/h),blur:.48+.14*smooth(0,2.4,t)-.3*smooth(32.6,34.6,t),focus:look(before+t,w/h).focus!*(1-smooth(0,2.4,t))+13*smooth(0,2.4,t)}),
    hall:()=>0,
    update({t,w,h,phone}:Frame){
      for(const _ of hang(w,h,true));
      if(world.group.parent!==group&&t>=0)group.add(world.group)
      if(t>=0)world.update(before+t,phone,1-smooth(37.2,39.4,t))
      // Each cover that goes out at the address leaves its light there.
      let glow=0
      for(let i=0;i<december;i++){const e=before+t-cue.last-i*cue.lastStep-cue.lastWay;if(e>0)glow+=Math.exp(-e*3.4)*.16}
      cards.forEach((c,i)=>boards[i]?.set(turn(c,t).show,turn(c,t).gone,.012*(t-c.from)/(c.to-c.from)-.006,c.badge?1+Math.min(.5,glow):1))
      const first=cards[0]
      if(stroke)stroke.set(stroke.length*smooth(first.from+.5,first.from+1.5,t),stroke.length*smooth(first.to-.5,first.to-.1,t),0,.9)
    },
    dispose(){clear();group.remove(world.group);world.release()}
  }
}
