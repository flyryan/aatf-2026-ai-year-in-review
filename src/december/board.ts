import {type Set,edge,rect,cabinet,indicator,spot,text,tint,halo,line,dissolve,locate,cover,track,
  ease,gold,pearl,cyan,pulse} from './stage.ts'

// Each vane shows one point of the winning percentage. The first 24
// stay lit as the new score grows around them.
export function vane(i:number,t:number){
  const old=i<24
  const when=old?.21+i*.032:2.18+(i-24)*.033
  return {old,when,p:i>=91?0:ease(when,when+.32,t)}
}
export function grids(s:Set){
  const {w,h,c,a,t}=s
  c.save()
  c.translate(w*.5,h*.5);c.scale(1.18,1.18);c.rotate(-.034+.009*t);c.translate(-w*.5,-h*.5)
  cover(c,a['drafting-table'],w,h)
  c.restore();c.save()
  const z=track(t,[[-.45,1.42],[.54,1.04,-.11],[4.21,.96,-.008],[5.58,.974,.038],[6.8,1.38,.43]])
  locate(s,z,-7,0,-.049+.012*t)
  spot(c,-28,45,529,472,'#30150cc4','#1a0a0700')
  cabinet(c,-373,-259,748,506,24,tint(c,-365,-240,328,260,'#45251e','#be7c43','#955226','#633521'))
  cabinet(c,-355,-243,712,469,19,'#152c39')
  rect(c,-322,-220,434,426,18,'#0a1524',2.6,'#d5a85b')
  for(let i=0;i<100;i++){
    const v=vane(i,t)
    const x=-289+i%10*41,y=178-41*Math.floor(i/10)
    const angle=Math.PI*v.p,lit=v.p>.5
    const hi=v.old?'#bdf5e8':'#ffe09a',lo=v.old?'#208473':'#db642d'
    rect(c,x-20,y-20,40,40,6,'#09121f',1,'#526677')
    c.save();c.translate(x,y);c.scale(1,Math.max(.06,Math.abs(Math.cos(angle))))
    rect(c,-17,-16,34,34,4,lit?lo:'#152534',1.25,edge)
    rect(c,-17,-18,34,32,4,lit?tint(c,0,-18,5,17,hi,v.old?'#54d2c1':'#ffac52',lo):tint(c,-17,-17,8,13,'#52707c','#253b4e'),1,lit?hi:'#365165')
    line(c,[-15,-14],[14,-14],1.4,lit?pearl:'#556e79')
    c.restore()
    if(lit)dissolve(c,pulse(t,v.when+.27,.147),()=>halo(c,x,y,61,63,v.old?'cyan':'gold'))
  }
  for(const n of [0,1]){
    const y=-173+n*199,col=n?gold:cyan,lit=ease(n?4.25:.91,n?4.56:1.23,t)
    text(c,String(2025+n),227,y+38,33,pearl,'600 Jet','center')
    line(c,[157,y+56],[304,y+56],2,'#a3835c')
    dissolve(c,lit,()=>text(c,n?'91%':'24%',226,y+133,65,col,'900 Gotham','center',184))
    indicator(c,227,y+161,8,lit,col)
  }
  c.restore()
}
