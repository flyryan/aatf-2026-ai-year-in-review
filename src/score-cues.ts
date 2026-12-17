import {clocksAt} from './content/story.ts'
import {chapters,starts} from './content/story.ts'
import {type Effect,type Instrument,type Sound,root} from './score-sounds.ts'

export type Event = {
  at:number; sound:Sound; pitch:number; length:number; gain:number; pan:number
  attack:number; release:number
}
export const film:Event[] = []
let start=0
function scene(key:string) { start=starts[chapters.findIndex(c=>c.key===key)] }
function fx(at:number,sound:Effect,gain:number,pan=0,pitch=0,length=3,attack=.001,release=.012) {
  film.push({at:at+start,sound,pitch,length,gain,pan,attack,release})
}
const semitones:Record<string,number> = {C:0,D:2,E:4,F:5,G:7,A:9,B:11}
function note(at:number,sound:Instrument,n:string,length:number,gain:number,pan=0,attack?:number,release?:number) {
  const midi = 12*(1+Number(n.at(-1)))+semitones[n[0]]+Number(n.includes('#'))-Number(n.includes('b'))
  const breath = sound==='reed'||sound==='flute'
  film.push({
    at:at+start,sound,pitch:midi-root[sound],length,gain,pan,
    attack:attack??(breath?.058:.004),release:release??(breath?.13:.22)
  })
}

// Each space is one subdivision. A dot rests, a dash holds the previous note.
function line(t:number,s:Instrument,step:number,phrase:string,gain:number,pan=0,pedal=0) {
  const bar=phrase.split(' ')
  for(let i=0;i<bar.length;i++){
    if(bar[i]==='.'||bar[i]==='-')continue
    let end=i+1
    while(bar[end]==='-')end++
    const velocity=(i%4===0?1:i%2===0?.9:.78)+.035*Math.sin(t*7+i*5)
    note(t+i*step,s,bar[i],(end-i)*step+pedal,gain*velocity,pan+.033*Math.sin(i*7))
  }
}

// The lowest note is a single centred bass. The desks enter one at a time.
function strings(t:number,d:number,notes:string,level:number,swell=.35) {
  const [bass,...parts]=notes.split(' ')
  const rise=Math.min(d*.64,swell)
  note(t,'bass',bass,d,level*.76,0,rise*.67,Math.min(.45,d*.35))
  parts.forEach((p,i)=>note(t+i*.019,'bow',p,d-i*.019,level*(i===parts.length-1?.92:.74),
    [-.53,.39,-.19,.63,.09][i],rise,Math.min(.76,d*.38)))
}
function heartbeat(t:number,n:number,step:number,level:number){
  for(let i=0;i<n;i++){
    fx(t+i*step,'drum',level*(i%4===0?1:.58),0,i%2?-2:0)
    if(i%4===2)fx(t+i*step-.035,'press',level*.56,-.32)
  }
}

// Red key. The return stroke gets stuck, and the paper feed finds a pulse.
scene('start')
fx(0,'key',1.32)
// The covers rewind back to January, decelerating into the paper stop.
for(let i=0;i<19;i++){
  const u=i/19
  fx(.17+2.04*(.53*u+.47*u*u),'paper',.33+.17*u,.47-.81*u,8-u*11)
}
fx(1.91,'paper',.93,.25,-4); fx(2.25,'key',.98,.16,-1)
line(.56,'felt',.46,'A3 D4 - E4',.98,-.16,1.55)
note(2.4,'glass','A5',1.62,.27,.36)
fx(5,'key',1.04); fx(5.21,'paper',1,-.16)
for(const [i,t] of [5.89,6.48,6.87,7.2,7.5,7.8,8.1,8.4,8.7].entries()){
  fx(t,'press',.72,Math.sin(i*2)*.28,i*.57)
  fx(t+.077,'paper',.51,Math.cos(i*2)*.38,i*.55)
}
strings(6.4,3.05,'B1 F#3 A3 D4',.6,2.01)
strings(9,3,'A1 E3 B3 D4 E4',.71,2.12)
heartbeat(7.2,8,.6,.61)
line(7.2,'pluck',.3,'B2 F#3 B3 D4 A3 E4 F#4 A4 E3 B3 E4 F#4 A4 B4 C#5 E5',.69,-.21,.17)
for(let i=0;i<19;i++)fx(9+i*.15,'clock',.3+.012*i,.56*Math.sin(i),i*.24)
fx(9.91,'brush',.83,.27,-1); fx(10.8,'brush',.49,-.33,3)

// The windmill phrase is interrupted on an E in January. It finally reaches
// home in October, in the same register, this time surrounded by real space.
function windmill(t:number) {
  line(t,'felt',.4,'A4 D5 - E5 - F#5 E5 - B4 - A4 -',.76,-.16,.86)
  strings(t,3.52,'G2 D3 B3 D4 A4',.56,1.06)
  strings(t+3.2,3.38,'D2 A3 D4 E4 F#4',.55,1.47)
  line(t+3.2,'flute',.4,'F#4 - A4 B4 - A4 - -',.41,.42)
}
scene('january')
line(.1,'felt',.43,'D3 A3 E4 - A4',.84,.03,1.26)
fx(2.78,'latch',.93,.22,-2)
fx(3.07,'hinge',.57,-.35,-3)
fx(3.41,'brush',.61,-.21,-5)
windmill(4.62)
fx(4.3,'air',.29,.38,-1,7.69,1.98,.1)
// The hand follows smoothstep between 8 and 12. Invert it at each tick.
for(let i=0;i<60;i++){
  const u=.5-Math.sin(Math.asin(1-2*i/60)/3)
  fx(8+4*u,'clock',i%5?.19:.56,i%2?.18:-.18,i%5?-4:-1)
}
note(10.74,'felt','E5',1.28,.7,.12)
fx(12,'latch',1,-.08,3)
note(12,'glass','A5',1.6,.33,.48)
line(14.46,'felt',.42,'A3 - F#3 - C#4 -',.48,-.29,.54)

// The same lights will grow into a city in November.
const windows='B3 F#4 A4 D5 F#4 B4 A4 E5 G3 D4 F#4 B4 A3 E4 B4 C#5'
scene('february')
fx(.7,'clack',.91,-.16,-4); fx(2.45,'key',1.03,-.13)
strings(.33,5.42,'B1 F#3 A3 C#4',.47,1.47)
line(1.49,'pluck',.48,'B3 . F#4 . B3 D4 . F#4',.56,-.25,.1)
for(let i=0;i<16;i++)fx(5.5+i*.24,'clock',.68,(i%4-1.5)*.36,i%4)
line(5.5,'pluck',.24,windows,.78,.19,.12)
strings(5.49,2.35,'B1 F#3 D4 A4',.65)
strings(7.41,2.41,'G2 D3 B3 F#4',.55)
heartbeat(5.5,8,.48,.57)
strings(9.34,3.19,'A1 E3 B3 C#4 A4',.69,.85)
fx(9.41,'brush',.54,.33,-4)
line(9.34,'felt',.24,'A3 B3 C#4 E4 A4 B4 C#5 E5 F#5 - E5 -',.58,-.31,.68)
strings(12.05,3.28,'D2 A3 C#4 F#4 E5',.66,1.15)
fx(12.09,'drum',1.01)
line(12.15,'flute',.48,'F#4 A4 - E5 - D5 -',.37,.34)
line(15.22,'felt',.43,'A4 - F#4 E4 - D4',.66,-.22,.47)

// A four-colour phrase, hanging on a question. Same notes, new answer in September.
function puzzle(){
  line(.59,'pluck',.29,'E4 B4 G4 D5 . . B4 - G4 . E4 . F#4 A4 D5 . . . B4 . F#4',.91,-.17,.09)
  line(.59,'felt',.58,'E3 . B3 . C3 . G3 . D3 . A3',.77,.17,.51)
  for(const [i,t] of [.6,.89,1.18,1.47,3.5,5.8].entries())fx(t,'clack',.72,-.41+i*.15,i%3-2)
}
scene('march')
puzzle()
fx(7,'clack',.81,.24,5)
note(7.04,'glass','F#5',2.2,.51,.27)
strings(7.13,4.4,'B1 F#3 C#4 E4',.45,1.08)
line(9.44,'felt',.6,'D4 - C#4 - B3 -',.71,-.36,.96)
fx(12.88,'brush',.51,-.21,-6)

// Weight and resistance. The major third flattens as the vault engages.
scene('april')
fx(.17,'lock',.59,.11,2)
strings(0,4.73,'D2 A2 E3 F3',.6,1.5)
strings(4.31,3.17,'Bb1 F3 A3 D4',.63,1.04)
line(1.12,'felt',.72,'A3 - D4 E4 - F4 - E4 -',.6,.11,1)
for(let i=0;i<22;i++){
  const t=1.07+i*.32-.003*i*i
  fx(t,'latch',.41+.1*Math.sin(i),.41*Math.cos(i*.44),-5+i%4)
  fx(t+.095,'clock',.43,.12,i%3-7)
}
fx(5.75,'lock',.86,-.03,-3); fx(6.09,'latch',.63,.25,-4)
for(const t of [6.84,10.65]){
  for(let i=0;i<6;i++)fx(t+.133*i,'clock',.41,.18,-4+i)
  fx(t+.94,'latch',.75,.12,-4)
}
strings(7.1,4.32,'G1 D3 F3 A3 Bb3',.51,1.33)
line(8.6,'reed',.58,'D4 - A3 - Bb3 C4 - A3',.34,-.33)
strings(11,3.18,'A1 E3 B3 C#4',.48,1.62)

// Night shift. A torn page turns into the high notes of the constellation.
scene('may')
strings(.05,5.82,'B1 F#3 A3 D4',.43,1.94)
line(.22,'felt',.55,'B3 F#4 A4 . E5 - D5 . A4 F#4',.69,-.25,.75)
for(let i=0;i<10;i++)fx(.23+i*.55,'clock',.34,.25,i%2?-2:0)
fx(5.97,'tear',1.12,.17); fx(6.47,'clack',.52,-.22,-2)
strings(6.42,3.35,'G2 D3 B3 F#4',.5,1.14)
strings(9.38,3.06,'A2 E3 B3 E4',.44,.96)
strings(12.04,4.43,'D2 A3 D4 F#4',.53,1.2)
line(6.53,'glass',.37,'B5 . F#5 A5 . . D6 . C#6 . B5 . E6 . A5',.36,.37,.92)
line(7.27,'felt',.74,'G3 B3 D4 E4 A3 E4 F#4 A4 - E4 D4',.76,-.19,.87)
line(12.38,'flute',.46,'F#4 A4 D5 - C#5 - A4 - B4 - -',.39,.12)
line(16.47,'glass',.32,'F#6 E6 D6 B5 A5 D5',.37,.38,.46)

// The same interval tumbles down an octave as the dots acquire weight.
scene('june')
for(const [i,t] of [0,5.75,11.5].entries()){
  fx(t,'latch',.47,-.54,3); fx(t+.79,'bounce',1,.03,-i)
  fx(t+.93,'servo',.66,.39,1); fx(t+1.5,'latch',.96,.37,1)
  line(t+1.51,'pluck',.25,['D4 . A3 . F#3 D3','G4 D4 B3 G3 . D3','A4 . E4 C#4 . A3'][i],.8,-.36,.14)
}
for(let i=0;i<6;i++)fx(.69+.142*i,'clack',.44-i*.038,-.28+i*.1,i+1)
line(.02,'felt',.4,'A4 E4 D4 . A3 -',.66,.16,.53)
strings(3,3.57,'D2 A3 E4 F#4',.57,.71)
strings(6.76,4.83,'G2 D3 B3 D4',.53,.88)
line(7.77,'reed',.48,'B3 - D4 E4 G4 - F#4 -',.37,.18)
line(9.17,'pluck',.25,'G3 B3 E4 F#4 G4 D4 B3 . G3',.62,-.17,.19)
strings(11.57,3.88,'A1 E3 B3 C#4',.46,1.32)

// Full duplex. A warm reed speaks from the left; the flute answers from the
// right. At six seconds, replay their exact phrases as a two-part invention.
scene('july')
const left = 'A3 D4 - E4 F#4 -', right = 'F#4 - A4 G4 A4 -'
const left2 = 'B3 - A3 F#3 A3 -', right2 = 'D5 B4 - A4 F#4 -'
function a(t:number,text:string){line(t,'reed',.25,text,.54,-.54)}
function b(t:number,text:string){line(t,'flute',.25,text,.52,.54)}
a(0,left); b(1.5,right); a(3,left2); b(4.5,right2)
a(6,left); b(6,right); a(7.5,left2); b(7.5,right2)
strings(6,3.34,'D2 A3 D4',.36,1.34)
strings(9,1.93,'G2 D3 B3',.42,.56)
strings(10.5,1.97,'A2 E3 C#4',.45,.68)
strings(12,2.77,'D2 A3 D4 F#4',.44,.94)
a(9,'G3 B3 D4 - E4 D4 C#4 - E4 A3 - C#4 D4 - - A3 D4 - - -')
b(9,'B4 - A4 G4 B4 - E5 C#5 - B4 A4 - F#4 A4 - E5 D5 - - -')

// Each proof first feeds through the machine, then gains a little seal.
scene('august')
strings(.28,3.2,'B1 F#3 D4',.51,.98)
strings(3.16,3.47,'G2 D3 B3 F#4',.47,.89)
line(.45,'felt',.54,'B3 F#4 D4 A4 E4 G3 D4 F#4 A4 B4',.87,.08,.55)
for(let i=0;i<10;i++){
  const pan=(i%5-2)*.25
  fx(.45+i*.54,'paper',.73,pan,1+i%3)
  fx(7.4+i*.68,'press',.88,pan,-2+i%4)
  fx(7.45+i*.68,'clock',.41,pan,4)
}
line(7.4,'glass',.68,'E5 A5 B5 C#6 F#5 A5 B5 D6 E6 F#6',.39,-.19,.46)
line(7.4,'pluck',.34,'A3 E4 A4 E4 B4 A4 E4 C#4 D4 A3 F#4 A4 G3 B3 D4 G4 A3 E4 F#4 A4',.66,.23,.17)
strings(7.32,2.95,'A2 E3 B3 C#4',.53,.84)
strings(10.1,2.93,'D2 A3 D4 F#4',.55,1.17)
strings(12.76,2.94,'G2 B3 D4 A4',.46,.77)
fx(14.15,'paper',.81,-.1,-3)

// Four ticks per simulated day. November stops after only five ticks.
function press(t:number,pan:number,hours=264) {
  const length=hours/30
  for(let i=0;i<Math.floor(hours/24);i++){
    fx(t+.8*i,'servo',.135,pan,-2)
    fx(t+.8*i,'press',.97,pan,-3)
    fx(t+.8*i+.19,'clock',.59,pan,1)
    fx(t+.8*i+.4,'press',.56,pan,-1)
    fx(t+.8*i+.59,'clock',.45,pan,-2)
    fx(t+.8*i+.46,'paper',.36,pan,5)
  }
  if(hours%24)fx(t+.8*Math.floor(hours/24),'press',.97,pan,-3)
  fx(t+length,'latch',1.2,pan,-2)
}
scene('september')
puzzle()
fx(6.42,'brush',.59,.15,3); fx(7.8,'clack',1.15,.3,2)
note(7.81,'glass','F#5',2.1,.49,.35)
strings(7.12,3.24,'B1 F#3 D4 A4',.58,.72)
strings(10,2.75,'G2 D3 B3 F#4',.63,.82)
strings(12.31,2.81,'A1 E3 B3 C#4',.62,.78)
line(8.13,'felt',.29,'F#4 A4 D5 - E5 D5 A4 B4 D5 G5 - F#5 E5 D5 B4 A4 E4 A4 B4 C#5 - E5 -',.61,-.2,.54)
fx(14.45,'tear',.94)
press(15,.34)
heartbeat(15,11,.8,.55)
line(15,'pluck',.2,'D3 A3 E4 A3 F#4 E4 A3 D4 B2 F#3 D4 A3 B3 D4 F#4 A4 G2 D3 G3 B3 F#4 A4 D4 B3 E3 B3 D4 B3 G4 F#4 E4 B3 A2 E3 A3 C#4 E4 A4 B4 E4 A3 E4 A4 B4',.65,-.4,.18)
strings(15,1.83,'D2 A3 E4 F#4',.49)
strings(16.6,1.98,'B1 F#3 A3 D4',.48)
strings(18.2,1.97,'G2 D3 B3 F#4',.54)
strings(19.8,2.03,'E2 B3 D4 G4',.53)
strings(21.4,2.25,'A1 E3 C#4 E4',.51)
line(18.51,'flute',.4,'A4 B4 D5 - B4 A4 G4 - E4 A4 - -',.35,.21)

// Leave room for the rain fader. The drip has a separate ceramic overtone.
scene('october')
windmill(.18)
fx(0,'air',.57,-.58,0,16.28,.48,2.65)
fx(.02,'air',.43,.58,3,16.28,.6,2.51)
for(const [i,t] of [.53,2.35,4.1,5.64].entries())fx(t,'bird',.31-i*.043,i%2?-.62:.47,i%2?-3:1)
for(let i=0;i<7;i++)fx(.86+i*1.66,'brush',.37-.021*i,-.47,-2)
note(6.3,'felt','E5',1.57,.68,.12)
note(7.55,'felt','D5',2.45,.63,-.18)
strings(7.59,5.91,'D2 A3 D4 F#4',.33,2.05)
fx(0,'rain',.8,-.7,0,17.65,.21,1.46)
fx(.012,'rain',.76,.71,2,17.66,.25,1.46)
fx(16.3,'cup',.97,.09)
fx(17.55,'drop',1.08,-.07,-2)

// The clock scene replays on the main transport, including the rewind.
scene('november')
line(.34,'pluck',.09,windows,.57,-.14,.09)
line(1.82,'glass',.135,windows,.26,.33,.18)
strings(.37,3.44,'B1 F#3 A3 D4',.62,1.63)
strings(3.36,3.41,'G2 D3 B3 D4 A4',.72,2.4)
line(3.44,'felt',.18,'G3 D4 G4 B4 F#4 A4 B4 D5 G4 B4 D5 F#5 G5 A5 B5 D6',.44,-.3,.46)
fx(4.65,'brush',.89,.26,-1); fx(5.86,'drum',.97,-.04)
note(6.06,'glass','A5',.81,.46,.23)
// Five seconds inside the constellation of agents.
fx(5.54,'air',.86,0,-3,6.29,.62,1.27)
strings(6.28,2.82,'B1 F#3 A3 C#4 F#4',.65,1.36)
strings(8.96,2.83,'A1 E3 B3 C#4 E4 A4',.82,1.81)
line(6.31,'glass',.163,windows,.61,-.29,.33)
line(8.91,'pluck',.163,windows,.75,.27,.18)
line(6.34,'flute',.655,'A4 C#5 E5 F#5 A5 - E5 -',.56,-.32)
heartbeat(6.28,8,.653,.72)
fx(9.68,'brush',.88,.24,-1)
fx(11.61,'brush',.87,-.09,-4)
start+=clocksAt
press(0,.26)
note(8.81,'glass','D5',1.24,.54,.26)
// Invert the dial's smoothstep at each tick. The teeth chatter fastest at
// the midpoint and slow into the same mechanical stop used for both runs.
fx(10,'clack',.92,.21,-3)
fx(10,'brush',.85,.2,-3,1.8,.27,.39)
for(let i=1;i<44;i++){
  const u=.5-Math.sin(Math.asin(1-2*i/44)/3)
  fx(10+1.8*u,'clock',i%4?.36:.82,.26-.16*u,5-10*u)
  if(i%4===0)fx(10+1.8*u,'paper',.47,.2,7-10*u)
}
fx(11.8,'clack',1.05,.13,3)
press(13,.26,30)
note(14.01,'glass','A5',1.62,.62,.26)
strings(14.1,3.27,'G2 D3 B3 A4',.52,1.56)
line(14.2,'felt',.51,'F#4 A4 B4 - A4 - E4 -',.68,-.23,.85)
strings(17,2.99,'A1 E3 B3 D4',.44,.86)

// Inspection. Turn the very first phrase upside down. The last inspection
// clicks become the pickup to the final, now much larger, paper machine.
scene('december')
line(.34,'felt',.69,'E4 - D4 A3 . F#3 - A3',.67,-.16,1.12)
strings(.4,6.64,'B1 F#3 A3 D4',.35,2.38)
fx(2.47,'clock',.57,.1)
for(let i=0;i<14;i++)fx(3.64+.139*i,'paper',.27,((i%7)-3)*.14,2+i%5)
fx(5.57,'clack',.58,.21,4); fx(13.12,'clock',.64,.14,4)
strings(7.16,3.88,'E2 B3 D4 F#4',.42,1.38)
line(7.3,'reed',.74,'B3 - D4 - F#4 E4 -',.29,.26)
strings(10.73,3.43,'G2 D3 B3 E4',.4,1.15)
line(10.71,'felt',.73,'G3 - D4 B3 - A3',.57,-.33,1.28)
strings(14,3.53,'B1 F#3 C#4 D4',.49,1.13)
strings(17.12,3.28,'A1 E3 B3 D4 A4',.54,1.46)
line(14.13,'felt',.48,'D4 E4 A4 . D4 E4 A4 B4 E4 A4 B4 D5',.56,-.16,.56)
for(let i=0;i<11;i++)fx(15+i*.45,'clock',.23+i*.027,i%2?-.35:.35,i%4-3)

scene('archive')
heartbeat(.04,16,.55,.84)
for(let i=0;i<20;i++)fx(.04+i*.275,'paper',.35+.015*i,Math.sin(i*2)*.52,i%5-2)
strings(0,2.61,'B1 F#3 A3 D4 F#4',.76,.62)
strings(2.21,2.51,'G2 D3 B3 F#4 A4',.78,.52)
strings(4.4,1.45,'A1 E3 C#4 E4 B4',.8,.35)
line(.04,'felt',.275,'B3 D4 F#4 A4 B4 D5 C#5 A4 G3 B3 D4 G4 A4 B4 D5 F#5 A3 E4 A4 C#5',.76,-.32,.57)
line(.04,'reed',.55,'D4 F#4 - E4 B3 D4 - A3 C#4 E4',.41,.29)
fx(4.24,'brush',.95,-.12,-2)
fx(5.5,'lock',.56,0,-2)
strings(5.49,2.58,'D2 A3 D4 F#4 E5',.93,.48)
strings(7.69,1.45,'G2 D3 B3 A4 D5',.83,.41)
strings(8.8,1.46,'A1 E3 B3 C#4 E5',.87,.38)
strings(9.91,2.69,'D2 A3 D4 F#4 A4',.83,.43)
line(5.51,'flute',.55,'A4 D5 - E5 F#5 E5 B4 C#5 D5 - - -',.65,.36)
line(5.52,'reed',.55,'F#4 A4 - F#4 G4 - E4 - D4 - - -',.44,-.34)
line(5.51,'glass',.55,'A5 D6 . E6 F#6 . B5 C#6 D6',.35,-.14,.86)
line(5.5,'pluck',.275,'D3 A3 D4 E4 F#4 D4 A4 E4 G3 D4 G4 B4 A3 E4 A4 C#5',.69,.02,.28)
fx(9.9,'drum',.98)
line(9.94,'felt',.38,'D3 A3 E4 F#4 A4 D5',.78,-.12,1.35)
fx(13.22,'key',1.1); fx(13.42,'paper',.69,.23)

film.sort((a,b)=>a.at-b.at)
