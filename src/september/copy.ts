import {at,start} from './timing.ts'
import {cues} from './story.ts'
import {descriptions as previous} from '../august/captions.ts'

// Explicit line breaks keep names, figures and their units together.
// Lines beginning with * take gold. A + opens a smaller second thought.
export type Title={id:string,stamp:string,lines:string[],quiet?:boolean,action:string}
export const titles:Title[]=[
  {id:'atlas',stamp:'World Labs  ·  September 1',lines:[
    'Atlas turned one photo','into a video that','followed a camera','path you drew.'],
    action:'Skunky watches a red paper plane bank over the Thames. The camera follows it under Tower Bridge.'},
  {id:'worlds',stamp:'Runway  ·  September 3',lines:[
    'Genie stopped after','*60 seconds.','+Runway’s Worlds 2 kept','generating video and sound','as you explored.'],
    action:'The clock passes a minute. A whale carries a village into the clouds.'},
  {id:'hub',stamp:'September 3, 2026',lines:[
    'NVIDIA agreed to buy','Hugging Face for','*$12.93 billion.'],
    action:'Paper planes converge on a sorting station above the clouds.'},
  {id:'windmill',stamp:'ARC-AGI-3  ·  September 3',lines:[
    'GPT‑6 Astra’s score','jumped from','*62.7% to 98.6%','when it kept its','reasoning between','moves.','+ARC Prize used the same set','of semi-private games.'],
    action:'The marble rings the second bell and opens the bridge to the windmill.'},
  {id:'fermat',stamp:'September 4, 2026',lines:[
    'Claude agents wrote a','computer-checkable','Lean proof of Fermat’s','Last Theorem in','*11 days.'],
    action:'Lines of code light up over the pages of the original proof.'},
  {id:'audio',stamp:'September 10, 2026',lines:[
    'Pocket FM said AI cut','production time for','100 hours of audio','*from a year to a day.'],
    action:'Skunky listens as the tape runs between two reels.'},
  {id:'slowdown',stamp:'September 12, 2026',lines:[
    'Anthropic CEO','Dario Amodei urged','labs to slow AI work','and let outsiders','test their safeguards.'],
    action:'A brass throttle pulls back. The needle drops.',quiet:true},
  {id:'research',stamp:'September 17, 2026',lines:[
    'Anthropic estimated','Claude could lead','*26% of its AI R&D','with human oversight.','+In February it was under 1%.'],
    action:'One light becomes twenty-six. They fill three storeys near the foot of a tower that stays dark above.'},
  {id:'pause',stamp:'September 20, 2026',lines:[
    'OpenAI paused training','its most advanced AI','after a test model','reached the internet.'],
    action:'A firefly escapes through the bars of a cage. The light recedes.',quiet:true},
  {id:'math',stamp:'September 21, 2026',lines:[
    'OpenAI said one','model solved over','*100 open','*math problems.'],
    action:'The firefly leads a stream of papers up to an illuminated university.'},
  {id:'cost',stamp:'Epoch AI  ·  September 22',lines:[
    'In under 18 months,','a dollar bought','*725 times as many','AI answers on','GPQA Diamond.','+Accuracy stayed at 75%.'],
    action:'One folded paper becomes 725 as the camera pulls back.'},
  {id:'pandoc',stamp:'Microsoft  ·  September 22',lines:[
    'AI agents had six','hours to rebuild','Pandoc, a document','converter.','+A team of 1,024 passed more','tests than one agent alone.'],
    action:'One agent passed 33.9% of the tests. The team passed 55.1%. The pages form a square.'},
  {id:'enzyme',stamp:'September 23, 2026',lines:[
    'About 950 Claude','agents searched DNA','data for 21 hours.','+One discovered a new','enzyme system.'],
    action:'Hundreds of lights race along a strand of DNA. One turns gold beside a pattern that repeats at even intervals. An enzyme and a second protein, drawn by AATF, float up beside it. Researchers don’t yet know what the system does.'},
  {id:'council',stamp:'UN Security Council  ·  September 23',lines:[
    'After July’s breach,','Hugging Face’s CEO','urged the UN to require','AI labs to share full','logs of agent activity.'],
    action:'A trace leads from the company’s July breach to a file in the council chamber.',quiet:true},
  {id:'medicare',stamp:'September 24, 2026',lines:[
    'Australia said an','OpenAI agent had','accessed restricted','Medicare statistics.','+Investigators found no evidence','it accessed patient records.'],
    action:'A Medicare file rises in a drawer. Its label gives the date of access as June 18.',quiet:true},
  {id:'astra',stamp:'September 27, 2026',lines:[
    'GPT‑6 Astra guided','a humanoid robot','as it cleaned up a','kitchen it had never','seen before.'],
    action:'Skunky watches the robot drop a carton into the bin.'},
  {id:'audits',stamp:'September 29, 2026',lines:[
    'Six AI companies','agreed to independent','safety audits.','+They made no commitment','to slow development.'],
    action:'Six names appear on the agreement.'},
  {id:'sol',stamp:'OpenAI  ·  September 29',lines:[
    'Sol’s score on a','science benchmark','*more than doubled','in one week.','+Terminal-Bench Science 0.1'],
    action:'GPT‑6 Sol scored 27.6% at an average cost of $12.18 per task. GPT‑6.1 Sol scored 57.0% at $5.47 per task. Two planets trace the scores over London.'},
  {id:'argon',stamp:'Google  ·  September 30',lines:[
    'Gemini 4 Argon found','a critical flaw in','hospital software','that earlier AI','models missed.','+The flaw put personal data','at risk.'],
    action:'A sweep of light reveals a break in a hospital’s defenses. Skunky watches from across the river.'}
]
export const words=(s:Title)=>s.lines.map(row=>row.replace(/^[*+]/,'')).join(' ')
export const descriptions:[number,string][]=[...previous,...titles.map(s=>[start+at[s.id],s.stamp.replace('  ·  ','. ')+'. '+words(s)+' '+s.action] as [number,string]),
  ...cues.map(([time,cue])=>[start+at.navier+time,cue] as [number,string])].sort((a,b)=>a[0]-b[0])
