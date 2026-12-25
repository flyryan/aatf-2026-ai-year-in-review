import {type C,type,tint,ease,windowed} from '../overture/paint.ts'
import {cues as intro} from '../overture/captions.ts'

export const cues:[number,string][]=[...intro,
  [52.47,'January 6, 2026. GPT-5.2 Pro and Harmonic’s Aristotle solved Erdős problem 728. The question about factorials had been open since 1975. Lean checked the proof.'],
  [57.95,'January 12. Nat Sothanaphan published the proof in standard mathematical notation. Skunky underlines a factorial in the paper.'],
  [63,'January 27. Moonshot’s Kimi K2.5 could assign up to 100 agents to one request. Folded paper planes take off from Skunky’s notebook.'],
  [69.21,'Two planes land on the book. Smoke clears to reveal a map and a sketch of a windmill.'],
  [72.33,'January 29. Google’s Project Genie turned a picture into a world you could explore for up to 60 seconds. Skunky’s sketch fills with color. The sails turn as the camera follows the path to the windmill.'],
  [82,'January 30. NASA announced that Claude helped plan 456 meters of driving on Mars. The Perseverance rover made the drives on December 8 and 10, 2025.'],
  [86.92,'NASA engineers used surface photos to refine the route between sand ripples. Skunky moves the pin. Perseverance follows the route.']
]

const ivory='#fff7df',gold='#ffcd72'
type Line=string|[string,number]
export function captions(c:C,w:number,h:number,t:number,reduced:boolean,onward=false){
  if(t<63)return
  const flight=t<72,day=t<82&&!flight,mars=t>=82,phone=w/h<1.12
  const amount=flight?windowed(t,63.05,63.44,69.63,70.22):day?windowed(t,72.32,72.93,80.87,81.59):ease(82,82.38,t)*(onward?1-ease(91.56,91.82,t):1)
  c.save()
  const paper=mars?'#291617':day?'#0a2433':'#071728'
  const f=phone?Math.min(w*.0587,h*.0363):Math.min(w*.0287,h*.053)
  const x=w*.059,y=h*(phone?.055:.105)
  const lineMax=phone?w*.88:w*(flight?.36:.399)
  const extent=phone?y+f*(mars?8.25:day?8.4:6.5):w*(flight?.485:.555)
  // Hold the veil over the cut between Mars captions and the final frame.
  c.save()
  if(day)c.globalAlpha*=amount
  // The planes' veil is there from the cut and leaves with its words.
  if(flight)c.globalAlpha*=1-ease(69.63,70.22,t)
  if(!phone&&!mars){
    // Let the coast and the lamp stay in sunlight below the type.
    c.scale(w*(flight?.556:.682),h*(flight?.421:.679))
    const sky=c.createRadialGradient(.19,.26,.197,.19,.26,.822)
    sky.addColorStop(0,paper+(flight?'76':'ea'))
    sky.addColorStop(.49,paper+(flight?'46':'c4'))
    sky.addColorStop(1,paper+'00')
    c.fillStyle=sky;c.fillRect(0,0,2,2)
  }else{
    c.fillStyle=tint(c,0,0,phone?0:extent,phone?extent:0,
      ...((mars||day)?['ef','dd','c6','9c','00']:['cc','9a','75','30','00']).map(s=>paper+s))
    c.fillRect(0,0,w,h)
  }
  c.restore()
  c.globalAlpha*=amount
  c.translate(x,y+(reduced?0:(1-amount)*f*.24))
  const draw=(a:Line[],alpha=1,sub?:string)=>{
    if(alpha<=0)return
    c.save();c.globalAlpha*=alpha
    let top=f*.27
    for(const line of a){
      const strong=typeof line!=='string'
      const size=strong?line[1]*f:f
      top+=size*1.125
      type(c,strong?line[0]:line,0,top,size,strong?gold:ivory,strong?'900 Gotham':'700 Gotham','left',lineMax)
    }
    if(sub)type(c,sub,0,top+1.26*f,f*(phone?.72:.608),ivory,'600 Work','left',lineMax)
    c.restore()
  }
  const date=flight?'January 27, 2026':day?'January 29, 2026':'NASA  ·  January 30, 2026'
  type(c,date,0,0,f*(phone?.708:.626),gold,'600 Jet','left',lineMax)
  if(flight)draw(['Kimi K2.5 could assign',['up to 100 agents',1.37],'to one request.'])
  if(day)draw(['Google’s Project Genie','turned a picture into a','world you could explore',['for up to 60 seconds.',1.06]])
  if(mars){
    const first=1-ease(86.59,86.92,t), second=ease(86.94,87.24,t)
    draw(['Claude helped plan',['456 meters',1.49],'of driving on Mars.'],first,'Perseverance  ·  Dec. 8 & 10, 2025')
    draw(['NASA engineers used','surface photos to refine','the route between',['sand ripples.',1.21]],second)
  }
  c.restore()
}
