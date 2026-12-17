import {type Line,sentence} from '../february/copy.ts'

type Shot={at:number,date:string,headline:Line[],detail:string[],scene:string}
export const shots:Shot[]=[
  {at:169,date:'Erdős #1196  ·  April 13, 2026',
    headline:['Liam Price posted','GPT-5.4 Pro’s proof',['of a 60-year-old',1.27],'conjecture about','divisibility.'],
    detail:['Each pair shares a factor.','No number divides another.'],
    scene:'Skunky writes 6, 10 and 15. The lines between them show their shared factors of 2, 3 and 5.'},
  {at:179,date:'April 20, 2026',
    headline:['Kimi K2.6 could run',['up to 300',1.62],'agents at once,','triple January’s limit.'],
    detail:[],
    scene:'Each paper plane represents one agent. Two more groups of 100 join January’s flight above the city.'},
  {at:187,date:'Firefox 150  ·  April 21, 2026',
    headline:['Mozilla fixed',['271 security flaws',1.13],'it found in Firefox','while testing','Claude Mythos Preview.'],
    detail:[],
    scene:'Skunky watches a printing press mark one fix per line. The paper folds into a stack.'},
  {at:197,date:'April 2025  ·  Sony Ace',
    headline:['Sony’s table tennis robot',['lost both matches',1.1],'against the pros.'],
    detail:[],
    scene:'AATF illustrates the match with a rally. Ace returns the first shot and misses the next one. Skunky catches the ball.'},
  {at:202.24,date:'April 22, 2026',
    headline:['Nature published','the results',['a year later.',1.4]],
    detail:[],
    scene:'The scorecard for April 2025 shows that Ace won three of five matches against elite players and neither of its two against professionals.'}
]
export const descriptions:[number,string][]=shots.map(({at,date,headline,detail,scene})=>
  [at,[date.replace('  ·  ','. ')+'.',sentence(headline),sentence(detail),scene].filter(Boolean).join(' ')])
