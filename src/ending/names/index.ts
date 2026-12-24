import {Group,Matrix4,Vector3,type Mesh,type ShaderMaterial} from 'three'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {World,parting} from '../year/world.ts'
import {cue,end,lasts as before,smooth,sat} from '../year/time.ts'
import {december} from '../year/numbers.ts'
import {look} from '../year/moves.ts'
import {line,type Line} from '../world/line.ts'
import {above,addressOnCard,board,cards,company,paintCard,promise,roll,sourceAt,title,turn,unit,type Board,type Marks} from './cards.ts'
import {parts,rolling,spoken,type Rolling} from './roll.ts'

const distance=9,last=end-before,pages=6
// How the camera stands at `t`, with the width of its view.
const pose=(t:number,ratio:number)=>{
  const v=look(before+t,ratio),eye=new Vector3(...v.position),g=Math.tan(v.fov*Math.PI/360)
  return new Matrix4().lookAt(eye,new Vector3(...v.target),new Vector3(0,1,0)).setPosition(eye).scale(new Vector3(g,g,1))
}
export const make:Make=(kit:Kit):Station=>{
  const group=new Group(),world=World.of(kit)
  let boards:Board[]=[],made='',marks:Marks|undefined,stroke:Line|undefined,running:Rolling|undefined,settled:Matrix4|undefined
  const clear=()=>{for(const b of boards){group.remove(...b.meshes);b.dispose()}boards=[];if(running){group.remove(...running.meshes);running.dispose();running=undefined}if(stroke){group.remove(stroke.root);stroke.dispose();stroke=undefined}}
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
        const [a,c,y,width]=p.under,s=c-a,lift=w/h<1?.045:0,curve=[[-.02,.10],[.12,-.03],[.3,.02],[.52,-.05],[.74,0],[.9,-.06],[1.03,-.14]]
        stroke=line(kit,{points:curve.map(([x,q])=>{const v3=at((a+s*x)/w,lift+(y+s*q*.16)/h);return [v3.x,v3.y,v3.z] as const}),width,unrest:.6,seed:5})
        stroke.root.renderOrder=71
        // It belongs to the type, so the lens leaves it alone too: a thin line would be all blur.
        stroke.root.traverse(o=>{if(o.userData.over){o.layers.set(3);((o as Mesh).material as ShaderMaterial).uniforms.widest={value:0}}})
        stroke.root.matrixAutoUpdate=false;settled=pose(4,w/h).invert()
        group.add(stroke.root)
      }
      if(card.id==='tools'){
        // The roll begins right under it.
        const under=above(w<h)*h+p.top+p.canvas.height+(w<h?26:44)*unit(w,h)
        running=yield* rolling(kit,w,h,unit(w,h),under,roll.from,roll.to,now);group.add(...running.meshes)
      }
      yield 'work'
    }
  }
  return {
    group,early:0,late:1.6,
    red:{leave:parting,leaves:.10,from:last-3},
    says:cards.map(c=>[c.from,c.badge?'AI News Daily, news.aatf.ai. '+promise:
      [c.head?[c.head.role,c.head.name,c.head.by].filter(Boolean).join(', '):'',...(c.id==='ryan'?[title,company.name]:[]),...(c.lines??[]),...[...c.entries??[],...c.foot?[c.foot]:[]].map(e=>e.role+': '+e.name+(e.by?', '+e.by:''))].filter(Boolean).join('. ').replaceAll('|',' ').replaceAll('~',', ')] as const).toSpliced(-1,0,...parts.map((p,i)=>[+(roll.from+i*(roll.to-roll.from-2)/parts.length).toFixed(2),spoken(p)] as const)),
    // Without motion the roll stands still, page by page. From one to the next it is
    // a little less than a full picture, so that every line is whole on one of them.
    stills:[...cards.map(c=>[Math.max(0,c.from-.4),c.badge?c.to-2.7:c.id==='tools'?roll.from-.95:(c.from+c.to)/2] as const),
      ...Array.from({length:pages},(_,i)=>[roll.from+i/pages*(roll.to-roll.from),roll.from-.95+(i+1)*.1467*(roll.to-roll.from)] as const)].sort((a,b)=>a[0]-b[0]),
    *prepare():Generator<Step>{
      yield* world.prepare()
      if(!world.group.parent)group.add(world.group)
      let failed:unknown
      Promise.all([kit.picture('brand/aatf.webp'),kit.picture(company.logo)]).then(([badge,logo])=>{marks={badge,logo}},e=>{failed=e})
      while(!marks){if(failed)throw failed;yield 'wait'}
      const c=kit.renderer.domElement;yield* hang(c.width,c.height,false)
    },
    view:({t,w,h}:Frame):View=>({...look(before+t,w/h),blur:.48+.14*smooth(0,2.4,t)-.3*smooth(last-5.8,last-3.8,t),focus:look(before+t,w/h).focus!*(1-smooth(0,2.4,t))+13*smooth(0,2.4,t)}),
    hall:()=>0,
    update({t,w,h,phone}:Frame){
      for(const _ of hang(w,h,true));
      if(world.group.parent!==group&&t>=0)group.add(world.group)
      if(t>=0)world.update(before+t,phone,1-smooth(last-1.2,last+1,t))
      // Each cover that goes out at the address leaves its light there.
      let glow=0
      for(let i=0;i<december;i++){const e=before+t-cue.last-i*cue.lastStep-cue.lastWay;if(e>0)glow+=Math.exp(-e*3.4)*.16}
      cards.forEach((c,i)=>{
        const {show,gone}=turn(c,t),goes=c.id==='tools',slow=.012*(t-c.from)/((goes?roll.from:c.to)-c.from)
        boards[i]?.set(show,gone,goes?Math.min(0,.6*slow-.0072):slow-.006,c.badge?1+Math.min(.5,glow):1,goes?running?.up(t)??0:0)
      })
      running?.set(t)
      const first=cards[0]
      if(stroke&&settled){
        // The camera still comes to rest while it is drawn: it stays under the name.
        stroke.root.matrix.copy(pose(t,w/h).multiply(settled));stroke.root.matrixWorldNeedsUpdate=true
        stroke.set(stroke.length*smooth(first.from+.5,first.from+1.5,t),stroke.length*smooth(first.to-.5,first.to-.1,t),0,.9)
      }
    },
    dispose(){clear();group.remove(world.group);world.release()}
  }
}
