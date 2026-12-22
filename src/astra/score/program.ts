import {duration,hits,pitches,step} from '../cues.ts'

// Start just before a pickup so a listener jumping to a passage can
// hear the attack. The wheel and strings both lead the downbeat.
const movements=[
  [0,'Pencil and glass','Skunky taps five rising notes. The water plays them back.'],
  [9.6,'The bell towers','The bells play the same five notes an octave lower.'],
  [15.6,'Night express','Hear the steam puff four times every three beats as the train plays 24 notes.'],
  [23.9,'The harp bridge','The last sixteen strings ring out in a second and a half.'],
  [31.8,'Below the surface','The splash interrupts the tune. A low call rises through the water.'],
  [42,'The whale’s song','The whale sings the tune at half speed while the violins play it backwards.'],
  [51.1,'One last drop','The first rhythm comes back. One tap starts the projector.']
] as const

const short=['Glass','Bells','Train','Bridge','River','Whale','One last drop']
const music=[
  'The low strings drop out. A soft piano leaves space for the pencil.',
  'The cello and bassoon step down as the bells climb.',
  'Horns and violins play together. The cellos take the tune into the bridge.',
  'The melody moves from the oboe to the flute. A tremolo hangs over the river.',
  'The horns rise first. Listen for a trombone and cello moving together below them.',
  'Listen to the violins descend from high D as the whale climbs.',
  'After the drop, the bassoon and clarinet play two short notes together.'
]
const city=[
  'Three knocks on the desk. Five on the glass. Then five drops, at exactly the same pitches.',
  'Each bell swings from its own hinge. Twelve clappers strike as the light passes.',
  'Each rail joint lands on the beat. Steam puffs four times in every three beats.',
  'The last sixteen cables play ten notes a second.',
  'Listen through the splash for a humpback call slowed to half speed.',
  'Three recorded calls carry five notes, two octaves below the glass.',
  'The last drop hits Skunky’s nose. One more tap sets the sprockets turning.'
]
export const program=movements.map(([start,name,note],i)=>({
  start,name,short:short[i],all:note,music:music[i],city:city[i],stop:movements[i+1]?.[0]??duration
}))
export const movement=(time:number)=>Math.max(0,program.findLastIndex(m=>time>=m.start))
export const timecode=(time:number)=>'0:'+(Math.floor(time*10+.00001)/10).toFixed(1).padStart(4,'0')
export type Note=[start:number,pitch:number|null,span:number]
export const beat=4*step
export const bar=4*beat

export function melody(tune:[number,number,number][]):Note[]{
  return tune.filter(([q])=>q*beat<duration).map(([q,pitch,length])=>
    [q*beat,pitch,Math.min(length*beat,duration-q*beat)])
}

// The small crosses are unpitched events. The whale sings one octave
// below the bells and two octaves below the glass.
export const contacts:Note[]=[]
for(const name of Object.keys(hits) as (keyof typeof hits)[]){
  const line=name==='glass'?pitches.reply:pitches[name as keyof typeof pitches]
  for(const [i,t] of hits[name].entries()){
    const pitch=line?line[i]-(name==='song'?12:0):null
    contacts.push([t,pitch,Math.min(.42,(hits[name][i+1]??t+.4)-t)*.82])
  }
}
