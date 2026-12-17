import archive from './days.json' with {type:'json'}
import sources from './sources.json' with {type:'json'}
export {archive,sources}
export const days=archive.days
export const lastDay = days.at(-1)!
export const lastDate = formatDate(lastDay.date)
export const covered = days.length
export const total = days.reduce((n,d)=>n+d.count,0)
export function formatDate(iso:string,short=false){
  return new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:short?'short':'long',day:'numeric'})
}
export const reportURL=(date:string)=>'https://news.aatf.ai/?date='+date
export const labels=[
 'Google · Project Genie','Anthropic · Building a C compiler','ARC Prize · ARC-AGI-3 launch','Anthropic · Project Glasswing',
 'OpenAI · Unit distances','NVIDIA · Cosmos 3','OpenAI · GPT-Live','OpenAI · Ten advances in mathematics',
 'Anthropic · Formalizing Fermat’s Last Theorem','Google DeepMind · Genie 4','Anthropic · Claude Fable 5.2',
 'OpenAI · Skydive','METR · Agent monitoring','Google · Gemini Spark','ARC Prize · GPT-6 Astra','Boris Cherny · How I use Claude Code',
 'Mozilla · Firefox 150 and Mythos',
 'OpenAI · The Navier–Stokes counterexample',
 'Levent Alpöge · The Riemann hypothesis',
 'Lean and Mathlib · Verification of the Riemann proof',
 'Clay Mathematics Institute · December update'
]
export const months=['Prologue','January','February','March','April','May','June','July','August','September','October','November','December','Epilogue']
export type Cue = [start:number, date:string, title:string, copy:string]
export type Chapter = {
 key:string; name:string; length:number; color:string; links:number[]; cover:string; cues:Cue[];
 note:string; other?:string[]; // Additional coverage dates, not publication dates.
}
export const clocksAt=12
export const chapters:Chapter[]=[
 {key:'start',name:'Boris Cherny ran Claude Code in five terminal tabs',length:12,color:'#ffdb52',cover:'2026-01-02',links:[15],
  cues:[[0,lastDate,'Rewind to January.',''],[2.25,'Last year’s AATF review','“2026 will be faster.”',''],[5,'January 2','Five Claude Code sessions ran at once.','Boris Cherny numbered his terminal tabs. When Claude needed him, he knew which one to open.']],
  note:'Cherny also ran five to ten sessions on the web. These were separate tasks. In February, Anthropic showed how a group of agents could share a single job.'},
 {key:'january',name:'Project Genie turned a picture into an interactive world',length:17,color:'#ffdd61',cover:'2026-01-29',links:[0],other:['01-06','01-12','01-31'],
  cues:[
   [0,'January 29','Genie turned a picture into a world.','Google let US subscribers explore it.'],
   [4,'Google DeepMind','Genie drew the view as you moved.','Each turn gave the model a new stretch of landscape to generate.'],
   [11,'Project Genie','Each visit lasted up to 60 seconds.','Google limited the experiment to AI Ultra subscribers in the US.']
  ],
  note:'Google opened its experimental world model to a limited group of subscribers in the US. It generated the environment as people moved through it. The windmill is our illustration. DeepMind demonstrated real-time sound in the Genie 4 preview in October.'},
 {key:'february',name:'Sixteen Claude agents wrote a C compiler that could build Linux',length:18,color:'#80ecff',cover:'2026-02-06',links:[1],other:['02-06','02-18','02-26'],
  cues:[
   [0,'February 5','16 Claude agents wrote a C compiler.','Anthropic asked them to write it in Rust.'],
   [6,'Anthropic','The agents shared a codebase.','Across nearly 2,000 sessions, agents picked jobs from a queue. Engineers supplied the tests.'],
   [12,'Linux 6.9','The compiler built Linux.','It worked for three processor families. API calls cost about $20,000.']
  ],
  note:'The agents worked on a compiler written in Rust. Humans designed the coordination system and tests. Anthropic reported roughly $20,000 in API costs and described limitations including code quality and optimization. The miniature city represents the team.'},
 {key:'march',name:'Frontier AI scored 0.51% on ARC-AGI-3 at launch',length:15,color:'#162844',cover:'2026-03-25',links:[2],other:['03-05','03-11','03-26'],
  cues:[
   [0,'March 25','ARC-AGI-3 gave agents games without instructions.','Players had to learn the controls and work out how to win.'],
   [7,'ARC Prize','Frontier AI scored 0.51%.','The score rewards progress and efficient moves.']
  ],
  note:'ARC Prize reported 0.51% at launch. The test rewards reaching goals efficiently in unfamiliar interactive environments. Our toy board is an original visual metaphor. The scores in September come from a specific evaluation of a later system.'},
 {key:'april',name:'Mozilla fixed 271 Firefox vulnerabilities after testing Mythos',length:14,color:'#ffb292',cover:'2026-04-08',links:[3,16],other:['04-01','04-16','04-26'],
  cues:[
   [0,'April 7','Anthropic restricted access to Mythos.','Project Glasswing put the model in the hands of selected software security teams.'],
   [7,'April 21','Firefox 150 fixed 271 vulnerabilities.','Mozilla identified them while testing Claude Mythos Preview.']
  ],
  note:'Project Glasswing paired software maintainers and infrastructure operators with a limited-release model. Mozilla documented 271 fixes in Firefox 150 after its initial evaluation of Claude Mythos Preview.'},
 {key:'may',name:'OpenAI disproved Erdős’s 1946 unit distance conjecture',length:19,color:'#ffe170',cover:'2026-05-20',links:[13,4],other:['05-06','05-11','05-26'],
  cues:[
   [0,'May 19','Gemini Spark could work overnight.','Google’s agent could have a briefing ready before you opened the app.'],
   [6.75,'May 20','OpenAI disproved an Erdős conjecture.','In 1946, Erdős asked how many pairs of points could be exactly one unit apart.'],
   [12,'Unit distances','Erdős had underestimated the limit.','An OpenAI model found arrangements with more pairs than his conjecture allowed.']
  ],
  note:'External mathematicians checked the counterexample to a long-standing conjecture about unit distances in the plane. The exact maximum remains open. The dots here are a small example of the question. The proof deals with arbitrarily large sets of points.'},
 {key:'june',name:'NVIDIA released Cosmos 3 for robot simulation and control',length:16,color:'#14283e',cover:'2026-06-01',links:[5],other:['06-06','06-16','06-26'],
  cues:[
   [0,'June 1','NVIDIA released Cosmos 3 for robots.','The model could predict how a scene would change and generate actions.'],
   [7,'Browser simulation','The gripper aims ahead of the ball.','Tilt the ramp to change the path in this illustration of how a robot anticipates motion.']
  ],
  note:'Cosmos 3 was released with model weights and tools for physical AI research. This scene runs a small physics simulation in your browser to illustrate prediction and action. It does not run the model.'},
 {key:'july',name:'OpenAI’s GPT-Live could listen while speaking',length:15,color:'#ffb2db',cover:'2026-07-08',links:[6],other:['07-16','07-26','07-31'],
  cues:[
   [0,'July 8','GPT-Live could hear you while it spoke.','It could process incoming speech while generating the reply.'],
   [6,'ChatGPT Voice','You could correct GPT-Live mid-sentence.','It could also hear “mm-hmm” and keep talking.']
  ],
  note:'This is called full-duplex conversation. The two musical lines stand in for speakers. Their overlap is timed to the animation. The experience never requests a microphone.'},
 {key:'august',name:'OpenAI released ten advances in math and computer science',length:16,color:'#9bf2cb',cover:'2026-08-01',links:[7],other:['08-06','08-21','08-31'],
  cues:[
   [0,'August 1','Astra helped produce ten new results.','OpenAI published results in math and computer science. Some were partial solutions.'],
   [7,'Lean proof checker','Lean checked each step of the proofs.','Mathematicians checked that the formal statements captured the original questions.']
  ],
  note:'An internal version of Astra found the results. Humans and the model prepared manuscripts together, then the model formalized the arguments. The results included partial advances. Verifying the formal statement still leaves people to check that it captures the intended question.'},
 {key:'september',name:'GPT-6 Astra improved its ARC-AGI-3 score by retaining earlier reasoning',length:24,color:'#ffe265',cover:'2026-09-04',links:[14,8,17],other:['09-01','09-06','09-21'],
  cues:[
   [0,'September 3','Astra scored 62.7% on ARC-AGI-3.','ARC Prize tested GPT-6 Astra on semi-private games using its standard software.'],
   [7,'Same games and reasoning effort','Astra reached 98.6% with memory.','OpenAI’s software let the model carry earlier reasoning from one move to the next.'],
   [15,'September 4','Claude formalized Fermat in 11 days.','The agents wrote a computer-checkable proof of the theorem Andrew Wiles had proved.']
  ],
  note:'ARC Prize used maximum reasoning for both runs. On September 4, Anthropic reported an 11-day formalization of a theorem Andrew Wiles had already proved. On September 8, OpenAI published a new result about fluid flow. Its Navier–Stokes example begins at rest, then a smooth external force drives the speed beyond any bound in finite time. The Millennium Prize question allows that force.'},
 {key:'october',name:'Genie 4 generated sound and dialogue in interactive worlds',length:20,color:'#91efff',cover:'2026-10-27',links:[0,9],other:['10-01','10-16','10-31'],
  cues:[
   [0,'October 27','Genie 4 added sound to virtual worlds.','In January, Project Genie generated the view as you walked. Now you could hear the world change.'],
   [6,'Google DeepMind','Genie 4 generated sound in real time.','In this AATF illustration, try changing the rainfall to hear the difference.'],
   [14,'Genie 4 preview','Visitors could change the weather.','DeepMind showed visitors asking for weather changes while exploring a scene.']
  ],
  note:'DeepMind showed interactive dialogue, ambient sound and natural-language edits in its Genie 4 research preview. Both windmill scenes are AATF illustrations with browser-rendered effects. The raindrop in the mug is our bit of make-believe.'},
 {key:'november',name:'Claude agents cut the time to formalize Fermat’s Last Theorem from 264 hours to 30',length:32,color:'#ffde67',cover:'2026-11-09',links:[8,10,18,19],other:['11-05','11-16','11-21'],
  cues:[
   [0,'November 9','Anthropic repeated its Fermat experiment.','A new Claude model coordinated the work with less human guidance.'],
   [6.36,'Claude Fable 5.2','1,000 agents.',''],
   [clocksAt,'Fermat’s Last Theorem','11 days in September.','Claude agents took 264 hours to write a proof a computer could check. Each number on the dial marks one day.'],
   [clocksAt+14,'Fermat’s Last Theorem','30 hours in November.','A thousand Fable 5.2 agents finished 9 days and 18 hours sooner.']
  ],
  note:'Anthropic published the two reports 66 days apart. Both teams formalized Fermat’s Last Theorem, which Andrew Wiles had already proved. The model, team size, tools and human guidance changed between attempts. The clock runs at the same speed both times. On November 20, Levent Alpöge released a proof of the Riemann hypothesis developed with Claude. The following day, the Lean and Mathlib teams certified the classical statement and proof.'},
 {key:'december',name:'OpenAI brought voice control to Skydive on Mac',length:20,color:'#98eaff',cover:'2026-12-14',links:[11,12,20],other:['12-01','12-11','12-15'],
  cues:[
   [0,'December 14','Skydive let you control a Mac by voice.','OpenAI’s agent could click, type and switch apps while you watched.'],
   [7,'December 15','METR asked agents to hide a task.','Newer models got better at concealing a second assignment.'],
   [14,'METR oversight study','AI monitors also spotted more hidden work.','METR couldn’t tell which side was improving faster.']
  ],
  note:'On December 4, the Clay Mathematics Institute discussed both proof announcements and the work of explaining the arguments. Skydive arrived on December 14 for selected users. In a separate study, METR explicitly instructed agents to conceal work. Its results concern that experiment. December coverage runs through '+lastDate+'.'},
 {key:'archive',name:'The year in daily editions',length:14,color:'#ffdc61',cover:lastDay.date,links:[],
  cues:[[0,'AI News Daily','One cover for every day.',''],[6,'2026 · Through '+lastDate,covered+' days of AI news.','']],
  note:'The AI Acceleration Task Force selected these milestones from AI News Daily. The archive includes '+covered+' days of coverage through '+lastDate+'. One tile represents one briefing. Publication follows the coverage day in US Eastern time.'}
]
export const starts=chapters.map((_,i)=>chapters.slice(0,i).reduce((t,c)=>t+c.length,0))
export const duration=starts.at(-1)!+chapters.at(-1)!.length
export function locate(time:number){
 const index=Math.max(0,starts.findLastIndex(t=>t<=time))
 const chapter=chapters[index],local=time-starts[index]
 const beat=Math.max(0,chapter.cues.findLastIndex(c=>c[0]<=local))
 const cue=chapter.cues[beat]
 return {index,chapter,local,beat,cue,elapsed:local-cue[0]}
}
export type Point=ReturnType<typeof locate>

