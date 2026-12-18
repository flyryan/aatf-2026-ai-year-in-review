import {type Line,sentence} from '../february/copy.ts'
import {may} from './timing.ts'

type Shot={at:number,day:string,lines:Line[],scene:string,follow?:[number,...string[]]}
export const news:Shot[]=[
  {at:may.paper,day:'May 1, 2026',
   lines:['Eight mathematicians','used GPT-5.4 Pro’s','April proof to settle',['two more',1.34],'conjectures.'],
   scene:'A new paper slides over April’s scorecard. Follow the chain from 60 to 30 to 10 to 5 to 1. Each number divides the one before it.'},
  {at:may.fold,day:'MolmoAct 2  ·  May 5, 2026',
   lines:['Ai2’s robot learned','to fold a towel','with both arms.'],
   follow:[3.12,'Ai2 released the model and','700 hours of demonstrations.'],
   scene:'Each gripper takes one corner of a red towel. The arms lift the edge together and fold the towel in half. The demonstrations covered many different tasks.'},
  {at:may.colossus,day:'May 6, 2026',
   lines:['Anthropic booked all','the computing power','at SpaceX’s Colossus 1.'],
   follow:[2.55,'The site held more than','220,000 NVIDIA GPUs.'],
   scene:'Banks of lights turn on across an illustration of the data center at dusk.'},
  {at:may.winter,day:'Google I/O  ·  May 19, 2026',
   lines:['Gemini Omni could','change the weather','in a video with','one sentence.'],
   scene:'Skunky types “Make it snow.” In this AATF illustration, snow falls on January’s windmill. The sails keep turning.'},
  {at:may.compass,day:'May 20, 2026',
   lines:['An OpenAI model','disproved Paul Erdős’s',['80-year-old',1.31],'unit distance conjecture.'],
   scene:'Skunky sets a brass compass to the distance between two pins.'},
  {at:43.62,day:'Unit distance  ·  May 20, 2026',
   lines:['Seven pairs of pins','sit exactly one','unit apart.'],
   scene:'Seven brass rods join the pins to form two squares.'},
  {at:48.05,day:'Unit distance  ·  May 20, 2026',
   lines:['At a 30° tilt, two more','pairs sit exactly','one unit apart.'],
   scene:'The top row pivots. Two diagonals are now exactly one unit long too, for a total of nine pairs.'},
  {at:may.field+.1,day:'May 20, 2026',
   lines:['Erdős thought a','square grid was','nearly optimal.'],
   follow:[3,'With enough points, the','model’s patterns can beat','the grid by any factor.'],
   scene:'The six-pin example gives way to an expanding field of points. The proof covers arbitrarily large sets. The exact maximum remains open.'},
  {at:may.hall,day:'Project Glasswing  ·  May 22, 2026',
   lines:['With Mythos, security','teams found over',['10,000 flaws',1.32],'rated high or critical.'],
   follow:[4.42,'Several teams found flaws at','over ten times their usual rate.'],
   scene:'April’s glass butterfly flies through a dark hall. The lights in the cabinets count discoveries. Many fixes were still to come.'},
  {at:may.funding,day:'May 28, 2026',
   lines:['Anthropic raised',['$65 billion.',1.45],'Its valuation more','than doubled in','three months.'],
   scene:'The business page shows Anthropic’s valuation rising from 380 billion dollars in February to 965 billion in May.'},
  {at:may.book,day:'Research preview  ·  May 28, 2026',
   lines:['Claude Code could run',['hundreds of',1.19],['agents at once',1.19],'in a single session.'],
   scene:'A flock of paper planes flies into Skunky’s newsroom.'},
  {at:may.book+5.28,day:'Early access  ·  Merged May 14',
   lines:['Jarred Sumner and','his agents ported','Bun from Zig to Rust',['in 11 days.',1.36]],
   scene:'The planes unfold into pages of code. Skunky watches the book close. Jarred Sumner supervised the work. His team merged the rewrite on May 14, before the public preview.'}
]
export const descriptions:[number,string][]=news.map(({at,day,lines,follow,scene})=>[
  may.start+at,[day.replace('  ·  ','. ')+'.',sentence(lines),follow?.slice(1).join(' '),scene].filter(Boolean).join(' ')
])
