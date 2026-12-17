import * as T from 'three'
import { group, ink, graphite, enamel, gold, inst, rounded, sin, cos, PI, type Designer } from './set.ts'
import { word } from './frame.ts'
import { mix, smooth, rand, pop, sat, sprint } from './math.ts'

export const desk:Designer=s=>{
  const {root}=s
  const workstation=group(root)
  const blue=0x99d8f6
  s.box(workstation,7.7,4.97,.42,graphite,0,.4,0,.22)
  s.box(workstation,7.53,4.83,.21,ink,0,.4,.153,.16)
  s.box(workstation,1.27,1.44,.32,graphite,0,-2.31,-.1)
  s.box(workstation,3.43,.18,1.71,graphite,0,-2.98,-.12)
  s.box(workstation,7.07,.21,1.49,graphite,0,-3.06,1.7,.09)
  const keys=s.batch(workstation,rounded(.367,.21,.354,.042,1),s.lit(0xffffff),45)
  for(let i=0;i<45;i++){
    inst(keys,i,((i%15)-7)*.429,-2.923,1.69+(Math.floor(i/15)-1)*.435)
    keys.setColorAt(i,new T.Color(i===29?enamel:i===0?gold:rand(i)<.62?0x92b6c7:0xd9e5dc))
  }
  const screen=document.createElement('canvas');screen.width=980;screen.height=580
  const c=screen.getContext('2d')!
  const display=s.tex(screen);display.generateMipmaps=false;display.minFilter=T.LinearFilter
  s.plane(workstation,7.09,4.18,new T.MeshBasicMaterial({map:display}),0,.44,.271)
  s.puck(workstation,.04,.019,s.flat(blue),0,2.663,.28,12)
  const scan=group(root)
  const rows=Array.from({length:7},(_,i)=>{
     const row=group(scan,0,2.77-i*.845)
     s.box(row,6.63,.72,.31,i===4?0x6e4d31:0x2b4760,0,0,0,.1)
     s.puck(row,.165,.06,i===4?gold:blue,-2.88,0,.18)
     for(let j=0;j<3;j++)s.box(row,.85+rand(j+7*i)*.41,.11,.07,i===4?gold:0x85aaba,-1.76+j*1.44,0,.19,.035)
     s.box(row,.48,.17,.09,i===4?gold:0x54de9e,2.71,0,.18,.035)
     return row
  })
  const magnifier=group(scan)
  s.hoop(magnifier,1.21,.121,0xbad7ec)
  s.hoop(magnifier,1.09,.05,ink)
  s.puck(magnifier,1.08,.01,s.flat(0x70eaff,.23))
  const handle=group(magnifier)
  handle.rotation.z=.68
  s.box(handle,.158,1.09,.16,graphite,0,-1.7)
  s.box(handle,.33,1.05,.41,enamel,0,-2.42,0,.165)
  const code=s.plane(magnifier,1.71,.51,s.label('SIDE TASK','#17243c','#ffdc64',480,145,'Ticker',.56),0,0,.13)
  const glint=s.puck(magnifier,.12,.038,s.flat(0xffffff),-.57,.72,.14)
  glint.scale.set(1.67,.55,1);glint.rotation.z=.58
  function round(x:number,y:number,w:number,h:number,r:number,fill:string){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function computer(t:number){
    const field=c.createLinearGradient(0,0,850,580)
    field.addColorStop(0,'#243e7c');field.addColorStop(1,'#67d5ef')
    c.fillStyle=field;c.fillRect(0,0,980,580)
    c.fillStyle='#ebf5ff';c.fillRect(0,0,980,52)
    for(let i=0;i<3;i++)round(25+39*i,17,19,19,12,['#e94f4a','#f8b927','#5ac480'][i])
    word(c,'MON 14 DEC',947,37,26,'#294554','Ticker','right')
    for(let i=0;i<14;i++){
      const p=sprint((t-2.97-i*.139)/.97)
      if(p>=1)continue
      const x=162+i%7*101+34*sin(i),y=285+114*Math.floor(i/7)+29*cos(i)
      c.save();c.translate(mix(x,493,p),mix(y,418,p)-sin(p*PI)*202)
      c.rotate(.09*cos(i*2+t)+p*.9);c.scale(1-p,1-p)
      round(-31,-42,62,84,6,'#fff6db')
      round(-24,-34,48,27,4,['#e65942','#487aca','#53c3b6'][i%3])
      for(let j=0;j<3;j++)round(-21,4+j*11,42-j*5,5,2,'#8399a9')
      c.restore()
    }
    c.save();c.translate(491,420)
    const folder=pop((t-2.4)/.57)
    const pulse=1+.1*sin(t*16)*smooth(3,3.6,t)*(1-smooth(5,6,t))
    c.scale(folder*pulse,folder*pulse)
    round(-105,-79,96,85,12,'#265ea6');round(-105,-59,211,124,12,'#255799')
    round(-111,-43,222,115,13,'#b5f2ff')
    if(t>5.56)word(c,'14',0,40,79,'#255799','Display')
    c.restore()
    round(202,99,576,105,53,'#11264e')
    for(let i=0;i<10;i++){
       const h=7+(51+16*sin(i*2+t*11))*sin(i*4+t*7)**2*(1-smooth(2.3,2.8,t))
       round(241+i*11,151-h/2,7,h,4,'#ffe869')
    }
    word(c,'“Sort my files.”'.slice(0,Math.floor(18*sat(t/2.34))),374,167,49,'#fff','Work','left')
    display.needsUpdate=true
  }
  return f=>{
    const {t,input}=f
    const cut=sprint((t-6.52)/1)
    workstation.visible=cut<1;scan.visible=cut>0
    if(workstation.visible)computer(t)
    workstation.position.set(-cut*16,.28,-1.27)
    workstation.rotation.set(.148-input.y*.1,sin(t*.7)*.18+input.x*.19-cut,-.05)
    scan.position.set(16*(1-cut),0,-.84)
    scan.rotation.set(-.13+input.y*.107,-.24+input.x*.16,-.096+.09*sin(t*.69))
    if(scan.visible){
       const discover=smooth(10.83,13.54,t)
       const target=2.77-4*.845
       const tx=1.9*sin(2*t),ty=1.9*cos(1.22*t)
       const look=input.tap>=0?1-smooth(1.1,2.3,input.tap):0
       magnifier.position.set(mix(tx,0,Math.max(discover,look)),mix(ty,target,Math.max(discover,look)),1.5)
       magnifier.rotation.y=.19+.064*sin(t)
       const hit=Math.max(discover,look)
       code.visible=hit>.91
       rows.forEach((row,i)=>{
         row.position.z=i===4?.68*hit:.04*sin(i+t*1.2)
         row.position.x=.19*sin(i*.91+1.32*t)*(1-hit)
         row.rotation.y=smooth(13.7+i*.04,15.45+i*.04,t)*PI*2
       })
       scan.rotation.y+=.57*smooth(14.26,16.44,t)
    }
  }
}
