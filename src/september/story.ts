import {type C,ease,mix,type as text,windowed} from '../overture/paint.ts'
import sheet from '../../art/september/cues.json' with {type:'json'}

type Line=[string,number?,number?]
type Beat={
  from:number,until:number,stamp?:string,
  wide:Line[],short?:Line[],still:number
}

// A negative size selects the gold face. Keep a single text source for
// the spoken accessibility cue and each aspect ratio's line breaks.
export const length=60
export const beats:Beat[]=[
  {from:0,until:4.94,still:2.01,stamp:'September 2026',
    wide:[['OpenAI’s agents'],['solved the'],['Navier–Stokes',-1.19],['Millennium'],['Prize Problem.']],
    short:[['OpenAI’s agents solved the'],['Navier–Stokes',-1.23],['Millennium Prize Problem.']]},
  {from:4.99,until:11.29,still:7.54,
    wide:[['For 90 years,',-1.17],['no one knew if'],['the equations for'],['fluid motion could'],['break down.']],
    short:[['For 90 years,',-1.17],['no one knew if the equations'],['for fluid motion could'],['break down.']]},
  {from:11.35,until:16.66,still:14.99,stamp:'September 1–5, 2026',
    wide:[['About 10,000',-1.28],['AI agents worked'],['on the same proof'],['at once.']],
    short:[['About 10,000 AI agents',-1.09],['worked on the same proof'],['at once.']]},
  {from:16.72,until:21.94,still:18.82,
    wide:[['OpenAI researchers'],['used Codex to share'],['promising ideas'],['between groups'],['of agents.']],
    short:[['OpenAI researchers used'],['Codex to share promising'],['ideas between groups'],['of agents.']]},
  {from:22,until:28.93,still:26.58,stamp:'For Navier–Stokes alone',
    wide:[['The agents sent'],['2.7 million',-1.4],['messages.'],['They generated about',.82,23.96],['130 billion',-1.35,24.21],['output tokens.',1,24.21]],
    short:[['The agents sent'],['2.7 million messages.',-1.08],['They generated about',1,23.96],['130 billion output tokens.',-1.03,24.21]]},
  {from:29.52,until:33.7,still:32.5,stamp:'September 5, 2026',
    wide:[['The agents found'],['a proof in about'],['88 hours.',-1.58]],
    short:[['The agents found a proof'],['in about'],['88 hours.',-1.44]]},
  {from:33.79,until:38.22,still:36.23,
    wide:[['In the proof,'],['a smooth force'],['creates a shrinking'],['vortex.',-1.18]],
    short:[['In the proof, a smooth force'],['creates a shrinking vortex.',-1.01]]},
  {from:40.83,until:46.4,still:44.35,
    wide:[['The equations'],['break down.',-1.11],['In finite time, the',.81],['fluid’s speed grows',.81],['without limit.',.81]],
    short:[['The equations break down.',-1],['In finite time, the fluid’s speed',.846],['grows without limit.',.846]]},
  {from:46.97,until:52.76,still:50.87,stamp:'September 6, 2026',
    wide:[['GPT‑6 Astra took'],['17 more hours',-1.13],['to write and check'],['the proof in Lean.']],
    short:[['GPT‑6 Astra took'],['17 more hours',-1.24],['to write and check the'],['proof in Lean.']]},
  {from:53.03,until:61,still:58.41,stamp:'September 8, 2026',
    wide:[['OpenAI published'],['the 166-page paper',-1.004],['and the code so'],['anyone could check'],['the proof.']],
    short:[['OpenAI published the'],['166-page paper',-1.18],['and the code so anyone'],['could check the proof.']]}
]
export function words(lines:Line[]){
  return lines.map(l=>l[0]).join(' ')
}

export const cues:[number,string][]=[
  ...beats.map(b=>[b.from,(b.stamp?b.stamp+'. ':'')+words(b.wide)] as [number,string]),
  [38.25,'The lights spiral in toward the center and stream out at both ends. Skunky looks up.'] as [number,string]
].sort((a,b)=>a[0]-b[0])
// Hold each composition through its caption fade. Keep the full-size
// wordless spiral visible through the next cue in reduced motion too.
function currentBeat(t:number){
  return beats.findLast(b=>b.from<=t)
}
function isReveal(t:number){return t>=38.22&&t<40.83}
export function stillTime(t:number){
  if(isReveal(t))return 39.52
  return currentBeat(t)?.still??beats[0].still
}

// Keep at least one beat between successive blocks of type, split evenly
// about the edit so the camera, musical accents and reading cues stay put.
const beat=60/sheet.bpm
const timing=beats.map(({from,until},i)=>{
  const before=i?from-beats[i-1].until:Infinity
  const after=beats[i+1]?beats[i+1].from-until:Infinity
  return {
    enter:from+Math.max(0,beat-before)/2,
    exit:until-Math.max(0,beat-after)/2,
    // Only clear the shade for a view that lasts at least a full second.
    fadeIn:before>=1,fadeOut:after>=1
  }
})

function layout(c:C,b:Beat,phone:boolean,y:number,max:number,limit:number){
  const lines=phone?(b.short||b.wide):b.wide
  let em=max
  for(const [line,ratio=1] of lines){
    c.font=(ratio<0?'900 ':'700 ')+Math.abs(ratio*max)+'px Gotham'
    em=Math.min(em,max*limit/c.measureText(line).width)
  }
  const pad=em*.398
  const stampH=b.stamp?em*.989:0
  let lineY=y+stampH,prev=1
  const baseline=lines.map(([,k=1])=>{
    if(Math.abs(k)<.91&&prev>=1)lineY+=pad
    const height=Math.abs(k)*em
    const start=lineY+.79*height
    lineY+=height*1.135
    prev=Math.abs(k)
    return start
  })
  return {em,baseline,lineY,lines}
}

export function captions(c:C,w:number,h:number,t:number,low:boolean){
  const i=beats.findLastIndex(a=>a.from<=t),b=beats[i]
  if(!b||isReveal(t))return
  const {enter,exit,fadeIn,fadeOut}=timing[i]
  const f=low?1:windowed(t,enter,enter+.362,exit-.338,exit)
  const opacity=low?1:(fadeIn?ease(enter,enter+.3,t):1)*(fadeOut?1-ease(exit-.3,exit,t):1)
  const phone=w/h<1.205, x=w*(phone?.5:.055)
  const y=phone?Math.max(h*.083,Math.min(h*.135,w*.149)):h*.081
  const align=phone?'center':'left'
  const limit=phone?.889*w:Math.min(w*.363,h*.69)
  const max=Math.min(w*(phone?.0605:.0317),h*(phone?.046:.054))
  c.save()
  const measure=(k:number)=>layout(c,beats[k],phone,y,max,limit)
  const {lines,em,baseline,lineY}=measure(i)
  // The top gradient can change height on a phone. Interpolate through
  // the edit in both directions, including when seeking straight to it.
  let depth=lineY
  if(phone&&!low){
    if(!fadeIn&&t<b.from+.7)depth=mix(measure(i-1).lineY,lineY,ease(-.7,.7,t-b.from))
    if(!fadeOut&&t>beats[i+1].from-.7)depth=mix(lineY,measure(i+1).lineY,ease(-.7,.7,t-beats[i+1].from))
  }
  function backdrop(desk:boolean,amount:number){
    if(amount<=0)return
    c.save()
    if(desk){
      const bottom=i===0?lineY:measure(0).lineY
      c.translate(x+limit*.23,y+(bottom-y)*.36)
      c.scale(limit*1.41,Math.max(.33*h,(bottom-y)*1.06))
    }
    const shade=desk?c.createRadialGradient(0,0,0,0,0,1)
      :phone?c.createLinearGradient(0,0,0,depth+h*.103):c.createLinearGradient(0,0,x+limit+w*.169,0)
    shade.addColorStop(0,'#061624f9')
    shade.addColorStop(.43,'#061829ed')
    shade.addColorStop(.69,phone?'#071929d9':'#061825a5')
    shade.addColorStop(1,'#071a2800')
    c.globalAlpha*=opacity*amount
    c.fillStyle=shade
    if(desk)c.fillRect(-1,-1,2,2)
    else c.fillRect(0,0,w,h)
    c.restore()
  }
  // Keep the first pool of shade above the glass until the side gradient
  // has taken its place in the tunnel.
  const change=beats[1].from
  if(!phone)backdrop(true,low?Number(i===0):1-ease(change,change+.62,t))
  backdrop(false,phone?1:low?Number(i>0):ease(change-.62,change,t))
  c.globalAlpha=f
  if(b.stamp)text(c,b.stamp,x,y+em*.474,em*.64,'#ffce75','600 Jet',align,limit)
  for(let i=0;i<lines.length;i++){
    const [line,k=1,at]=lines[i]
    const visible=at&&!low?ease(at,at+.42,t):1
    c.globalAlpha=f*visible
    const size=em*Math.abs(k),gold=k<0
    const y=baseline[i]+(1-visible)*em*.132
    text(c,line,x,y,size,gold?'#ffd074':'#fff7e3',gold?'900 Gotham':'700 Gotham',align)
  }
  c.restore()
}
