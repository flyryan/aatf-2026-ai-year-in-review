import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type} from '../overture/paint.ts'
import {printTime,processors} from './presswork.ts'

export function check(c:C,x:number,y:number,k:number,amount=1){
  const ink='#24633f'
  c.save()
  c.translate(x,y);c.scale(k,k)
  c.globalAlpha*=amount
  c.lineCap='round';c.strokeStyle=ink;c.lineWidth=3.3
  c.beginPath();c.arc(0,0,16,-1.05,Math.PI*1.68-1.05);c.stroke()
  paint(c,'M-8 0L-1 7L17 -12',null,5.8,ink)
  c.restore()
}

// A sheet leaves the dark nip below the last roller, bends under gravity
// and slides flat. Its velocity is along the page even on the curved section.
export function stripPoint(i:number,u:number,v:number):Point{
  const lane=i+.034+.932*v
  const pickup=497+lane*82
  const flat=562+lane*139
  const fan=u*u*(.59+.41*u)
  const x=pickup+13*u+fan*(flat-pickup-13)
  const y=514+315*u-24*fan-(x-497)*(.226+.037*u)
  return [x,y]
}
export function paperSlips(c:C,t:number){
  // Cover the bottom edge of the roller with the dark feed slot.
  paint(c,'M490 516L743 457L745 489L500 551Z','#160f0d',3,'#382314')
  paint(c,'M492 507L740 450L742 459L493 519Z',tint(c,498,509,720,451,'#6e593e','#bc9b62','#644325'),2.5,'#271915')
  // Back strip first. Shadows sit on the plinth and tabletop underneath.
  for(let i=2;i>=0;i--){
    const when=printTime(i)
    const u=ease(when-.92,when+.16,t)
    if(!u)continue
    const press=pulse(t,when,.057)
    const curve=(s:number,v:number)=>{
      const [x,y]=stripPoint(i,s,v)
      const end=ease(.54,.99,s)
      return [x,y+end*(3*press-7*pulse(t,when+.21,.12))] as Point
    }
    const path=new Path2D()
    for(let n=0;n<=35;n++)path.lineTo(...curve(n*u/35,0))
    for(let n=35;n>=0;n--)path.lineTo(...curve(n*u/35,1))
    path.closePath()
    const [x,y]=curve(u,.5)
    spot(c,x+12,y+6,108*u,30*u,'#361707c4','#2b100300')
    c.save();c.translate(-5,13);paint(c,path,'#2914087e');c.restore()
    const y0=stripPoint(i,0,0)[1]
    paint(c,path,tint(c,520,y0,600,y0+189,'#c79a59','#fff5cd','#dbb47b','#ac804d','#f9dca1','#fff0c8'),2,'#56391d')
    c.save();c.clip(path)
    for(let n=0;n<17;n++){
      const at=u-.065-n*.067
      if(at<.015)break
      for(const v of [.061,.937]){
        const [cx,cy]=curve(at,v)
        oval(c,cx,cy,2.8,2.1,'#996e3e',-.21)
      }
    }
    for(const margin of [.396,.508,.561,.615,.674]){
      const e=u-margin
      if(e<.015)continue
      const [x0,y0]=curve(e,.16),[x1,y1]=curve(e,margin>.58?.64:.82)
      c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1)
      c.lineWidth=margin===.396?2.9:4.5
      c.strokeStyle=margin===.396?'#8c5628a6':'#7a502f6a';c.stroke()
    }
    // Put the imprint in paper coordinates. It travels with the leading edge.
    if(u>.171){
      const [x1,y1]=curve(Math.max(0,u-.218),.5)
      const k=mix(.55,1,ease(.18,1,u))
      const axis=mix(.038,.41+i*.315,ease(.198,1,u))
      c.save()
      c.globalAlpha*=ease(.171,.268,u)
      c.transform(k,-.259*k,axis,.9,x1,y1)
      type(c,processors[i],0,0,i===2?22.5:32,'#37271b','700 Jet','center',94)
      if(t>=when)check(c,0,25,.94,ease(when,when+.06,t))
      c.restore()
    }
    c.restore()
  }
}
