import {type C,type Set,type Point,ease,mix,oval,line,paint,spot,tint,bolt,brass,locate,cover,text,TAU,
  rect,dissolve,pulse,windowed,track,sparkle,halo,pearl,edge,pen,cyan,sat} from './stage.ts'
import {type Project,lens,plane,box,transform,shade,seamless} from './space.ts'

// Three solar leaves on each side. A folded panel changes the origin of
// every outboard hinge. Two alternating folds keep the tips out of the bus.
function arrays(c:C,p:Project,side:number,t:number){
  let x=side*363,z=-48
  const q:Project=(u,v,w)=>p(u*side,v,w)
  box(c,q,316,-24,z+25,55,48,38,['#94714c','#ffe597','#905531'])
  for(let i=0;i<3;i++){
    const angle=(1-ease(2.72+i*.28+side*.07,4.1+i*.31,t))*(i%2?-1:1)*1.452
    const a=x,b=z
    const leaf:Project=(u,v,w)=>p(a+side*(u*Math.cos(angle)-w*Math.sin(angle)),v,b+u*Math.sin(angle)+w*Math.cos(angle))
    box(c,leaf,0,-146,0,144,292,8,['#49769b','#1b2e51','#608abb'],'#ffd385','#82623e',4)
    for(let k=0;k<3;k++){
      const row=k*93-136
      const cell=plane(leaf,9,row,1,126,85)
      pen(c,cell,shade(c,cell,'#235077','#597693','#183d64'),2,'#e5bd73')
      for(let x=1;x<6;x++)line(c,leaf(9+x*21,row,1),leaf(9+x*21,row+85,1),1.7,'#adcccf')
      for(let y=1;y<=4;y++)line(c,leaf(9,row+17*y,1),leaf(135,row+17*y,1),1.2,'#79a0be')
      dissolve(c,pulse(t,3.73+i*.245+side*.062+k*.052,.16)*.65,()=>pen(c,cell,'#ffe8b9'))
    }
    for(const j of [-120,108])box(c,leaf,-6,j,6,15,28,10,['#866035','#fff0b8','#a56833'])
    x+=side*147*Math.cos(angle);z+=147*Math.sin(angle)
  }
}
export function silicon(t:number,row:number){
  const wait=row===2?0:[1.04,.75,0,1.34,1.66,1.96][row]
  return ease(wait,wait+.308,t)
}
function satellite(c:C,p:Project,t:number){
  arrays(c,p,-1,t);arrays(c,p,1,t)
  const bronze=['#edb76e','#f8dd93','#d4924d','#82441f']
  box(c,p,-317,-200,-30,634,400,90,bronze,'#f9ce86','#9a582c',5)
  box(c,p,-300,-178,0,600,356,30,['#123546','#497576','#152a3a'],'#dcb266','#874836',3)
  // The two gold rails are the power buses. The six banks of twelve
  // processors are part of the craft for the entire pull-out.
  for(const v of [-1,1]){
    box(c,p,-319,v*188-9,12,638,18,49,bronze,'#ffe9ae','#70513b',3)
    for(let j=0;j<3;j++){
      box(c,p,v*301-20,j*111-160,9,40,102,72,['#24303b','#c7dad0','#354655'],'#a1bcc2','#2d3546')
      for(let i=0;i<7;i++)line(c,p(v*301-13,j*111-147+i*12,10),p(v*301+13,j*111-147+i*12,10),4,'#243e47')
    }
    for(let j=0;j<12;j++){
      const [x,y]=p(-293+j*53,v*188,15)
      bolt(c,x,y,6,j)
    }
  }
  for(let i=0;i<6;i++){
    const y=i*52-130
    const u=silicon(t,i),flare=pulse(t,[1.34,1.08,.17,1.64,1.96,2.26][i],.163)
    pen(c,plane(p,-273,y-24,2,546,48),'#081721',1.8,'#d59e57')
    for(let j=0;j<12;j++){
      const x=(j-5.5)*45
      const centre=i===2&&j===5
      const [X,Y]=p(x,y,12)
      box(c,p,x-19,y-19,13,38,38,10,['#ffe3a0','#af713b','#f4ad64'],'#fff1b7','#965332',1.7)
      const wafer=plane(p,x-14,y-14,14,28,28)
      pen(c,wafer,shade(c,wafer,'#112b3b','#31627a','#1f2032'),1.2,edge)
      for(let k=0;k<5;k++){
        line(c,p(x-15,y-11+k*5.5,14),p(x-18,y-11+k*5.5,14),1,'#f8e196')
        line(c,p(x+15,y-11+k*5.5,14),p(x+18,y-11+k*5.5,14),1,'#f8e196')
      }
      const on=centre?1:i===2?ease(.29,.63,t):u
      if(on>0)dissolve(c,on,()=>{
        const heat=plane(p,x-10.5,y-10.5,15,21,21)
        pen(c,heat,shade(c,heat,'#fff0a4','#ec9443','#b95221'),1.2,'#ffdfa2')
        halo(c,X,Y,29+17*flare,29+17*flare)
        if(centre||flare>.02)sparkle(c,X,Y,6+5*flare,0)
      })
    }
  }
  const [a,b,,d]=plane(p,-125,-203,17,250,34)
  c.save();seamless(c,a,b,d,250,34)
  rect(c,0,0,250,34,6,'#162333',2.5,'#ffcc7e')
  text(c,'KYBER GALAXY',125,25,22,pearl,'700 Jet','center')
  c.restore()
  for(let i=0;i<2;i++){
    const x=i?241:-240
    line(c,p(x,-197,-5),p(x,-276,44),5,'#24333e')
    line(c,p(x,-196,1),p(x,-276,44),2,'#ffe2a7')
    const [h,j]=p(x,-276,44)
    const flare=pulse(t,4.1+i*.43,.15)+pulse(t,5.16+i*.64,.16)
    oval(c,h,j,7,7,'#bd4830',0,2,edge)
    halo(c,h,j,14+flare*40,14+flare*40,'rose')
  }
}
export function orbit(s:Set){
  const {w,h,c,t,a}=s
  c.save()
  const light=ease(.1,3.57,t)
  c.translate(w*.51,h*.56);c.scale(1.39-light*.25,1.39-light*.25);c.rotate(.015*t-.067)
  c.translate(-w*.51,-h*.56)
  cover(c,a.earth,w,h,.43,.38)
  c.restore();c.save()
  locate(s)
  const pan=windowed(t,.08,2.09,4,6.74)
  const angle=mix(.01,.305,ease(.18,3.3,t))-.37*ease(3.14,7,t)
  const p=lens(transform(angle,-.04-.39*ease(.5,4.29,t),-.02-.36*ease(.9,5.9,t)))
  const centre=p(-22.5,-26,15)
  const size=track(t,[[-.5,12],[0,9,-11],[.8,2.05,-2.7],[1.8,1.105,-.12],[2.52,1.025,-.14],[4.65,.52,-.082],[6.8,.365,-.064]])
  const release=ease(.1,1.37,t)
  const exit=ease(4.4,6.88,t)
  const dx=-centre[0]*size*(1-release)-26*pan-112*exit
  const dy=-centre[1]*size*(1-release)+35*pan-146*exit
  c.translate(dx,dy);c.scale(size,size)
  satellite(c,p,t)
  const flash=pulse(t,4.68,.34)
  const [x,y]=p(385,-130,0)
  halo(c,x,y,flash*433,flash*331,'white')
  halo(c,x,y,flash*707,flash*34,'white')
  sparkle(c,x,y,flash*166,.2)
  // A downlink pulse crosses the limb. The last red point will
  // become the tally light on the witness microphone.
  for(let i=0;i<3;i++){
    const u=sat((t-4.61-i*.37)/1.47)
    if(u<=0||u>=1)continue
    const from=p(248,185,-3)
    const to:Point=[750,730]
    const here=(k:number):Point=>[mix(from[0],to[0],k)+201*Math.sin(k*Math.PI),mix(from[1],to[1],k)]
    dissolve(c,.86*Math.sin(Math.PI*u),()=>{
      for(let j=0;j<14;j++)line(c,here(u-j*.006),here(u-(j+1)*.006),7-j*.45,'#ffec9e')
      halo(c,...here(u),116,118,'rose')
      sparkle(c,...here(u),41)
    })
  }
  c.restore()
}
