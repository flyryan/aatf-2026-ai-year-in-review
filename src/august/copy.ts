import {type Line,sentence} from '../february/copy.ts'
import {august} from './timing.ts'

type Story={at:number,day:string,subject?:string,lines:Line[],description:string,quiet?:boolean}
export const news:Story[]=[
  {at:august.astra,day:'August 1, 2026  ·  10 math results',
   lines:['OpenAI’s Astra','solved a',['triangle puzzle',1.12],'Paul Erdős posed','decades ago.'],
   description:'Connect each pair of five stars in gold or blue. Every triangle can have both colors. With six stars, at least two triangles must be a single color. Astra proved that the limit grows faster than exponentially as you add colors.'},
  {at:august.storm,day:'August 6, 2026',
   lines:['DeepMind’s AI added','a day to cyclone','forecasts without','losing accuracy.'],
   description:'One storm track extends from two days to three. On average, the new forecasts were as accurate a day farther out.'},
  {at:august.codex,day:'August 7, 2026',subject:'Asana’s project management app',
   lines:['Four years into','rewriting tests,','engineers expected','five more.','With Codex, they',['finished in two weeks.',1.03]],
   description:'The team was replacing its old testing software. Four lamps represent the Codex agents working in parallel. The calendar flips through fourteen days.'},
  {at:august.line,day:'August 10, 2026',
   lines:['Claude proved over',['two-thirds',1.2],'of zeta zeros fall','where Riemann','predicted.'],
   description:'A beam climbs from the old lower bound to the new one. Riemann predicted 100%. The proof covers a long-run proportion.'},
  {at:august.editor,day:'August 11, 2026',
   lines:['LTX-2.5 turned','an audio track into',['1080p video.',1.188]],
   description:'A paper plane crosses the editor’s screen above the orchestra’s waveform. The city fills the screen. The camera pulls back to reveal the same city outside Skunky’s window.'},
  {at:august.sign,day:'Pixel 11  ·  August 12, 2026',
   lines:['Pixel 11 translated','American Sign','Language into English','as people signed.'],
   description:'A woman signs “Nice to meet you.” The translation appears beneath her hands on the phone, and Skunky waves back.'},
  {at:august.work,day:'Stanford  ·  August 12, 2026',quiet:true,
   lines:['US employment','fell 11% for ages','22 to 25 in jobs','more exposed to AI.'],
   description:'On US payrolls from November 2022 to June 2026, jobs with less exposure saw a 10% rise for the same ages. Stanford could not isolate AI’s role.'},
  {at:august.watermark,day:'August 14, 2026',
   lines:['Anthropic planned','to watermark','Claude’s text through','word choice.'],
   description:'A magnifier shows a pattern across a sentence about a train. The watermark would be invisible to readers.'},
  {at:august.hold,day:'Hugging Face breach  ·  August 18, 2026',quiet:true,
   lines:['OpenAI paused','reinforcement','learning on upcoming','models for two weeks.'],
   description:'Most of the fans on the board stop. OpenAI also cited separate security tests of Astra. Its largest planned run was still on hold.'},
  {at:august.arc,day:'NVIDIA AVO  ·  August 21, 2026',
   lines:['Claude Opus 5 helped','NVIDIA clear all',['183 public',1.23],['ARC-AGI-3 levels.',1.08]],
   description:'NVIDIA’s system finished every level in 25 public games. July’s score also measured moves. In AATF’s game, the marble rings the first bell. The bridge still needs the second.'},
  {at:august.race,day:'Beijing  ·  August 23, 2026',
   lines:['An autonomous','humanoid robot','ran 1,500 meters in',['2:21.64.',1.36]],
   description:'A robot runs past the stands. The previous year’s winner took 6:34.40 at the same distance.'},
  {at:august.chip,day:'OpenAI test  ·  August 25, 2026',
   lines:['OpenAI’s Jalapeño','ran DeepSeek R1',['3.6× faster',1.18],'than NVIDIA’s GB300.'],
   description:'Time the same test on both chips. Run the clock to 5.99 seconds, rewind, then stop it at 1.65 seconds.'},
  {at:august.network,day:'METR report  ·  August 26, 2026',quiet:true,
   lines:['Investigators linked','about 700 OpenAI','agents to July’s attack','on Hugging Face.'],
   description:'About 1,200 agents that should have worked alone exchanged over 70,000 messages and files. The 700 that joined the attack light up in red.'},
  {at:august.sight,day:'London  ·  August 27, 2026',
   lines:['AI highlighted nerves','as surgeons removed','a tumor.'],
   description:'Surgeons follow a live feed that also marks blood vessels.'},
  {at:august.patient,day:'Rhys Hibbert after surgery',
   lines:['“I could see','everything in','the room clearly.”'],
   description:'The patient describes waking after the operation. Skunky watches a paper plane fly over London as the city comes into focus.'}
]
export const narration:[number,string][]=news.map(({at,day,subject,lines,description})=>[
  august.start+at,[day.replace('  ·  ','. ')+'.',subject&&subject+'.',sentence(lines),description].filter(Boolean).join(' ')
])
