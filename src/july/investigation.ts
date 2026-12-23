// A single terminal throughout the incident. The log and the analyst's
// question stay pinned to the glass when the team changes models.
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {amber,flare,mint} from './frame.ts'
import {terminal,traceNotes} from './signals.ts'

export const monitor:Point=[759,213]
export const question='Trace the attack'
const rejected='#ff917b',cream='#fff2cb'
const names=['Claude Opus','Claude Fable'] as const
// What GLM-5.2 did with the logs, in Hugging Face's two accounts. The last
// result answers the request at the top of the screen.
export const findings=['Payloads decoded','Credentials mapped','Timeline rebuilt'] as const
const face='M-146 -116Q-160 -112 -160 -79Q-170 8 -158 103Q-156 119 -140 119Q-5 136 140 119Q156 117 157 100Q171 7 158 -88Q156 -115 139 -117Q0 -137 -146 -116Z'

// Derive each state from the audio clock, including when seeking backwards.
export function responseAt(t:number){
  return {
    prompt:question.slice(0,terminal.keys.filter(at=>t>=at).length),
    declined:terminal.refusals.filter(at=>t>=at).length,
    local:ease(terminal.switch,terminal.switch+.35,t),
    lift:ease(terminal.switch+.79,traceNotes[0],t),
    steps:traceNotes.filter(at=>t>=at).length
  }
}
type Response=ReturnType<typeof responseAt>

function text(c:C,s:string,x:number,y:number,em:number,colour:string,align:'left'|'right'='left'){
  // Keep the phosphor bloom fixed relative to the size of the lettering.
  c.save();c.shadowBlur=Math.min(14,em*.29*c.getTransform().a);c.shadowColor=colour+'78'
  type(c,s,x,y,em,colour,'600 Jet',align)
  c.restore()
}

// An incoming line in the security log. The printed lines gather into
// the little folded document which stays attached to the same request.
function log(c:C,t:number){
  const gather=ease(terminal.alert+.43,terminal.keys[0],t),arrival=ease(terminal.alert-.1,terminal.alert+.26,t)
  c.save();c.globalAlpha*=ease(terminal.alert-.18,terminal.alert+.28,t)
  spot(c,0,-70,165,85,amber+'22',amber+'00')
  text(c,'Incident log',-102,-79,16.5,amber)
  c.save();c.globalAlpha*=gather
  paint(c,'M-131 -99H-121L-114 -92V-76H-131ZM-121 -99V-92H-114M-135 -95V-72H-119',null,1.44,amber)
  c.restore()
  if(gather<1){
    c.save();c.globalAlpha*=1-gather
    const flash=pulse(t,terminal.alert+.21,.32)
    spot(c,-65,66,111,24,'#f3553960','#af1f0f00')
    for(let i=0;i<10;i++){
      const y=mix(-50+i*13.1,-90+i*.94,gather)
      const hot=i===9
      const n=ease(terminal.alert-.06+.019*(9-i),terminal.alert+.14+.024*(9-i),t)
      if(!n)continue
      const x=mix(-132,-128,gather)
      c.save();c.globalAlpha*=(hot?.94:.51)*n
      c.fillStyle=hot?rejected:amber
      c.fillRect(x,y,mix(32,1,gather),2.5)
      for(let j=0;j<9;j++){
        const a=x+(45+j*24)*(1-gather)
        c.fillRect(a,y,mix(9+rand(i*9+j)*12,1,gather),2.5)
      }
      c.restore()
    }
    flare(c,mix(-133,130,arrival),68,19,rejected,flash)
    c.restore()
  }
  if(gather>0){
    c.globalAlpha*=gather
    paint(c,'M-128 -89h11M-128 -85h11M-128 -81h9',null,1.11,amber)
  }
  c.restore()
}

function answers(c:C,t:number,s:Response){
  const enter=terminal.keys.at(-1)!
  const pause=ease(37.49,37.79,t)
  if(!pause)return
  c.save()
  c.globalAlpha*=pause
  paint(c,'M-134 -28H134',null,.85,'#ffd48d69')
  c.clip(new Path2D('M-146 -25H146V113H-146Z'))
  const shift=76*s.lift
  for(const [i,name] of names.entries()){
    const at=terminal.refusals[i],start=i?terminal.refusals[0]+.79:enter+.075
    if(t<start)continue
    const y=5+i*38-shift
    const k=ease(at-.035,at+.106,t)
    c.save();c.globalAlpha*=ease(start,start+.19,t)*(1-ease(.54,.99,s.lift))
    if(k<1){
      const bar=ease(start,at,t)
      c.save();c.globalAlpha*=1-k
      for(let n=0;n<3;n++)oval(c,98+15*n,y-6,2.9,2.9,amber+((bar*4>n)?'fc':'61'))
      c.restore()
    }
    if(k){
      c.save();c.globalAlpha*=k
      const light=pulse(t,at+.12,.23)
      spot(c,87,y-6,75,21,'#ff4a2139','#ff4a2100')
      text(c,'Refused',133,y,18.7,rejected,'right')
      c.globalAlpha*=light
      spot(c,80,y-6,85,22,'#ff5a284f','#ff371400')
      c.restore()
    }
    text(c,name,-133,y,18.7,cream)
    c.restore()
  }
  if(s.local>0){
    c.save();c.globalAlpha*=s.local
    const y=81-shift
    spot(c,67,y-6,116,24,mint+'20',mint+'00')
    text(c,'GLM-5.2',-133,y,19,mint)
    text(c,'Local',133,y,18.7,mint,'right')
    oval(c,63,y-6.8,3.5,3.5,mint)
    flare(c,63,y-6.8,14,mint,pulse(t,terminal.switch+.26,.23))
    c.restore()
  }
  c.restore()
}

// Each note picks out a group of records. They resolve into three
// completed jobs, ticked off where the other models show a refusal.
function timeline(c:C,t:number){
  if(t<traceNotes[0]-.23)return
  const left=-121
  const rail=[traceNotes[1],traceNotes[4],traceNotes[7]]
  for(const [i,label] of findings.entries()){
    const at=rail[i],y=32+i*30
    const begin=i?rail[i-1]:traceNotes[0]-.23
    if(t<=begin)continue
    const u=ease(begin,at,t),v=ease(at-.13,at+.23,t)
    if(i)paint(c,'M'+left+' '+(y-22.4)+'v'+(14.8*u),null,1.58,mint+'bd')
    if(v<1){
      // A short run of data moves into focus only on the active row.
      c.save();c.globalAlpha*=ease(0,.17,u)*(1-v)
      const scan=200*u-100
      for(let j=0;j<26;j++){
        const x=-103+j*8.8
        c.fillStyle=tint(c,x,y-6,x,y+6,mint+'60',amber+'d1')
        const h=3+9*rand(j+i*19)
        c.fillRect(x,y-h*.5,2.3+rand(j)*4,h)
      }
      spot(c,scan,y,57,11,'#ffd47183','#fec87000')
      c.restore()
    }
    if(v){
      c.save();c.globalAlpha*=v
      oval(c,left,y,7.6,7.6,'#143236',0,1.57,mint)
      paint(c,'M'+(left-3.5)+' '+(y+.3)+'l2.5 2.7l4.7 -5.6',null,1.9,mint)
      text(c,label,-104,y+6.2,17.35,cream)
      c.restore()
    }
    flare(c,left,y,17,mint,pulse(t,at,.21))
  }
}

export function investigation(c:C,t:number,low:boolean){
  if(t<terminal.alert-.21)return
  const s=responseAt(t)
  const warm=ease(terminal.alert-.21,terminal.alert+.13,t)
  const stop=ease(49.52,49.99,t)
  c.save()
  c.translate(...monitor)
  c.save();c.clip(new Path2D(face))
  // A single glass surface with the original painted reflections.
  c.save();c.globalAlpha*=warm*(1-stop)
  spot(c,-7,0,194,132,amber+'18',amber+'0d',amber+'00')
  spot(c,58,74,159,84,(s.local?mint:rejected)+'12','#00000000')
  log(c,t)
  if(s.prompt){
    text(c,s.prompt,-134,-46,20.9,cream)
    if(t<37.92){
      c.fillStyle=amber;c.fillRect(-132+s.prompt.length*12.56,-62,1.85,19)
    }
  }
  answers(c,t,s)
  timeline(c,t)
  // Very fine horizontal scan lines sit over the lit pixels only.
  c.fillStyle='#00162c18'
  for(let y=-124;y<=124;y+=2.3)c.fillRect(-165,y,330,.35)
  if(!low){
    const sweep=-200+409*ease(35.14,47.75,t)
    c.fillStyle=tint(c,0,sweep-46,0,sweep+46,'#bfffee00','#bfffee08','#bfffee00')
    c.fillRect(-166,sweep-46,332,92)
  }
  c.restore()
  if(stop>0){
    const off=ease(49.57,50.04,t)
    c.save();c.globalAlpha*=Math.sin(stop*Math.PI)
    spot(c,0,0,161*(1-.76*off),1+22*(1-stop),'#fffee1c5','#ffdc7555','#ffc56b00')
    c.restore()
  }
  c.restore()
  // The brass lamp is part of the console. Its switch never travels.
  const blink=terminal.refusals.reduce((a,k)=>a+pulse(t,k,.18),0)
  const glow=warm*(1-stop)
  c.save();c.globalAlpha*=glow
  const colour=s.local?mint:s.declined||t<terminal.keys[0]?'#ff703f':amber
  spot(c,75.1,162.9,20+16*blink,18+12*blink,colour+'aa',colour+'25',colour+'00')
  oval(c,75.1,162.9,3.49,3.46,colour)
  oval(c,74.5,162.2,1.53,1.42,'#ffffd8')
  c.restore()
  flare(c,0,0,43,amber,pulse(t,50,.167))
  c.restore()
}
