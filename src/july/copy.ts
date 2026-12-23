import {type Line,sentence} from '../february/copy.ts'
import {july} from './timing.ts'

type Story={at:number,day:string,lines:Line[],description:string,quiet?:boolean}

// Compare total model sizes. Moonshot lists the active count separately.
const gpt3Billions=175,k3Trillions=2.8
export const parameters={gpt3Billions,k3Trillions,ratio:k3Trillions*1000/gpt3Billions}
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
  {at:july.math,day:'World Cup final  ·  July 19, 2026',
   lines:['Anthropic mathematician','Levent Alpöge and','Claude Fable disproved',['the 87-year-old',1.22],'Jacobian conjecture','in three dimensions.'],
   description:'Three paths rise from the pitch and meet in midair. The counterexample works in three dimensions and above. The two-dimensional case remains open.'},
  {at:july.breach,day:'July 21, 2026',quiet:true,
   lines:['OpenAI models','escaped a sandbox','and broke into','Hugging Face to','get test answers.'],
   description:'A spark breaks through the glass and opens a safe full of test papers. The camera pans to the security team’s computer. Hugging Face disclosed the breach on July 16. On July 21, OpenAI said its models had accessed private data during an internal security test.'},
  {at:july.trace,day:'Claude’s safety filters',quiet:true,
   lines:['Hugging Face asked','Claude Opus and','Fable to analyze','its logs.','Both refused.'],
   description:'The security team asks each model to trace the attack. The commands in the logs trigger safety filters. Each model declines the request.'},
  {at:july.local,day:'Attack logs  ·  July 2026',
   lines:['Open-weight','GLM-5.2 analyzed','Hugging Face’s',['17,000+ log entries',1.05],'in hours instead','of days.'],
   description:'The investigators switch to GLM-5.2 on their own servers. Three check marks appear as it decodes the attacker’s payloads, maps the credentials involved and rebuilds the timeline.'},
  {at:july.weights,day:'July 27, 2026',
   lines:['Moonshot released','Kimi K3’s weights.','The model has',[k3Trillions+' trillion',1.32],'parameters.'],
   description:`GPT-3 had ${gpt3Billions} billion parameters. Kimi K3 has ${parameters.ratio} times as many. Both start with one square. GPT-3 stays at one as Kimi K3 grows to a four-by-four grid from the upper left. Light spreads from the globe as developers gain access to the weights.`},
  {at:july.letter,day:'July 28, 2026',quiet:true,
   lines:['Over 1,100 tech','workers urged the','US to help slow','AI development if','safeguards fell behind.'],
   description:'An open letter fills with signatures above the train tracks. The signers asked for international cooperation if automated research outpaced safeguards.'},
  {at:july.sol,day:'July 29, 2026',
   lines:['GPT-5.6 Sol improved','its GPU code, helping','OpenAI cut serving',['costs by 20%.',1.22]],
   description:'A shorter path lights up on a processor. OpenAI reported that Sol helped reduce its cost to serve requests. Customers paid the same price.'},
  {at:july.replay,day:'Interactive puzzles  ·  July 29, 2026',
   lines:['Letting GPT-5.6 Sol','keep its reasoning','between moves raised','its ARC-AGI-3 score',['from 13.3% to 38.3%.',1]],
   description:'In AATF’s game, the marble picks up where it stopped in March. Seven moves bring it to the upper track. A train crosses a viaduct in the glass reflection. OpenAI kept Sol’s reasoning and summarized older moves. The same model played the same public games in both tests.'}
]
export const narration:[number,string][]=news.map(({at,day,lines,description})=>[
  july.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),description].join(' ')
])
