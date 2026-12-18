import {type Line,sentence} from '../february/copy.ts'
import {june} from './timing.ts'

type Story={at:number,day:string,lines:Line[],scene:string,follow?:[number,...string[]],quiet?:boolean}
export const news:Story[]=[
  {at:june.launch,day:'June 9, 2026',
   lines:['Anthropic released',['Claude Fable 5.',1.16]],
   follow:[3.42,'Glasswing partners got','Mythos 5, the same model','with fewer safeguards.'],
   scene:'Skunky watches a miniature train leave the station. Its green light changes three days later.'},
  {at:june.ace,day:'Sony’s report  ·  June 10, 2026',
   lines:['Sony’s table tennis','robot Ace beat',['7 of the 8 pros',1.14],'it faced this spring.'],
   scene:'Sony reported results from February through April. Ace won at least one match against seven of the eight professionals it played.'},
  {at:17.65,day:'Sony’s report  ·  June 10, 2026',
   lines:['On April 21, Ace beat','Olympic medalist','Miu Hirano',['twice.',1.25]],
   scene:'Ace won the first match 11 to 6 and 11 to 3, and the second 11 to 3 and 11 to 7. The next day, Nature published results from 2025, when Ace had lost to both pros it faced.'},
  {at:june.stop,day:'June 12, 2026',quiet:true,
   lines:['Three days after','launch, Anthropic','suspended Fable 5','and Mythos 5 worldwide.'],
   follow:[4.31,'US export controls barred','foreign nationals from','using either model.'],
   scene:'The signal turns red. The train brakes and stops. Anthropic said it could not check nationality in real time.'},
  {at:june.proof,day:'First Proof preprint  ·  June 16, 2026',
   lines:['A proof about heat flow','took three mathematicians','four to five weeks.'],
   follow:[5.03,'ProofCouncil’s AI agents','found another proof in','under eight hours.'],
   scene:'Weeks of calendar pages fly past. A single watch rewinds and stops at 7 hours, 32 minutes and 41 seconds. The mathematicians estimated their time. The clock shows how long the AI ran.'},
  {at:june.lab,day:'June 17, 2026',
   lines:['Molecule.one ran',['10,080 reactions',1.1],'to test additives','GPT-5.4 suggested.'],
   follow:[4.05,'Average yield rose','from 16.6% to 25.2%.'],
   scene:'Two cylinders compare average yields on the same scale. The chemists got more of the product they were trying to make.'},
  {at:june.case,day:'June 18, 2026',
   lines:['OpenAI’s o3 flagged','a possible gap','in a child’s','chromosome 22.'],
   follow:[5.63,'A genetic test confirmed','the missing piece.'],
   scene:'An illustration shows a gap on one copy of chromosome 22. Doctors checked the model’s suggestion with a genetic test.'},
  {at:june.seam,day:'The Guardian  ·  June 24, 2026',quiet:true,
   lines:['Indian factories asked','garment workers to','film their hands for','robot training.'],
   follow:[4.95,'Workers at six factories got','no extra pay for the footage.'],
   scene:'A camera records cloth passing under a sewing machine needle. A worker near Delhi told The Guardian that managers had not explained why they wanted recordings.'},
  {at:june.silicon,day:'June 25, 2026',
   lines:['IBM packed nearly',['100 billion',1.24],'transistors onto','a test chip the size','of a fingernail.'],
   scene:'Skunky peers through a magnifying glass at an illustration of the test chip. A miniature city rises from the chip as its circuits light up.'}
]
export const narration:[number,string][]=news.map(({at,day,lines,follow,scene})=>[
  june.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),follow?.slice(1).join(' '),scene].filter(Boolean).join(' ')
])
