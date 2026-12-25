import {type Line,sentence} from '../february/copy.ts'
import {events,june} from './timing.ts'

type Story={at:number,day:string,lines:Line[],scene:string,follow?:[number,...string[]],quiet?:boolean}
// The last number of each row is its length in minutes, for the bars.
// Bring in the second result as the shared code reaches the far bench.
export const trainingTimes=[
  [1.66,'1 agent','90+ min',90],
  [5.24,'8 agents sharing code','~40 min',40]
] as const
export const news:Story[]=[
  {at:june.debug,day:'Anthropic  ·  June 4, 2026',
   lines:['One debug flag crashed',['tens of thousands',1.06],'of training jobs.'],
   follow:[2.3,'Debugging time:','normally 2–3 days,','Claude ~2 hours.'],
   scene:'Every lamp stands for many training jobs, and all of them turn red. Claude switches off one setting after another, and five times nothing changes. The sixth is the debug flag. The lamps turn green again. The hands of a small clock have moved two hours. Anthropic estimated that this work normally takes two to three days.'},
  {at:june.launch,day:'June 9, 2026',
   lines:['Anthropic released',['Claude Fable 5.',1.16]],
   follow:[2.9,'Glasswing partners got','Mythos 5, the same model','with fewer safeguards.'],
   scene:'Skunky watches a miniature train leave the station. Its green light changes three days later.'},
  {at:june.stripe,day:'Anthropic  ·  June 9, 2026',
   lines:['Fable 5 migrated Stripe’s','50-million-line','Ruby codebase',['in a day.',1.25]],
   follow:[3.9,'By hand, a team would have','needed over two months.'],
   scene:'A day passes over a railway yard. As the Fable 5 train runs through, new brass rails replace the old iron ones and every signal lamp turns from red to green. Anthropic published the result from Stripe’s early testing.'},
  {at:june.ace,day:'June 10, 2026',
   lines:['Sony reported its','table tennis robot beat',['7 of 8 pros.',1.35]],
   scene:'The scoreboard compares Sony’s tests. In 2025, Ace lost to both pros it faced. In the 2026 tests, it won at least one match against seven of eight pros.'},
  {at:33.96,day:'June 10, 2026',
   lines:['Ace beat Olympic','silver medalist','Miu Hirano',['twice.',1.25]],
   scene:'Ace won the first match 11 to 6 and 11 to 3, and the second 11 to 3 and 11 to 7.'},
  {at:june.stop,day:'June 12, 2026',quiet:true,
   lines:['Anthropic suspended','Fable 5 and Mythos 5','three days after launch.'],
   follow:[4.07,'US export controls barred','foreign nationals from','using either model.'],
   scene:'The signal turns red. The train brakes and stops. Anthropic said it could not check nationality in real time.'},
  {at:june.proof,day:'First Proof heat flow  ·  June 16, 2026',
   lines:[['In under eight hours,',1.06],'ProofCouncil’s AI proved','what took three','mathematicians','four to five weeks.'],
   follow:[5.9,'All three reviewers called','it essentially flawless.'],
   scene:'Weeks of calendar pages fly past. A single watch rewinds and stops at 7 hours, 32 minutes and 41 seconds. The mathematicians estimated their time. The clock shows how long the AI ran.'},
  {at:june.lab,day:'June 17, 2026',
   lines:['Molecule.one ran',['10,080 reactions',1.1],'to test additives','GPT-5.4 suggested.'],
   follow:[3.92,'Average yield rose','from 16.6% to 25.2%.'],
   scene:'Two cylinders compare average yields on the same scale. The chemists got more of the product they were trying to make.'},
  {at:june.fleet,day:'ENPIRE  ·  June 18, 2026',
   lines:['AI agents taught','robots to insert pins',['without human',1.08],['intervention.',1.08]],
   follow:[trainingTimes[0][0],'1 agent: 90+ min.','8 agents sharing code: ~40 min.'],
   scene:'A pin catches the rim of a 4 mm hole. The second try lands closer. The camera pulls back to show eight robots, each with its own agent. They test different approaches at the same time and share working code through Git. The times show how long training took to reach near-perfect accuracy. People helped to set up the task beforehand.'},
  {at:june.security,day:'Five Eyes joint warning  ·  June 22, 2026',quiet:true,
   lines:['Cyber agencies in five','countries warned: AI will','transform cyberattacks',['within months.',1.13]],
   scene:'The US, UK, Canada, Australia and New Zealand light up on a globe in a dark room. One red arc crosses it and leaves a red point, then another. The agencies said frontier AI would change attack and defense, and that defenders already had less time to patch new flaws.'},
  {at:events.call,day:'Five Eyes joint warning  ·  June 22, 2026',quiet:true,
   lines:['“Breaches will occur.”','Their call to leaders:','patch faster,',['prepare now.',1.13]],
   scene:'The arcs come from every direction, faster and faster, and the red points stay. The agencies told leaders to assume breaches will occur, to test their response plans and to patch sooner.'},
  {at:june.seam,day:'The Guardian  ·  June 24, 2026',quiet:true,
   lines:['Indian factories asked','garment workers to','film their hands for','robot training.'],
   follow:[4.95,'Workers at six factories got','no extra pay for the footage.'],
   scene:'A camera on a worker’s forehead records her two hands as they guide red cloth under the needle of a sewing machine. A worker near Delhi told The Guardian that managers had not explained why they wanted recordings.'},
  {at:june.silicon,day:'Jalapeño  ·  June 24, 2026',
   lines:['AI helped engineers','shrink circuits for','OpenAI’s first chip.'],
   follow:[3.52,'Design took 9 months','instead of the usual 18–24.'],
   scene:'A miniature city rises as the circuits light up. Engineers used AI to compare designs and check arithmetic circuits. They sent the design for fabrication in nine months. OpenAI’s hardware lead put a typical design cycle at 18 to 24 months.'},
  {at:june.signals,day:'Brain2Qwerty  ·  June 29, 2026',
   lines:['Meta’s AI used only','brain signals to','decode what','people typed.'],
   follow:[5.59,'It averaged','61% word accuracy','across nine volunteers.'],
   scene:'Skunky watches a recording play back with his paws in his lap. Four pulses travel from the scanner to the monitor. The words “Make it snow again.” appear, then snow falls over the windmill. This example recalls May. The volunteers typed during the original recordings.'}
]
// The two cards of the June 22 warning share a camera move. Trade them as the
// globe turns, without taking a second establishing beat between them.
export function exposure(at:number,next:number){
  const delay=at===0?.4:at===june.silicon?.47:.04
  const fadeIn=at===0?.35:at===events.call?.28:at===june.security?.36:at===june.fleet?.26:.44
  const lead=next===june.silicon?3.06:next===events.call?.31:next===june.launch?.24:.49
  return {from:at+delay,visible:at+delay+fadeIn,until:next-lead,hidden:next-lead+Math.min(.41,lead-.08)}
}

export const narration:[number,string][]=news.map(({at,day,lines,follow,scene})=>[
  june.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),follow?.slice(1).join(' '),scene].filter(Boolean).join(' ')
])
