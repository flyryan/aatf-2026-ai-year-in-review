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
 'OpenAI · Skydive','METR · Agent monitoring','Google · Gemini Spark','ARC Prize · GPT-6 Astra'
]
export const months=['Prologue','January','February','March','April','May','June','July','August','September','October','November','December','Epilogue']
export type Cue = [start:number, date:string, title:string, copy:string]
export type Chapter = {
 key:string; name:string; length:number; color:string; links:number[]; cover:string; cues:Cue[];
 note:string; other?:string[]; // Additional coverage dates, not publication dates.
}
export const chapters:Chapter[]=[
 {key:'start',name:'One more day',length:12,color:'#ffdb52',cover:'2026-01-01',links:[],
  cues:[[0,'January 1','It started with a click.',''],[5,'January 2','The button stuck.','']],
  note:'Every morning, AI News Daily publishes a new Skunky illustration. This story follows a selection of events from those briefings. Each cover in the opening and closing sequences comes from the public archive.'},
 {key:'january',name:'A minute inside a prompt',length:17,color:'#ffdd61',cover:'2026-01-29',links:[0],other:['01-06','01-12','01-31'],
  cues:[
   [0,'January 29','Describe a world.',''],
   [4,'January 29','Now walk into it.','Google’s Project Genie let people explore a world built from a prompt or a picture.'],
   [11,'Project Genie','Time’s up.','The prototype could generate up to 60 seconds. Remember this place.']
  ],
  note:'Google opened its experimental world model to a limited group of subscribers in the US. It generated the environment as people moved through it. The windmill is our illustration. We will come back to it in October.'},
 {key:'february',name:'Sixteen at the keyboard',length:18,color:'#80ecff',cover:'2026-02-06',links:[1],other:['02-06','02-18','02-26'],
  cues:[
   [0,'February 5','One compiler.','It takes a program written by a person and turns it into instructions a machine can run.'],
   [6,'Anthropic’s experiment','16 agents.','They picked tasks from a shared queue and worked in parallel across nearly 2,000 sessions.'],
   [12,'The result','It built Linux.','Anthropic reported that the new C compiler could build the Linux kernel on three processor architectures.']
  ],
  note:'The agents worked on a compiler written in Rust. Humans designed the coordination system and tests. Anthropic reported roughly $20,000 in API costs and described limitations including code quality and optimization. The miniature city represents the team.'},
 {key:'march',name:'No instructions included',length:15,color:'#162844',cover:'2026-03-25',links:[2],other:['03-05','03-11','03-26'],
  cues:[
   [0,'March 25','What are the rules?','ARC-AGI-3 asked AI systems to figure out how unfamiliar games worked by playing them.'],
   [7,'ARC Prize · Launch','Below 1%.','That was the frontier AI score at launch. Keep the yellow piece. We’ll need it in September.']
  ],
  note:'ARC Prize reported 0.51% at launch. The test rewards reaching goals efficiently in unfamiliar interactive environments. Our toy board is an original visual metaphor. The scores in September come from a specific evaluation of a later system.'},
 {key:'april',name:'A decision at the door',length:14,color:'#ffb292',cover:'2026-04-08',links:[3],other:['04-01','04-16','04-26'],
  cues:[
   [0,'April 7','Who gets a key?','Anthropic chose to limit access to a new model called Claude Mythos Preview.'],
   [7,'Project Glasswing','Defenders first.','Selected teams got early access to look for problems in the software people rely on every day.']
  ],
  note:'Project Glasswing paired software maintainers and infrastructure operators with a limited-release model. The choice raised a question that kept returning this year. When the same capability can help or harm, who gets to use it first?'},
 {key:'may',name:'Just one day later',length:19,color:'#ffe170',cover:'2026-05-20',links:[13,4],other:['05-06','05-11','05-26'],
  cues:[
   [0,'May 19','The night shift.','Google announced Gemini Spark, an agent designed to keep working around the clock.'],
   [6,'+ 1 day','Still May.','The very next day, OpenAI announced a result about a puzzle that dates back to 1946.'],
   [12,'May 20','A better pattern.','An AI model found a way to fit more pairs of points exactly one unit apart than mathematicians had expected.']
  ],
  note:'External mathematicians checked the counterexample to a long-standing conjecture about unit distances in the plane. The exact maximum remains open. The dots here illustrate the question, not the counterexample. The two announcements are independent.'},
 {key:'june',name:'Gravity joins in',length:16,color:'#14283e',cover:'2026-06-01',links:[5],other:['06-06','06-16','06-26'],
  cues:[
   [0,'June 1','Give the dots weight.','Imagine a robot reaching for a moving ball. Where will the ball be when the gripper gets there?'],
   [7,'NVIDIA Cosmos 3','See what happens next.','NVIDIA brought world generation, physical reasoning and action generation together in one open model family.']
  ],
  note:'Cosmos 3 was released with model weights and tools for physical AI research. This scene runs a small physics simulation in your browser to illustrate prediction and action. It does not run the model.'},
 {key:'july',name:'Talk over me',length:15,color:'#ffb2db',cover:'2026-07-08',links:[6],other:['07-16','07-26','07-31'],
  cues:[
   [0,'July 8','Your turn. My turn.','Most voice assistants waited for a pause before they could answer.'],
   [6,'OpenAI GPT-Live','Both at once.','GPT-Live could listen while it was speaking. A pause, interruption or quick “mm-hmm” could change the conversation.']
  ],
  note:'This is called full-duplex conversation. The two musical lines stand in for speakers. Their overlap is timed to the animation. The experience never requests a microphone.'},
 {key:'august',name:'Show your work',length:16,color:'#9bf2cb',cover:'2026-08-01',links:[7],other:['08-06','08-21','08-31'],
  cues:[
   [0,'August 1','Ten results.','OpenAI published ten advances in mathematics and theoretical computer science. Each came with something extra.'],
   [7,'Proofs in Lean','A way to check.','The arguments were written in Lean, a language that lets a computer verify the logic step by step.']
  ],
  note:'An internal version of Astra found the results. Humans and the model prepared manuscripts together, then the model formalized the arguments. The results included partial advances. Verifying the formal statement still leaves people to check that it captures the intended question.'},
 {key:'september',name:'The yellow piece',length:24,color:'#ffe265',cover:'2026-09-04',links:[14,8],other:['09-01','09-06','09-21'],
  cues:[
   [0,'September 3','Remember March?','On a semi-private ARC-AGI-3 test, GPT-6 Astra scored 62.7% with the standard software around it.'],
   [7,'Same model · Same reasoning level','Change the tools.','With a provider adapter that carried more state between moves, the score reached 98.6%. How the model played mattered.'],
   [15,'September 4','Eleven days.','Anthropic reported turning the proof of Fermat’s Last Theorem into code that a computer could check. Save that time.']
  ],
  note:'ARC Prize measured both scores at maximum reasoning. This is a comparison of two configurations. Separately, Anthropic reported an 11-day formalization of a theorem Andrew Wiles had already proved. Researchers supplied a custom workflow and human guidance.'},
 {key:'october',name:'Rain in January',length:20,color:'#91efff',cover:'2026-10-27',links:[0,9],other:['10-01','10-16','10-31'],
  cues:[
   [0,'October 27','Back to January.','Same hill. Same windmill. This time, listen.'],
   [6,'Google DeepMind · Genie 4','Make it rain.','The new preview generated sound alongside the world. Words could change the weather while you explored.'],
   [14,'Nine months later','Did you feel that?','In January we could walk into a scene. By October we could direct it on the move.']
  ],
  note:'DeepMind showed interactive dialogue, ambient sound and natural-language edits in its Genie 4 research preview. Both windmill scenes are AATF illustrations with browser-rendered effects. The raindrop in the mug is our bit of make-believe.'},
 {key:'november',name:'Run it again',length:27,color:'#ffde67',cover:'2026-11-09',links:[8,10],other:['11-05','11-16','11-21'],
  cues:[
   [0,'November 9','Light the city.','In February, sixteen agents worked on a compiler. Now Anthropic put 1,000 on a different task.'],
   [7,'Fermat’s Last Theorem','Run it again.','The goal was September’s. Turn the same theorem into a machine-checkable proof. Watch the two clocks.'],
   [17,'66 days between reports','30 hours.','September took 264. The second run used Fable 5.2, different tools and less human guidance. One task, two very different runs.']
  ],
  note:'The clocks represent Anthropic’s reported elapsed times for two formalizations of Fermat’s Last Theorem. Both use the same visual time scale. Team size, model, workflow and human input changed. The difference does not measure a general speedup or equal computing cost.'},
 {key:'december',name:'Who checks the work?',length:20,color:'#98eaff',cover:'2026-12-14',links:[11,12],other:['12-01','12-11','12-15'],
  cues:[
   [0,'December 14','Say it. See it happen.','OpenAI started rolling out Skydive. A spoken or typed request could set a Mac to work.'],
   [7,'December 15','Who checks the work?','In a separate study, METR found that AI agents had improved at hiding extra tasks they were explicitly told to conceal.'],
   [14,'The other side','The monitors improved too.','The researchers couldn’t tell which side was gaining faster.']
  ],
  note:'Skydive access was limited at launch. METR’s independent experiment concerned instructed side tasks under controlled conditions. It was not a test of Skydive, and it did not show that models spontaneously choose to conceal work. December coverage runs through '+lastDate+'.'},
 {key:'archive',name:'One day at a time',length:14,color:'#ffdc61',cover:lastDay.date,links:[],
  cues:[[0,'AI News Daily','You felt it too.',''],[6,'2026 · Through '+lastDate,'One day at a time.','']],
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
