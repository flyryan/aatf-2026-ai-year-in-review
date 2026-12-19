import {at,start} from './timing.ts'
import {cues} from './story.ts'
import {descriptions as previous} from '../august/captions.ts'

// Explicit line breaks keep names, figures and their units together.
// Lines beginning with * take gold. A + opens a smaller second thought.
export type Title={id:string,stamp:string,lines:string[],quiet?:boolean,action:string}
export const titles:Title[]=[
  {id:'atlas',stamp:'World Labs  ·  September 1',lines:[
    'Atlas turned one photo','into a video that','followed a camera','path you drew.'],
    action:'A path curves under Tower Bridge. The camera follows it over the Thames.'},
  {id:'worlds',stamp:'Runway  ·  September 3',lines:[
    'Genie stopped after','*60 seconds.','+Runway’s Worlds 2 kept','generating video and sound','as you explored.'],
    action:'The clock passes a minute. A whale carries a village into the clouds.'},
  {id:'hub',stamp:'September 3, 2026',lines:[
    'NVIDIA agreed to buy','Hugging Face for','*$12.93 billion.'],
    action:'Paper planes converge on a sorting station above the clouds.'},
  {id:'windmill',stamp:'ARC-AGI-3  ·  September 3',lines:[
    'GPT‑6 Astra’s score','jumped from','*62.7% to 98.6%','when it kept its','reasoning between','moves.','+ARC Prize tested it on the','same semi-private games.'],
    action:'The marble rings the second bell and opens the bridge to the windmill.'},
  {id:'fermat',stamp:'September 4, 2026',lines:[
    'Claude agents wrote a','computer-checkable','proof of Fermat’s','Last Theorem in','*11 days.'],
    action:'Lines of code light up over the pages of the original proof.'},
  {id:'audio',stamp:'September 10, 2026',lines:[
    'Pocket FM said AI cut','production time for','100 hours of audio','*from a year to a day.'],
    action:'Skunky listens as the tape runs between two reels.'},
  {id:'slowdown',stamp:'September 12, 2026',lines:[
    'Anthropic CEO','Dario Amodei urged','AI labs to slow down','and let outsiders','test their safeguards.'],
    action:'A brass throttle pulls back. The needle drops.',quiet:true},
  {id:'research',stamp:'September 17, 2026',lines:[
    'Anthropic estimated','Claude could lead','*26% of its AI','*research and','*development work.','+In February, it was under 1%.','People still supervised.'],
    action:'One light becomes twenty-six in a tower of a hundred windows.'},
  {id:'pause',stamp:'September 20, 2026',lines:[
    'OpenAI paused training','on its most advanced','models after a research','model reached the','public internet.'],
    action:'A firefly escapes through the bars of a cage. The train slows.',quiet:true},
  {id:'math',stamp:'September 21, 2026',lines:[
    'OpenAI said one of','its internal models','had solved more than','*100 open','*math problems.'],
    action:'The firefly leads a stream of papers up to an illuminated university.'},
  {id:'cost',stamp:'Epoch AI  ·  September 22',lines:[
    'A dollar bought','*725 times as many','AI answers on the','same science test.','+Accuracy held at 75%.','It took under 18 months.'],
    action:'One folded paper becomes 725 as the camera pulls back.'},
  {id:'pandoc',stamp:'Microsoft  ·  September 22',lines:[
    'AI agents had six hours','to rebuild Pandoc, a','document converter.','+A single agent passed','*33.9% of the tests.','+A team of 1,024 passed','*55.1%.'],
    action:'A thousand and twenty-four pages arrange themselves in a square.'},
  {id:'enzyme',stamp:'September 23, 2026',lines:[
    'Claude helped','researchers discover','a previously unknown','system of enzymes.','+What those enzymes do in','nature is still an open question.'],
    action:'A golden light travels through a branching glass sculpture.'},
  {id:'council',stamp:'UN Security Council  ·  September 23',lines:[
    'Hugging Face’s CEO','asked the UN to require','AI labs to share a full','record of what their','agents did during','an incident.'],
    action:'A trace leads from the company’s July breach to a file in the council chamber.',quiet:true},
  {id:'medicare',stamp:'Australia  ·  September 24',lines:[
    'Australia disclosed','that an OpenAI agent','had accessed restricted','Medicare statistics.','+Investigators found no evidence','it accessed patient records.'],
    action:'A folder marked June 18 opens to a table of statistics.',quiet:true},
  {id:'astra',stamp:'September 27, 2026',lines:[
    'GPT‑6 Astra guided a','humanoid robot as it','tidied a kitchen it had','never seen before.','+It collected the coffee bags','and threw out old cartons.'],
    action:'Skunky watches the robot drop a carton into the bin.'},
  {id:'audits',stamp:'September 29, 2026',lines:[
    'Six tech companies','agreed to let outside','auditors check their','AI safeguards.','+The voluntary agreement left','the pace of development up','to each company.'],
    action:'Six names appear on the agreement.'},
  {id:'sol',stamp:'OpenAI  ·  September 29',lines:[
    'A week after GPT‑6 Sol','launched, GPT‑6.1 Sol','more than doubled','its science score.','+Terminal-Bench Science 0.1','*27.6% to 57.0%','+Cost per task fell from','$12.18 to $5.47.'],
    action:'Two orbital arcs trace the scores over London.'},
  {id:'argon',stamp:'Google  ·  September 30',lines:[
    'Gemini 4 Argon found','a critical flaw in','hospital software','that earlier AI','models missed.','+The flaw put personal','information at risk.'],
    action:'A sweep of light reveals a break in a hospital’s defenses. Skunky watches from across the river.'}
]
export const words=(s:Title)=>s.lines.map(row=>row.replace(/^[*+]/,'')).join(' ')
export const descriptions:[number,string][]=[...previous,...titles.map(s=>[start+at[s.id],s.stamp.replace('  ·  ','. ')+'. '+words(s)+' '+s.action] as [number,string]),
  ...cues.map(([time,cue])=>[start+at.navier+time,cue] as [number,string])].sort((a,b)=>a[0]-b[0])
