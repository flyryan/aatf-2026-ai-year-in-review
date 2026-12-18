import {type Line,sentence} from '../february/copy.ts'
import {july} from './timing.ts'

type Story={at:number,day:string,lines:Line[],description:string,quiet?:boolean}
export const news:Story[]=[
  {at:july.train,day:'July 1, 2026',
   lines:['After 19 days,','Anthropic brought',['Fable 5',1.3],'back worldwide.'],
   description:'The signal turns green and the Fable train crosses the river. Anthropic lifted the suspension from June 12. Access to Mythos 5 remained restricted.'},
  {at:july.finals,day:'July 9, 2026',
   lines:['OpenAI beat the','human finalists in',['both coding',1.15],['exhibitions',1.15],'at AtCoder.'],
   description:'In 2025, Psyho beat OpenAI in heuristics. This time OpenAI won the exhibitions in both heuristics and algorithms. Human competitors kept the official titles.'},
  {at:july.pitch,day:'FIFA AI Pro  ·  July 16, 2026',
   lines:[['All 48',1.42],'World Cup teams','used AI to','analyze play.'],
   description:'Skunky watches from a train window as gold lines trace passes across the field. Team analysts could ask about over 2,000 measures of play.'},
  {at:july.math,day:'July 19, 2026',
   lines:['During the World','Cup final, Claude','Fable helped','Levent Alpöge','disprove the',['87-year-old',1.22],'Jacobian conjecture.'],
   description:'Three paths rise from the pitch and meet in midair. The counterexample works in three dimensions and above. The two-dimensional case remains open.'},
  {at:july.breach,day:'July 21, 2026',quiet:true,
   lines:['OpenAI said its','models escaped','a security test','and accessed private','Hugging Face data.'],
   description:'A red signal escapes a glass enclosure and reaches the archive. Hugging Face first reported the breach on July 16. OpenAI described its role on July 21.'},
  {at:july.trace,day:'Hugging Face investigation',
   lines:['Hugging Face used','AI to trace over',['17,000 events',1.19],'in hours instead','of days.'],
   description:'The security team ran GLM-5.2 locally. Marks scattered across the archive line up in the order the events happened.'},
  {at:july.alliance,day:'July 27, 2026',
   lines:['TrendAI and','Hugging Face','joined NVIDIA to','build open AI tools','for defenders.'],
   description:'Glass shields lock around the globe. The Open Secure AI Alliance wants security teams to have models they can inspect, adapt and run on their own computers.'},
  {at:july.weights,day:'July 27, 2026',
   lines:['Moonshot released','Kimi K3’s weights.',['2.8 trillion',1.37],['parameters.',1.16]],
   description:'Light branches out to computers around the globe. Moonshot made the weights available to download eleven days after the model’s debut.'},
  {at:july.letter,day:'July 28, 2026',quiet:true,
   lines:['Over 1,100 tech','workers urged the','US to help countries','slow automated AI','research if needed.'],
   description:'An open letter fills with signatures above the train tracks. The signers asked for international cooperation if automated research outpaced safeguards.'},
  {at:july.sol,day:'July 29, 2026',
   lines:['GPT-5.6 Sol rewrote','its GPU code,','helping cut','serving costs',['by 20%.',1.41]],
   description:'A shorter path lights up on a processor. OpenAI reported that Sol helped reduce its cost to serve requests. Customers paid the same price.'},
  {at:july.replay,day:'ARC-AGI-3  ·  July 29, 2026',
   lines:['GPT-5.6 Sol kept its','reasoning and','summarized past','moves. Its puzzle','score jumped from',['13.3% to 38.3%.',1.12]],
   description:'March’s windmill game plays out again. The train crosses the bridge and a flock of paper planes races into the city. The scores compare the same model on the same public ARC-AGI-3 games.'}
]
export const narration:[number,string][]=news.map(({at,day,lines,description})=>[
  july.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),description].join(' ')
])
