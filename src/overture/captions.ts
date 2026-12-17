
import {C,ease,paint,spot,tint,type,windowed} from './paint.ts'
import {rand} from '../stage/math.ts'
const ivory='#fff7df',gold='#ffcc69'
export const cues:[number,string][]=[
  [0,'AATF’s 2025 AI Year in Review. “2026 will be faster.”'],
  [7,'January 2, 2026. Boris Cherny runs five Claude Code sessions in his terminal.'],
  [12.15,'Skunky writes down the two tabs that need attention, three and five.'],
  [16,'Eight months later.'],
  [21.5,'The five lit windows in the glass become a city.'],
  [25.65,'In September, one team of roughly 10,000 OpenAI agents worked on the Navier–Stokes problem.'],
  [36,'The team started with a still fluid and a smooth force.'],
  [39.9,'The equations predicted unbounded speed in finite time.'],
  [45,'Skunky turns the page. AATF’s 2026 AI Year in Review.']
]
function veil(c:C,w:number,h:number,phone:boolean,amount:number,limit:number){
  c.save()
  c.globalAlpha*=amount
  c.fillStyle=tint(c,0,0,phone?0:limit,phone?limit:0,'#081621fa','#081621f1','#091522d9','#08192564','#0e233500')
  c.fillRect(0,0,w,h)
  c.restore()
}

function terminals(c:C,x:number,y:number,width:number,t:number){
  c.save();c.translate(x,y);c.scale(width/340,width/340)
  for(let i=0;i<5;i++){
    c.save()
    c.translate(i*69,0)
    const active=i===2?ease(7.23,7.41,t):i===4?ease(10.17,10.34,t):0
    const chime=active*(1-ease(i===4?10.34:7.41,i===4?10.95:8.02,t))
    if(active){
      c.save();c.globalAlpha*=.43*active+.47*chime
      spot(c,30,24,88,75,'#fa9228a9','#bb4a0000');c.restore()
    }
    c.translate(0,-5*active)
    const col=active?gold:'#f0e9d9'
    type(c,String(i+1),30,-11,active?21:17,col,'600 Jet','center')
    paint(c,'M0 0 H60 V42 H0Z',active?tint(c,0,0,0,42,'#ffe7a3','#f7aa47'):'#152e3d',1.15,active?'#ffdf86':'#8fb6bf')
    const tc=active?'#8d4717':'#94c0c5'
    paint(c,'M7 9 l4 3 -4 3 M14 15 h6',null,1.8,tc)
    for(let j=0;j<3;j++){
      const tick=Math.floor(t*(3.7+i*.57))
      c.fillStyle=tc
      c.fillRect(8,21+5*j,11+rand(43*i+j+tick)*30,1.7)
    }
    c.restore()
  }
  c.restore()
}

function lines(c:C,a:string[],x:number,y:number,size:number,step:number,w:number,font='700 Gotham',color=ivory,center=false){
  a.forEach((line,i)=>type(c,line,x,y+i*step,size,color,font,center?'center':'left',w))
}

export function captions(c:C,w:number,h:number,t:number,reduced:boolean){
  if(t<6.74||t>45)return
  c.save()
  const r=w/h,phone=r<1.1,ref=Math.min(w,h*2),l=w*.059,sw=phone?w*.88:w*.368
  const center=phone?w*.5:l
  if(t<12.16){
    c.globalAlpha*=windowed(t,6.76,7.08,11.88,12.16)
    veil(c,w,h,phone,1,phone?h*.421:w*.477)
    if(phone){
      const f=Math.min(w*.06,h*.035)
      lines(c,['Boris Cherny runs five','Claude Code sessions','in his terminal.'],center,h*.082,f,1.14*f,sw,'700 Gotham',ivory,true)
      const k=Math.min(w*.65,h*.45)
      terminals(c,(w-k)*.5,h*.228,k,t)
    }else{
      const f=Math.min(w*.0302,h*.061)
      lines(c,['Boris Cherny runs five','Claude Code sessions','in his terminal.'],l,h*.211,f,1.163*f,sw)
      terminals(c,l,h*.498,Math.min(w*.274,h*.56),t)
    }
  }else if(t>=15.89&&t<19.55){
    c.globalAlpha*=windowed(t,15.96,16.64,18.8,19.55)
    if(phone){
      veil(c,w,h,true,.75,h*.26)
      type(c,'Eight months later',center,h*.124,Math.min(w*.078,h*.06),ivory,'700 Gotham','center',sw)
    }else{
      veil(c,w,h,false,.87,w*.427)
      lines(c,['Eight months','later'],l,h*.37,ref*.041,ref*.044,w*.314)
    }
  }else if(t>25.52&&t<36){
    // Let the camera clear the rooftops before the number appears.
    const lead=windowed(t,25.52,26.42,35.38,35.99)
    const number=ease(27.12,27.86,t),tail=ease(27.93,28.59,t)
    c.globalAlpha*=lead
    const f=phone?Math.min(w*.055,h*.038):ref*.026
    const k=phone?Math.min(w*.156,h*.108):ref*.089
    const y=phone?Math.min(.074*h,w*.127):h*.214
    veil(c,w,h,phone,phone?.66:.52,phone?y+2.35*k:w*.46)
    if(phone){
      lines(c,['In September, one team of roughly'],center,y,f*.88,f*1.16,sw,'700 Gotham',ivory,true)
    }else{
      lines(c,['In September, one','team of roughly'],center,y,f,f*1.17,sw,'700 Gotham')
    }
    const by=y+k*.97+(phone?0:f*1.18)
    c.save();c.globalAlpha*=number
    type(c,'10,000',center,by+(reduced?0:(1-number)*f*.35),k,gold,'900 Gotham',phone?'center':'left',sw)
    c.restore()
    c.globalAlpha*=tail
    const end=phone?['OpenAI agents worked on','the Navier–Stokes problem.']:['OpenAI agents worked','on the Navier–Stokes','problem.']
    lines(c,end,center,by+f*1.36,f*.94,f*1.14,sw,'700 Gotham',ivory,phone)
  }else if(t>=36){
    const first=t<39.97
    c.globalAlpha*=windowed(t,36.01,36.38,44.57,44.99)
    const f=phone?Math.min(w*.063,h*.041):ref*.027
    veil(c,w,h,phone,.94,phone?h*.288:w*.38)
    const copy=first?phone?['The team started with','a still fluid and a','smooth force.']:['The team started','with a still fluid','and a smooth force.']:
      phone?['The equations predicted','unbounded speed','in finite time.']:['The equations','predicted unbounded','speed in finite time.']
    c.globalAlpha*=first?1-ease(39.7,39.97,t):ease(39.97,40.33,t)
    lines(c,copy,center,phone?h*.087:h*.223,f,f*1.16,phone?sw:w*.291,'700 Gotham',ivory,phone)
  }
  c.restore()
}
