import {type C,ease,tint,type,windowed} from './paint.ts'
import {terminals} from './terminals.ts'
const ivory='#fff7df',gold='#ffcc69'
const january=['In January,','5 agents','wrote code in parallel.']
const september=['By September,','10,000 agents','had solved a','Millennium Prize Problem.']
const change=40.5
export const cues:[number,string][]=[
  [0,'AATF’s 2025 AI Year in Review. “2026 will be faster.”'],
  [6.78,'January 2, 2026. Boris Cherny ran five Claude Code agents in parallel.'],
  [12.15,'Skunky writes a five below the five terminal windows and underlines it.'],
  [16,'Eight months later.'],
  [21.5,'The five lit windows in the glass become a city.'],
  [25.26,'September 8, 2026. A team of roughly 10,000 OpenAI agents showed how the Navier–Stokes equations can break down.'],
  [33.6,'The lights spiral inward and stretch into a column. Skunky watches the lights fade from the glass.'],
  [37.28,january.join(' ')],
  [change,september.join(' ')],
  [45,'Skunky turns the page. AATF’s 2026 AI Year in Review.']
]
function veil(c:C,w:number,h:number,phone:boolean,amount:number,limit:number){
  c.save()
  c.globalAlpha*=amount
  c.fillStyle=tint(c,0,0,phone?0:limit,phone?limit:0,'#081621fa','#081621f1','#091522de','#081925a1','#0e233500')
  c.fillRect(0,0,w,h)
  c.restore()
}

function dateLine(c:C,s:string,x:number,y:number,size:number,center=false){
  type(c,s,x,y,size,gold,'600 Jet',center?'center':'left')
}

function lines(c:C,a:string[],x:number,y:number,size:number,step:number,w:number,font='700 Gotham',color=ivory,center=false){
  a.forEach((line,i)=>type(c,line,x,y+i*step,size,color,font,center?'center':'left',w))
}

export function captions(c:C,w:number,h:number,t:number,reduced:boolean,tab?:[number,number],cut=12.13){
  if(t<6.78)return
  c.save()
  const r=w/h,phone=r<1.12,ref=Math.min(w,h*2),l=w*.059,sw=phone?w*.88:w*.368
  const center=phone?w*.5:l
  if(t<12.16){
    c.globalAlpha*=windowed(t,6.78,7.04,cut-.25,cut)
    veil(c,w,h,phone,1,phone?h*.408:w*.468)
    const headline=['Boris Cherny ran five','Claude Code agents','in parallel']
    if(phone){
      const f=Math.min(w*.061,h*.035)
      const k=Math.min(w*.604,h*.397)
      dateLine(c,'January 2, 2026',center,.057*h,f*.68,true)
      lines(c,headline,center,.057*h+1.38*f,f,1.11*f,sw,'700 Gotham',ivory,true)
      terminals(c,(w-k)*.5,h*.057+4.3*f,k,t,reduced)
    }else{
      const f=Math.min(w*.0302,h*.057)
      const k=tab?tab[0]-l:w*.224
      dateLine(c,'January 2, 2026',l,h*.105,Math.max(f*.608,Math.min(w*.021,12.5)))
      lines(c,headline,l,h*.105+f*1.45,f,1.131*f,sw)
      terminals(c,l,(tab?tab[1]:h*.422)-k*.071,k,t,reduced)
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
  }else if(t>=25.24&&t<33.55){
    // Leave the final swell to the windows alone.
    const lead=windowed(t,25.24,25.78,33.06,33.55)
    const number=ease(26.42,27.12,t),tail=ease(27.08,27.52,t)
    c.globalAlpha*=lead
    const f=phone?Math.min(w*.054,h*.034):ref*.0252
    const k=phone?Math.min(w*.156,h*.1):ref*.089
    const y=phone?.057*h:h*.105
    veil(c,w,h,phone,phone?.73:.58,phone?y+2.35*k:w*.46)
    dateLine(c,'September 8, 2026',center,y,phone?f*.76:Math.max(ref*.0183,Math.min(w*.021,12.5)),phone)
    lines(c,['A team of roughly'],center,y+f*1.5,f,f,sw,'700 Gotham',ivory,phone)
    const by=y+f*1.5+k*.937
    c.save();c.globalAlpha*=number
    type(c,'10,000',center,by+(reduced?0:(1-number)*f*.35),k,gold,'900 Gotham',phone?'center':'left',sw)
    c.restore()
    c.globalAlpha*=tail
    lines(c,['OpenAI agents showed how','the Navier–Stokes equations','can break down.'],center,by+f*1.35,f*.93,f*1.11,sw,'700 Gotham',ivory,phone)
  }else if(t>=37.18){
    // The fifth piano note lands as the new count fades in.
    // Hold the result through the first notes of the title.
    const first=t<change,copy=first?january:september
    const f=phone?Math.min(w*.057,h*.038):ref*.024
    const big=f*1.62,top=phone?h*.052+f:h*.11+f
    const width=phone?sw:w*.347
    // Keep the lamp shaded until the camera cuts to the overhead shot.
    // Only the lettering fades out before the cut.
    c.globalAlpha*=ease(37.18,37.4,t)
    veil(c,w,h,phone,1,phone?top+f*6.4:w*.46)
    c.globalAlpha*=1-ease(44.72,44.95,t)
    c.globalAlpha*=first?1-ease(change-.14,change,t):ease(change,change+.14,t)
    lines(c,[copy[0]],center,top,f,f,width,'700 Gotham',ivory,phone)
    lines(c,[copy[1]],center,top+big*1.03,big,big,width,'900 Gotham',gold,phone)
    lines(c,copy.slice(2),center,top+big*1.03+f*1.32,f,f*1.15,width,'700 Gotham',ivory,phone)
  }
  c.restore()
}
