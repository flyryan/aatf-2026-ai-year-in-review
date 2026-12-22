import {type Line,sentence} from '../february/copy.ts'

type Shot={at:number,date:string,headline:Line[],detail:string[],scene:string}
const gameDate='ARC-AGI-3  ·  March 25, 2026'
export const shots:Shot[]=[
  {at:131,date:'March 7, 2026',
    headline:['AI researcher','Andrej Karpathy’s','agent could run',['about 100',1.51],'experiments overnight.'],
    detail:['Five minutes of training','per run on one GPU.'],
    scene:'Skunky falls asleep while autoresearch tests changes to the training code. By sunrise the counter shows 100 trials.'},
  {at:140,date:'CrossSense  ·  March 18, 2026',
    headline:[['Smart glasses',1.12],'could talk someone','with dementia through','making a cup of tea.'],
    detail:[],
    scene:'A red cup comes into focus through the right lens. An example prompt asks, “Have you added the tea bag?” The tea bag dips into the cup.'},
  {at:149,date:'Dispatch  ·  March 23, 2026',
    headline:['You could ask Claude',['on your phone',1.13],'to open a file',['on your Mac.',1.13]],
    detail:[],
    scene:'Skunky sends a request to open his windmill photo. The cursor on the Mac in the next room opens a folder, then the picture.'},
  {at:158,date:gameDate,
    headline:['AI agents had to learn',['55 games',1.36],'without instructions.'],
    detail:[],
    scene:'In AATF’s game, a tap sends a red marble onto the first of nine wheels. The rails ahead don’t line up.'},
  {at:163.08,date:gameDate,
    headline:['Claude Opus 4.6 had','the top AI score,',['0.51%.',1.85]],
    detail:['The second-best human','runs set the 100% mark.'],
    scene:'The launch score compares moves per level. Both bells are dark. The marble has made one move and the windmill is still.'}
]
export const descriptions:[number,string][]=shots.map(({at,date,headline,detail,scene})=>
  [at,[date.replace('  ·  ','. ')+'.',sentence(headline),sentence(detail),scene].filter(Boolean).join(' ')])
