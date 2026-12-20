import {april as cut} from './timing.ts'
import {type Line,sentence} from '../february/copy.ts'

export const limits={
  january:{date:'January 27, 2026',version:'.5',count:100},
  april:{date:'April 20, 2026',version:'.6',count:300},
  name:'Kimi K2',action:' could run',amount:'up to ',unit:'agents at once',comparison:'triple January’s limit.'
} as const

export const aceDates=['April 2025  ·  One year earlier','April 22, 2026  ·  One year later'] as const

type Shot={at:number,date:string,headline:Line[],detail:string[],scene:string}
export const shots:Shot[]=[
  {at:cut.glass,date:'April 7, 2026',
    headline:['Anthropic unveiled',['Claude Mythos',1.23],['Preview.',1.23]],
    detail:['It found a 27-year-old','OpenBSD vulnerability.'],
    scene:'A butterfly lifts off the key, turns and spreads its glass wings.'},
  {at:cut.test,date:'April 7, 2026',
    headline:['In Anthropic’s Firefox','lab test, Opus 4.6 built','a working exploit',['twice.',1.31]],
    detail:[],
    scene:'Two points of light appear on its wings. Each light represents a successful attempt in a lab test.'},
  {at:cut.test+5,date:'April 7, 2026',
    headline:['Mythos succeeded',['181 times.',1.65]],
    detail:['Each light marks a','successful attempt.'],
    scene:'The two lights fade. The wings light up 181 times as Mythos repeats the Firefox test.'},
  {at:cut.access,date:'April 7, 2026',
    headline:['Anthropic restricted','access to Mythos.'],
    detail:['Apple and Microsoft joined','Project Glasswing to patch','flaws before attackers could','exploit them.'],
    scene:'The butterfly turns, folds its wings and lands on the brass key.'},
  {at:cut.proof,date:'Erdős #1196  ·  April 13, 2026',
    headline:['GPT-5.4 Pro proved',['a 60-year-old',1.31],'conjecture about','divisibility.'],
    detail:['Liam Price asked about sets','of numbers in which none','divides another.'],
    scene:'Skunky writes 6, 10 and 15. The lines between them show their shared factors of 2, 3 and 5.'},
  {at:cut.flight,date:limits.april.date,
    headline:[limits.name+limits.april.version+limits.action,[limits.amount+limits.april.count,1.62],limits.unit+',',limits.comparison],
    detail:[],
    scene:'Each paper plane represents one agent. Two more groups of 100 join January’s flight above the city.'},
  {at:cut.press,date:'Firefox 150  ·  April 21, 2026',
    headline:['Mozilla fixed',['271 security flaws',1.13],'it found in Firefox','while testing','Claude Mythos Preview.'],
    detail:[],
    scene:'A press prints one line for each fix. Skunky braces his right paw on the desk, leans over the stack and stamps the last sheet with his left.'},
  {at:cut.rally,date:aceDates[0],
    headline:['Sony’s robot Ace',['lost both matches',1.1],'against table tennis pros.'],
    detail:[],
    scene:'AATF illustrates the match with a rally. Ace returns two forehands. Skunky catches the second return and turns his paw to show us the ball. Ace won three of five matches against elite players in April 2025.'},
  {at:cut.results,date:aceDates[1],
    headline:['By the time Nature','published the results,','Ace had beaten',['four pros.',1.44]],
    detail:[],
    scene:'The scorecard turns. Ace beat one pro in December 2025 and three more in March 2026. The paper appeared a year after the original matches.'}
]
const reports=shots.flatMap(({at,date,headline,detail,scene}):[number,string][]=>{
  const line=[date.replace('  ·  ','. ')+'.',sentence(headline),sentence(detail),scene].filter(Boolean).join(' ')
  if(at===cut.flight)return [
    [at,[limits.january.date+'.',limits.name+limits.january.version+limits.action,limits.amount+limits.january.count,limits.unit+'.','A hundred paper planes fly over the city.'].join(' ')],
    [at+2.4,line]
  ]
  return [[at,line]]
})
export const descriptions:[number,string][]=[
  [cut.start,'The camera moves along the table from the windmill to a glass butterfly perched on a brass key.'],
  ...reports
]
