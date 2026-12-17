import {type Line,sentence} from '../february/copy.ts'

export const limits={
  january:{date:'January 27, 2026',version:'.5',count:100},
  april:{date:'April 20, 2026',version:'.6',count:300},
  name:'Kimi K2',action:' could run',amount:'up to ',unit:'agents at once',comparison:'triple January’s limit.'
} as const

type Shot={at:number,date:string,headline:Line[],detail:string[],scene:string}
export const shots:Shot[]=[
  {at:169,date:'Erdős #1196  ·  April 13, 2026',
    headline:['GPT-5.4 Pro proved',['a 60-year-old',1.31],'conjecture about','divisibility.'],
    detail:['Liam Price asked about sets','of numbers in which none','divides another.'],
    scene:'Skunky writes 6, 10 and 15. The lines between them show their shared factors of 2, 3 and 5.'},
  {at:179,date:limits.april.date,
    headline:[limits.name+limits.april.version+limits.action,[limits.amount+limits.april.count,1.62],limits.unit+',',limits.comparison],
    detail:[],
    scene:'Each paper plane represents one agent. Two more groups of 100 join January’s flight above the city.'},
  {at:187,date:'Firefox 150  ·  April 21, 2026',
    headline:['Mozilla fixed',['271 security flaws',1.13],'it found in Firefox','while testing','Claude Mythos Preview.'],
    detail:[],
    scene:'Skunky watches a printing press mark one fix per line. The paper folds into a stack.'},
  {at:197,date:'April 2025  ·  Sony Ace',
    headline:['Sony’s table tennis robot',['lost both matches',1.1],'against the pros.'],
    detail:[],
    scene:'AATF illustrates the match with a rally. Ace returns the first shot and misses the next one. Skunky catches the ball. Ace won three of five matches against elite players in April 2025.'},
  {at:202.24,date:'April 22, 2026',
    headline:['By the time Nature','published the results,','Ace had beaten',['four pros.',1.44]],
    detail:[],
    scene:'The scorecard turns. Ace beat one pro in December 2025 and three more in March 2026. The paper appeared a year after the original matches.'}
]
export const descriptions:[number,string][]=shots.flatMap(({at,date,headline,detail,scene}):[number,string][]=>{
  const line=[date.replace('  ·  ','. ')+'.',sentence(headline),sentence(detail),scene].filter(Boolean).join(' ')
  if(at===179)return [
    [at,[limits.january.date+'.',limits.name+limits.january.version+limits.action,limits.amount+limits.january.count,limits.unit+'.','A hundred paper planes fly over the city.'].join(' ')],
    [at+2.4,line]
  ]
  return [[at,line]]
})
