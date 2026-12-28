import {type Set,type C,TAU,brass,edge,cyan,pearl,gold,tint,spot,cover,locate,camera,ease,halo,
  rect,oval,indicator,paint,cabinet,line,text,dissolve,rand,sat,mix,track,windowed,pulse,bolt,sparkle,specks} from './stage.ts'

// The last newspaper column continues as three engraved number ribbons.
// Show only a short prefix. The ellipsis and fraction are explanatory,
// not an attempt at demonstrating irrationality by inspecting digits.
export const numbers=['2.718281828459045','3.141592653589793','5.859874482048838']
function strip(c:C,i:number,t:number,y:number){
  const cause=i===2?1.37:.03+i*.24
  const col=i===2?gold:i===1?cyan:pearl
  const run=ease(cause,cause+.94,t)
  const speed=1-run
  const sign=i===1?-1:1
  const slide=sign*speed*542
  c.save()
  c.translate(0,y)
  dissolve(c,ease(cause-.17,cause+.25,t),()=>{
    c.save()
    const aperture=rect(c,-327,-62,666,117,9,'#041524',3,'#906837')
    c.clip(aperture)
    c.beginPath();c.rect(-258,-62,597,117);c.clip()
    const lift=i===2?-.08:.021
    for(let j=-6;j<20;j++){
      const x=-229+55*j+slide
      if(x< -389||x>395)continue
      const p=(x-18)/341
      c.save()
      c.translate(x,21*p*p)
      c.rotate(p*lift)
      c.scale(1-.195*p*p,1-.06*p*p)
      const n=numbers[i][(j+17)%17]
      const d=j===9?'…':n
      const v=j>9?0:1
      rect(c,-26,-75,52,139,4,tint(c,0,-68,0,75,'#091524','#264552','#102737','#050e1a'),1.1,'#615036')
      line(c,[-22,-58],[18,-58],1.4,'#b7914c')
      if(v)text(c,d,0,19,62,col,'700 Jet','center')
      c.restore()
    }
    rect(c,-328,-64,670,122,0,tint(c,-331,0,345,0,'#0b121ddf','#12172800','#0c172100','#0c172100','#0c172144','#11141ac8'))
    c.restore()
    for(const u of [-339,348]){
      rect(c,u-10,-69,19,132,6,brass(c,-69,63),2,edge)
      bolt(c,u,-44,5,0)
      bolt(c,u,42,5,0)
    }
    const flash=pulse(t,cause+.87,.13)
    halo(c,20,0,343*flash,76*flash,i===1?'cyan':'gold')
    rect(c,-317,-48,44,90,6,'#0d1b26')
    text(c,['e','π','='][i],-296,15,i===2?47:57,col,'italic Georgia','center')
  })
  c.restore()
}
export function constants(s:Set){
  const {t,c,w,h,a}=s
  const lower=ease(2.02,3.31,t)
  const z=track(t,[[-.31,1.46,-.65],[.68,1.12,-.18],[2.3,1,-.064],[3.5,.91,-.018],[4.26,.93,.064],[5.2,1.23,.65]])
  c.save()
  camera(s,1.35-.12*lower,-18*t,66-24*t)
  cover(c,a['diode-mat'],w,h)
  c.restore();c.save()
  locate(s,z,6,-91*lower,-.051+.041*lower)
  spot(c,0,81,590,465,'#000714cf','#211b1b00')
  // The result comes out from under the machine.
  dissolve(c,lower,()=>{
    const y=233+50*lower
    c.save();c.translate(0,y)
    text(c,'e + π',-137,29,91,pearl,'italic Georgia','center')
    text(c,'≠',64,31,107,gold,'bold Georgia','center')
    line(c,[156,4],[272,4],5,pearl)
    for(const [letter,dy] of [['a',-12],['b',78]] as const){
      text(c,letter,214,dy,77,pearl,'italic Georgia','center')
    }
    c.restore()
    const fire=pulse(t,3.19,.21)
    halo(c,62,y+3,156*fire,154*fire)
    sparkle(c,95,y-23,44*fire,.24)
  })
  cabinet(c,-386,-228,779,438,27,tint(c,0,-212,0,240,'#83562d','#ffdb8f','#806340','#4e311f'))
  cabinet(c,-373,-212,753,405,18,undefined,false)
  strip(c,0,t,-139)
  strip(c,1,t,-7)
  line(c,[-319,56],[326,56],2,gold)
  strip(c,2,t,129)
  rect(c,-395,-112,69,70,32,brass(c,-115,-41),2.5,edge)
  oval(c,-361,-78,25,25,'#241827')
  text(c,'+',-361,-64,38,pearl,'700 Jet','center')
  c.restore()
}

export const sockets=17
export const turnOn=(i:number)=>1.64+i*.171-i*i*.00253
function contact(c:C,t:number,y:number,row:number){
  const label=row?'Jalapeño':'Rubin'
  const color=row?cyan:gold
  const n=row?sockets:1
  c.save()
  c.translate(0,y)
  text(c,label,-255,-72,39,pearl,'700 Gotham')
  const run=ease(.22,.89,t)
  for(const side of [-1,1]){
    const v=side*18
    // From the first of the five traces beside the chip to the gauge.
    line(c,[-357,v],[-253,v],10,edge)
    line(c,[-357,v],[-253,v],5,'#936445')
    line(c,[-357,v],[-357+run*104,v],4,'#c0f8ff')
  }
  rect(c,-299,-42,588,98,12,'#081826',3,'#a68651')
  for(let i=0;i<sockets;i++){
    const u=turnOn(i)-(row?0:.51)
    const x=-279+i*33,live=i<n?ease(u-.14,u+.12,t):0
    rect(c,x,-29,24,72,6,tint(c,x,-31,x+26,48,'#496272','#0c2636','#184155'),2,'#050e16')
    dissolve(c,live,()=>{
      rect(c,x,-29,24,72,5,tint(c,0,-31,0,48,color,pearl,color),1.8,color)
      halo(c,x+12,6,35,69,row?'cyan':'gold')
    })
    if(i<n){
      const f=pulse(t,u+.062,.08)
      halo(c,x+12,7,123*f,101*f,row?'cyan':'gold')
      sparkle(c,x+12,5,34*f,.18)
    }
  }
  const show=row?turnOn(sockets-1):1.13
  dissolve(c,ease(show-.05,show+.29,t),()=>{
    text(c,n+'×',274,-70,58,color,'900 Gotham','right')
  })
  c.restore()
}
// Baselines of the two results, and the rule below their heading.
export const rows=[-38,177],rule=-184
export function jalapeno(s:Set){
  const {t,c,w,h,a}=s
  const z=track(t,[[-.5,2.75,-.23],[0,2.375,-.71],[1.22,.84,-.09],[3.15,.818,-.004],[5.1,.868,.055],[6.72,1.86,.77]])
  const x=z*mix(428,86,ease(-.06,1.24,t))-176*ease(5.13,6.72,t)
  const y=4-64*z*(1-ease(0,1.25,t))
  c.save()
  camera(s,z/.77,(x-71),y)
  cover(c,a['diode-mat'],w,h)
  c.restore();c.save()
  locate(s,z,x,y,-.011+.028*ease(0,2,t)-.12*ease(5.45,6.82,t))
  spot(c,-34,95,686,469,'#050a16d9','#09121d00')
  cabinet(c,-305,-283,669,607,25,tint(c,-285,-274,384,304,'#372e22','#b78851','#7c642e','#4f371e'))
  cabinet(c,-292,-267,644,578,23)
  // One input supplies both paths. Model the conductive traces beneath
  // the chip, with identically timed pulses at the branch point.
  c.save();c.translate(33,0)
  rows.forEach((y,i)=>contact(c,t,y,i))
  c.restore()
  for(let i=-2;i<=2;i++){
    const x=-314+i*6
    line(c,[x,rows[0]-19],[x,rows[1]+19],2.4,'#f8d278')
  }
  const brightness=ease(.09,.67,t)
  c.drawImage(a.chip,-561,-66,268,268)
  dissolve(c,brightness,()=>{
    halo(c,-426,69,112,119,'cyan')
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const slot=(t*.82+.33*i)%1
      const x=mix(-423,-314,ease(0,.5,slot)),y=69+side*108*ease(.5,1,slot)
      halo(c,x,y,29,25,'white');oval(c,x,y,5,5,'#fff7b9')
    }
  })
  text(c,'Output per watt',26,-207,42,pearl,'900 Gotham','center')
  line(c,[-213,rule],[274,rule],2,'#c19553')
  text(c,'AgentX  ·  FP4',31,279,28,gold,'600 Jet','center')
  specks(c,t,24)
  c.restore()
}
