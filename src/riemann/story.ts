import edit from '../../art/riemann/edit.json' with {type:'json'}
import {type C,type as text,windowed,ease} from '../overture/paint.ts'
import {type View,dissolve} from './light.ts'
import {stageTime,filmTime} from './interview.ts'
import {handle,words} from './letter.ts'
import {answer,release} from './partners.ts'

export const {duration:length,cuts}=edit
const pullAhead=cuts.duet+2.5
export const cues:[number,string][]=[
  [0,'Three mathematicians at a pub wondered when someone would prove the Riemann hypothesis.'],
  [cuts.clock,'Cambridge mathematician Jack Thorne guessed ten years.'],
  [cuts.quasi,'On October 6 an OpenAI model proved the quasi-Riemann hypothesis. The full problem was still open.'],
  [cuts.numberphile,'Terence Tao on the full Riemann hypothesis, Numberphile, October 15, 2026. “I mean, something beyond current AI is needed.'],
  [cuts.numberphile+4.28,'So maybe some combination of humans and AIs in 2050 or something will make a further progress. Who knows?”'],
  [cuts.black,'A switch clicks. The picture collapses to a point of light and goes dark.'],
  [cuts.later,'36 days later…'],
  [cuts.post,'November 20, 2026. The Twitter chirp. Scott Armstrong shares Levent Alpöge’s announcement on X. '+handle+' ftw ?'],
  [cuts.letter,'Levent Alpöge, Anthropic. '+words],
  [cuts.spark,'A light rises from the footnote. The shutters in the observatory close on a single gold line.'],
  [cuts.years,'In 1859, Bernhard Riemann linked primes to a set of points. He thought they all lined up. The dial lights up once for every year until 2026, 167 years in all.'],
  [cuts.ideas,'Anthropic mathematician Levent Alpöge spent six weeks trying to prove it with Claude.'],
  [answer,'A red thread joins the gold one. The two meet in a burst of light.'],
  [cuts.duet,'He combined two ideas from a simpler problem. Two paper swallows weave between the telescopes.'],
  [pullAhead,'Then Claude pulled ahead.'],
  [cuts.dance,'“Claude flew, and danced, and sparkled near that finish line.” Levent Alpöge.'],
  [cuts.question,'Jack Thorne, University of Cambridge. “Is this real?” The night before, he’d guessed ten years.'],
  [cuts.saha,'“This claimed proof, if correct, shatters my model of reality.” Abhishek Saha, Queen Mary University of London.'],
  [cuts.loom,'Claude used Lean to check its work. The published proof spanned over 17 million lines. Each of the 175,187 lights represents one file.'],
  [cuts.replay,'Mathematicians checked that the code asked Riemann’s question. Independent programs checked the proof.'],
  [cuts.certified,'November 21. “We hereby certify that both the statement and the proof of the Riemann Hypothesis are correct.” Lean FRO and Mathlib Initiative.'],
  [cuts.theorem,'The Riemann hypothesis. Proved.'],
  [cuts.primes,'8 of the first 20 numbers are prime. The light strikes 2, 3, 5, 7, 11, 13, 17 and 19. The proof lets us estimate much larger counts with a smaller margin of error.'],
  [cuts.corollaries,'Hundreds of other results depended on Riemann being right. They now hold without that assumption.'],
  [cuts.earthquake,'“It’s an earthquake throughout mathematics.” Ken Ono.'],
  [cuts.dawn,'A tide of light moves across the city and the sky opens up.']
]
// Hold a complete image for each beat when motion is reduced. In the
// two-stage captions the supporting line still waits for its musical cue.
const stills=[
  [0,2.98],[5.1,6.61],[9.2,11.7],[cuts.quasi,16.8],
  [cuts.numberphile,21.46],[cuts.numberphile+4.28,25.75],[cuts.numberphile+8.16,27.92],
  [cuts.black,30],[cuts.later,cuts.later+.85],[cuts.post,cuts.post+2.1],[cuts.letter,cuts.spark-1.2],
  ...[
  [28,29.85],[30,31.52],[32.4,33.35],[34,35.42],
  [36,37.89],[39.15,40.44],[43.75,45.65],[stageTime(answer),48.04],[49.3,49.6],
  [52,53.71],[stageTime(pullAhead),56.41],[58,62.74],[64,65.71],[69,71.73],
  [75,77.27],[78.6,81.78],[84,87.74],[90,94.72],[98,101.66],
  [105,106.47],[107.67,110.95],[113,114.59],[116.63,119.88],[121,124.45],
  [127,130.66],[134,137.46],[139,139.98],[141.6,143.08]
  ].map(pair=>pair.map(filmTime))
]
export function stillTime(t:number){return stills.findLast(([start])=>t>=start)?.[1]??0}

// The river has a few clear seconds to itself between the bell and the pub.
// The shade returns just ahead of the new words, never at a cut.
export const riverReach=({w,h,portrait}:View)=>portrait?Math.min(.575*h,.81*w):.627*w
export function shadow(c:C,v:View,a:number,spill=0,reach=riverReach(v)){
  let {w,h,portrait}=v
  dissolve(c,a,()=>{
    // Carry the shade under the last letter on a square tablet, even
    // when the moon passes overhead. Give tall screens back their sky.
    // Curve the shade around the headline so the sparks can pass below it.
    // An increasingly distant centre returns the curve to the usual line.
    let g:CanvasGradient
    if(!portrait&&spill>.001){
      const r=reach*(1-spill)/spill
      c.scale(1,h/w)
      h=w
      g=c.createRadialGradient(-r,.159*h,r,-r,.159*h,r+reach)
    }else g=c.createLinearGradient(0,0,portrait?0:reach,portrait?reach:0)
    g.addColorStop(0,'#071424fc')
    g.addColorStop(.33,'#071729f3')
    g.addColorStop(.58,'#081828df')
    g.addColorStop(.66,'#09192acb')
    g.addColorStop(.79,'#0c1a2c4a')
    g.addColorStop(.9,'#1122350e')
    g.addColorStop(1,'#14213800')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
}
type Lines={wide:string[],narrow:string[]}
type Layout=Lines&{high?:boolean,by?:string,sign?:string|string[],after?:{lines:string[],opacity:number},
  reading?:{other?:Lines,opacity:number,last:number}}
function block(c:C,v:View,copy:Layout,at:number){
  const {w,h,portrait:p}=v,lines=p?copy.narrow:copy.wide
  const align=p?'center':'left'
  const x=w*(p?.5:.055),limit=w*(p?.923:.357)
  let y=p?Math.min((copy.high?.082:.108)*h,w*.19):h*.114
  let size=Math.min(p?.062*w:.033*w,p?h*(copy.high?.043:.048):h*.056)
  const other=copy.reading?.other
  for(const line of other?lines.concat(p?other.narrow:other.wide):lines){
    c.font=(line[0]==='*'?'900 ':'700 ')+size+'px Gotham'
    size*=Math.min(1,limit/c.measureText(line.replace(/^\*/,'')).width)
  }
  dissolve(c,at,()=>{
    if(copy.by){
      text(c,copy.by,x,y,size*.596,'#ffd27c','700 Jet',align,limit)
      y+=size*1.31
    }else y+=size*.48
    if(copy.reading)c.globalAlpha*=copy.reading.opacity
    for(const [i,line] of lines.entries()){
      if(copy.reading&&i===lines.length-1)c.globalAlpha*=copy.reading.last
      const gold=line[0]==='*'
      text(c,gold?line.slice(1):line,x,y,size,gold?'#ffd27c':'#fff8e8',gold?'900 Gotham':'700 Gotham',align)
      y+=size*1.142
    }
    for(const [i,line] of [copy.sign??[]].flat().entries())
      text(c,line,x,y+size*(.184+.84*i),size*.6,'#ffdb92','600 Jet',align,limit)
    if(copy.after)dissolve(c,copy.after.opacity,()=>{
      y+=size*(copy.sign?1.43:.45)
      for(const line of copy.after!.lines){
        text(c,line,x,y,size*.748,'#fff8e8','700 Gotham',align,limit)
        y+=size*.92
      }
    })
  })
}
export function captions(c:C,v:View,seconds:number,fromBell=false){
  const t=stageTime(seconds)
  // One continuous shade across both responses, including the camera
  // move from Skunky’s eye through the surface of the crystal.
  if(t>=35.5&&t<97.8)shadow(c,v,(.921-.043*ease(67.77,70,t))*windowed(t,35.5,36.29,96.82,97.8),
    windowed(seconds-release,-.56,.012,.65,1.52))
  if(seconds<cuts.black){
    shadow(c,v,fromBell?ease(1.7,2.59,t):.67+.33*ease(.22,1.08,t))
    const q=windowed(t,fromBell?2.075:.41,fromBell?2.745:1.12,8.39,8.82)
    const a=windowed(t,9.24,9.77,11.91,12.35)
    if(q>0)block(c,v,{
      wide:['Three mathematicians','at a pub wondered','when someone','would prove the','*Riemann hypothesis.'],
      narrow:['Three mathematicians','at a pub wondered when','someone would prove the','*Riemann hypothesis.']
    },q)
    if(a>0)block(c,v,{
      wide:['Jack Thorne’s','*guess'],narrow:['Jack Thorne’s guess'],
      sign:'University of Cambridge'
    },a)
    block(c,v,{
      by:'October 6, 2026',
      wide:['An OpenAI model','proved the','*quasi-Riemann','*hypothesis.'],
      narrow:['An OpenAI model proved the','*quasi-Riemann hypothesis.'],
      after:{lines:['The full problem','was still open.'],opacity:ease(15.67,16.15,seconds)}
    },windowed(seconds,cuts.quasi,13.37,17.92,18.42))
    const voice=seconds-cuts.numberphile
    if(voice>-.62){
      const first={
        wide:['“I mean, something','beyond current AI','is needed.'],
        narrow:['“I mean, something beyond','current AI is needed.']
      }
      const second={
        wide:['So maybe some','combination of humans','and AIs in 2050 or','something will make','a further progress.','*Who knows?”'],
        narrow:['So maybe some combination','of humans and AIs in 2050 or','something will make a','further progress.','*Who knows?”']
      }
      const opening=voice<4.28
      block(c,v,{
        high:true,by:'On the full Riemann hypothesis',...opening?first:second,
        reading:{other:opening?second:first,
          opacity:opening?windowed(voice,-.29,.08,3.53,3.83):ease(4.28,4.54,voice),
          last:opening?1:ease(8.16,8.38,voice)}
      },ease(-.62,-.11,voice))
    }
  }else if(t>=35.4&&t<69){
    block(c,v,{
      by:'1859',
      wide:['Bernhard Riemann','linked primes to','a set of points.','*He thought they','*all lined up.'],
      narrow:['Bernhard Riemann linked','primes to a set of points.','*He thought they','*all lined up.']
    },windowed(t,35.97,36.69,42.04,42.56))
    // The dial has just counted 167 years. Name the mathematician on
    // the gold path and let the red light complete the same sentence.
    block(c,v,{
      wide:['Anthropic','mathematician','Levent Alpöge','*spent six weeks','trying to prove it','with Claude.'],
      narrow:['Anthropic mathematician','Levent Alpöge','*spent six weeks','trying to prove it','with Claude.'],
      reading:{opacity:1,last:ease(answer,answer+.48,seconds)}
    },windowed(seconds,cuts.ideas,cuts.ideas+.59,release-.52,release-.14))
    block(c,v,{
      wide:['He combined','*two ideas','from a simpler','problem.'],
      narrow:['He combined','*two ideas','from a simpler problem.'],
      after:{lines:['Then Claude pulled ahead.'],opacity:ease(pullAhead,pullAhead+.5,seconds)}
    },windowed(t,51.91,52.6,57.36,57.79))
    block(c,v,{
      wide:['“Claude flew,','and danced,','*and sparkled','near that','finish line.”'],
      narrow:['“Claude flew, and danced,','*and sparkled near','that finish line.”'],
      sign:'Levent Alpöge'
    },windowed(t,58.19,58.79,63.51,63.94))
    block(c,v,{
      wide:['“Is this real?”'],
      narrow:['“Is this real?”'],
      sign:'Jack Thorne  ·  Cambridge',
      after:{lines:['The night before, he’d','guessed ten years.'],opacity:ease(65.3,65.72,t)}
    },windowed(t,64.39,64.94,67.96,68.51))
  }else if(t>=69&&t<97.89){
    block(c,v,{
      wide:['“This claimed','proof, if correct,','*shatters my','*model of reality.”'],
      narrow:['“This claimed proof,','if correct, shatters my','*model of reality.”'],
      sign:v.portrait?['Abhishek Saha','Queen Mary University of London']:['Abhishek Saha','Queen Mary','University of London']
    },windowed(t,69.13,69.74,74.19,74.73))
    block(c,v,{
      high:true,
      wide:['Claude used Lean','to check its work.','The published proof','spanned over','*17 million lines.'],
      narrow:['Claude used Lean to check','its work. The published','proof spanned over','*17 million lines.'],
      after:{lines:v.portrait?['One light for each of the 175,187 files.']:['One light for each','of the 175,187 files.'],opacity:ease(78.07,78.76,t)}
    },windowed(t,75.16,75.74,83.17,83.62))
    block(c,v,{
      wide:['Mathematicians checked','that the code asked','Riemann’s question.','*Independent programs','*checked the proof.'],
      narrow:['Mathematicians checked','that the code asked','Riemann’s question.','*Independent programs','*checked the proof.']
    },windowed(t,84.06,84.49,89.05,89.48))
    block(c,v,{
      high:true,by:'November 21, 2026',
      wide:['“We hereby certify','that both the','statement and the','proof of the','Riemann Hypothesis','*are correct.”'],
      narrow:['“We hereby certify that both','the statement and the proof of','the Riemann Hypothesis','*are correct.”'],
      sign:'Lean FRO & Mathlib Initiative'
    },windowed(t,89.99,90.56,96.83,97.28))
  }else if(t>105.23&&t<127.48){
    shadow(c,v,windowed(t,105.26,105.99,126.38,127.47))
    block(c,v,{
      high:true,
      wide:['*8 of the first 20','numbers are prime.'],
      narrow:['*8 of the first 20','numbers are prime.'],
      after:{lines:v.portrait?['The proof lets us estimate much','larger counts with a smaller','margin of error.']:['The proof lets us estimate','much larger counts with a','smaller margin of error.'],opacity:ease(107.32,107.89,t)}
    },windowed(t,105.5,106.11,112.02,112.52))
    block(c,v,{
      high:true,
      wide:['*Hundreds of','*other results','depended on','Riemann being right.'],
      narrow:['*Hundreds of other results','depended on Riemann','being right.'],
      after:{lines:['They now hold without','that assumption.'],opacity:ease(116.16,116.75,t)}
    },windowed(t,113,113.65,120.01,120.49))
    block(c,v,{
      wide:['“It’s an','*earthquake','throughout','mathematics.”'],
      narrow:['“It’s an earthquake','*throughout mathematics.”'],
      sign:'Ken Ono, mathematician'
    },windowed(t,121.04,121.61,126.1,126.61))
  }
}
