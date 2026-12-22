import {duration,hits} from './cues.ts'
import {loopLength} from './roller.ts'

// Closed captions follow what the ear hears. The canvas description in
// cues.ts is separate and follows what the eye sees. Neither is printed
// into the live picture or the screening copies.
export type Sound=[from:number,until:number,description:string]
const notes:Sound[]=[
  [hits.desk[0],2.3,'[Three taps on wood]'],
  [hits.glass[0],5.1,'[Five rising notes on glass]'],
  [hits.reply[0],8.1,'[Water drops echo the tune]'],
  [8.3,10.1,'[Strings swell]'],
  [hits.bells[0],13.1,'[Bells repeat the five notes]'],
  [13.2,15.6,'[Wheels clatter under the bells]'],
  [15.8,17.6,'[Train whistle]'],
  [17.7,21.3,'[The rails ring like a xylophone]'],
  [hits.train[16],23.95,'[Twice as fast]'],
  [hits.harp[0],26.8,'[A deep, resonant harp]'],
  [27.2,30.4,'[A rush of notes climbs higher]'],
  [30.6,31.9,'[Wind whistles]'],
  [hits.plunge[0],34.8,'[Splash, then a muffled hum]'],
  [hits.breach[0],38.5,'[Water roars over a low call]'],
  [38.9,41.9,'[Brass and strings soar]'],
  [hits.crown[0],44.7,'[Five bright chimes]'],
  [hits.song[0],49.7,'[A whale sings the tune at half speed]'],
  [hits.return[0],53.5,'[The water drops answer]'],
  [hits.nose[0],55.2,'[One last plop]']
]

export function sounds(loop=false):Sound[]{
  return [...notes,[hits.film[0],loop?loopLength-.1:duration-.1,
    loop?'[Projector rattles, then clicks shut]':'[Projector rattles]']]
}

const entries=sounds()
export function soundAt(t:number){
  return entries.find(([start,stop])=>start<=t&&t<stop)?.[2]??''
}
