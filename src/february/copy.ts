// Each line break is an intentional pause or a grouping of words that
// must fit together. Audio descriptions use the same facts as the screen.
export type Line=string|[string,number]
type Shot={
  at:number
  date:string
  headline:Line[]
  detail:string[]
  description:string
}
const compilerDate='Anthropic  ·  February 5, 2026'
// Verified ARC-AGI-2 scores for the two Pro releases on the same setting.
// Keep the measured values fixed. Only the length of each underline animates.
export const puzzleScores=[
  {at:122.5,model:'Gemini 3 Pro',value:31.1,month:'November 2025'},
  {at:126.5,model:'Gemini 3.1 Pro',value:77.1,month:'February 2026'}
] as const
export const shots:Shot[]=[
  {
    at:92,date:compilerDate,
    headline:[['16 Claude agents',1.24],'wrote a C compiler','in two weeks.'],
    detail:['API calls cost nearly $20,000.'],
    description:'Skunky watches 16 strips of paper feed over the top of a printing press.'
  },{
    at:98.68,date:compilerDate,
    headline:['The compiler built',['Linux 6.9',1.18],'for x86, ARM and RISC-V.'],
    detail:['GCC compiled the 16-bit','x86 startup code.'],
    description:'Three strips emerge from the front rollers, one for each processor family.'
  },{
    at:105,date:'February 9, 2026',
    headline:['Stripe’s agents','wrote every line of',['over 1,000',1.94],'pull requests a week.'],
    detail:['People reviewed them all.'],
    description:'Skunky stamps a pull request. The camera pulls back to show a thousand merged tickets.'
  },{
    at:113,date:'February 18, 2026',
    headline:['Google’s Lyria 3','turned a photo into',['30 seconds',1.34],['of music.',1.34]],
    detail:['Original score by AATF'],
    description:'January’s windmill unfolds inside a music box. Skunky taps along to the windmill melody.'
  },{
    at:121,date:'ARC-AGI-2  ·  February 19, 2026',
    headline:['Gemini’s score on','a visual puzzle test',['more than doubled',1.08],'in three months.'],
    detail:[],
    description:'The windmill folds into the music box. Tiles turn over in the lid.'
  }
]
export const sentence=(lines:Line[])=>lines.map(part=>typeof part==='string'?part:part[0]).join(' ')
export const descriptions=shots.flatMap((shot):[number,string][]=>{
  const date=shot.date.replace('  ·  ','. ')
  const main=sentence(shot.headline)
  const detail=sentence(shot.detail)
  const text=[date+'.',main,detail.replace(/([^.!?])$/,'$1.'),shot.description].filter(Boolean).join(' ')
  return [[shot.at,text]]
})
for(const [i,score] of puzzleScores.entries()){
  const measured=puzzleScores.slice(0,i+1).map(r=>r.model+' scored '+r.value+'% in '+r.month+'.')
  const action=i?'Four copies of the same shape form a windmill.':'Skunky watches a sail appear in the tiles.'
  descriptions.push([score.at,['ARC-AGI-2.',...measured,action].join(' ')])
}
