import {type Line,sentence} from '../february/copy.ts'
import {july} from './timing.ts'

type Story={at:number,day:string,lines:Line[],description:string,quiet?:boolean}
export const news:Story[]=[
  {at:july.train,day:'July 1, 2026',
   lines:['After 19 days,','Anthropic brought',['Fable 5',1.3],'back worldwide.'],
   description:'The signal turns green and the Fable train crosses the river. Anthropic lifted the suspension from June 12. Access to Mythos 5 remained restricted.'},
  {at:july.finals,day:'July 9, 2026',
   lines:['OpenAI beat the','human finalists in',['both AtCoder',1.12],'coding exhibitions.'],
   description:'In 2025, Psyho beat OpenAI in heuristics. This time OpenAI won the exhibitions in both heuristics and algorithms. Human competitors kept the official titles.'},
  {at:july.pitch,day:'FIFA AI Pro  ·  July 16, 2026',
   lines:[['All 48',1.42],'World Cup teams','used AI to','analyze play.'],
   description:'Skunky watches from a train window as gold lines trace passes across the field. Team analysts could ask about over 2,000 measures of play.'},
  {at:july.math,day:'July 19, 2026',
   lines:['During the final,','Levent Alpöge and','Claude Fable','disproved the',['87-year-old',1.22],'Jacobian conjecture','in three dimensions.'],
   description:'Three paths rise from the pitch and meet in midair. The counterexample works in three dimensions and above. The two-dimensional case remains open.'},
  {at:july.breach,day:'July 21, 2026',quiet:true,
   lines:['OpenAI models','escaped a sandbox','and broke into','Hugging Face to','get test answers.'],
   description:'A red spark shatters the glass and races across the floor to the vault. During an internal security test, OpenAI’s models accessed private data. Hugging Face disclosed the breach on July 16. OpenAI identified its models on July 21.'},
  {at:july.trace,day:'Hugging Face investigation',quiet:true,
   lines:['AI providers’','safety filters','blocked requests','to analyze the','attack logs.'],
   description:'The logs contained the attacker’s commands. Those commands triggered safety filters when investigators asked AI services to analyze the logs. A paper request reaches the vault and comes back with a red X.'},
  {at:july.local,day:'On Hugging Face’s servers',
   lines:['GLM-5.2 reviewed',['17,000+ log entries',1.05],'in hours instead','of days.'],
   description:'Hugging Face ran the open model locally to reconstruct the attack and identify which credentials the attacker had accessed. Each pulse from the servers lights a glass shield around the globe.'},
  {at:july.weights,day:'July 27, 2026',
   lines:['Moonshot released',['all 2.8 trillion',1.23],'parameters of its','Kimi K3 model.'],
   description:'Light branches out to computers around the globe. Moonshot made the weights available to download eleven days after the model’s debut.'},
  {at:july.letter,day:'July 28, 2026',quiet:true,
   lines:['Over 1,100 tech','workers urged the','US to help slow','AI development if','safeguards fell behind.'],
   description:'An open letter fills with signatures above the train tracks. The signers asked for international cooperation if automated research outpaced safeguards.'},
  {at:july.sol,day:'July 29, 2026',
   lines:['GPT-5.6 Sol improved','its GPU code, helping','OpenAI cut serving',['costs by 20%.',1.22]],
   description:'A shorter path lights up on a processor. OpenAI reported that Sol helped reduce its cost to serve requests. Customers paid the same price.'},
  {at:july.replay,day:'ARC-AGI-3  ·  July 29, 2026',
   lines:['Letting GPT-5.6 Sol','remember its work','between moves','raised its puzzle','score from',['13.3% to 38.3%.',1.12]],
   description:'March’s windmill game plays out again. The train crosses the bridge as paper planes fly toward the city. OpenAI kept Sol’s reasoning and summarized older moves. The same model played the same public games in both tests.'}
]
export const narration:[number,string][]=news.map(({at,day,lines,description})=>[
  july.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),description].join(' ')
])
