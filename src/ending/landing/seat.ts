import {ease,mix} from '../../overture/paint.ts'
import {cues} from './times.ts'

// Where he is. He never leaves his stool, and the stool has three places along
// the desk's front edge. Metres from the plan in working notes and from
// art/ending/dawn/room.json; `stand` is that room's camera.
export const places={keyboard:.905,page:.62,window:.27} as const
type Place=keyof typeof places
// The seat of the stool in the room's own units, and how large he is there: 1 beside the page.
export function stand(X:number){
  const z=.5908+.5827*X
  // May's stool at the keyboard stands a little deeper in the room.
  const deep=51*ease(places.page,places.keyboard,X)
  return {x:483+1211*(.8127*X-.4236)/z,y:44.6+1211*.65/z-deep,s:.9521/z}
}
export type Hop={start:number,end:number,from:number,to:number}
export const hops:Hop[]=[]
{
  let at:number=places.keyboard
  const all=cues.scoot as {start:number,end:number,to:Place,sits?:number}[]
  for(const [i,h] of all.entries()){
    // Two hops for each way, and the first one goes a little further.
    const goal=places[h.to],to=h.sits===undefined?mix(at,goal,.56):goal
    hops.push({start:h.start,end:h.end,from:at,to});at=to
    if(h.sits!==undefined&&i<all.length-1)at=goal
  }
}
// `here`: he sits at the keyboard as May painted him. The others are drawings
// of their own, on the same stool.
export type Pose='here'|'crouch'|'hop'|'back'|'write'|'press'
const poses:readonly (readonly [number,Pose])[]=[
  [0,'here'],[7.36,'crouch'],[7.58,'hop'],[8.04,'crouch'],[8.38,'hop'],[8.84,'crouch'],[8.94,'write'],
  [cues.laid[1],'press'],[cues.back-1,'back'],[43.70,'press'],[44.98,'back'],[46.50,'here']]
// Where one drawing follows another he is on his way down or up, and both of them
// go a little towards the other one.
const turns:readonly (readonly [number,1|-1])[]=[[7.36,-1],[8.94,1],[43.70,1],[44.98,-1],[46.50,1]]
export const pose=(t:number)=>poses.findLast(([at])=>t>=at)![1]
export type Seat={X:number,lift:number,squash:number,lean:number,tail:number,nod:number,scarf:number,pose:Pose}
export function seat(t:number,low=false):Seat{
  let X:number=places.keyboard,lift=0,squash=0,lean=0,tail=0,nod=0,scarf=0
  for(const {start,end,from,to} of hops){
    const way=Math.sign(to-from),long=end-start
    // He gathers himself: down, and towards where he wants to go.
    const gather=ease(start-.24,start-.05,t)*(1-ease(start-.03,start+.09,t))
    squash-=.075*gather;lean+=way*.045*gather;tail+=way*.10*gather
    if(t<start)continue
    const u=Math.min(1,(t-start)/long)
    X=mix(from,to,u<1?u*(1.12-.12*u):1)
    lift+=4*u*(1-u)*30
    // Off the floor he is long, and his tail stays behind.
    const air=Math.sin(Math.PI*u)
    scarf-=way*.42*air
    squash+=.05*air*(1-u*.6);tail-=way*.17*air;lean+=way*.028*air
    if(t<end)continue
    // The stool stops, he doesn't yet. The tail comes last.
    const d=t-end
    if(d>3)continue
    squash-=.085*Math.exp(-d*8.5)*Math.cos(d*24)
    lean+=way*.055*Math.exp(-d*5.2)*Math.sin(d*13)
    tail+=way*.20*Math.exp(-d*2.7)*Math.sin(d*7.6)
    nod+=.05*Math.exp(-d*6)*Math.sin(d*17)
    scarf+=way*.55*Math.exp(-d*3.4)*Math.sin(d*11)
  }
  if(!low)for(const [at,up] of turns)squash+=up*(t<at?.075*ease(at-.10,at,t):-.095*(1-ease(0,.17,t-at)))
  // The button of the lamp: a small push from the shoulder.
  for(const at of [cues.lampOff,cues.lampOn]){const d=(t-at)/.09;lean-=.010*Math.exp(-d*d);nod+=.012*Math.exp(-(((t-at-.05)/.12)**2))}
  // A bang outside: he starts a little.
  for(const f of cues.flashes){const d=t-f.at;if(d>0&&d<1.5){nod-=.030*f.size*Math.exp(-d*4)*Math.sin(Math.min(1,d/.10)*1.57);tail+=.05*f.size*Math.exp(-d*3)*Math.sin(d*9)}}
  if(!low){squash+=.0045*Math.sin(t*1.75);tail+=.022*Math.sin(t*1.1)+.008*Math.sin(t*2.7);nod+=.006*Math.sin(t*1.3);scarf+=.03*Math.sin(t*1.9)}
  return {X,lift,squash,lean,tail,nod,scarf,pose:pose(t)}
}
// Eyes shut, 0 to 1.
export function blink(t:number){
  let v=0
  for(const at of [25.60,27.25,29.3,44.42]){const u=(t-at)/.22;if(u>0&&u<1)v=Math.max(v,u<.36?ease(0,.36,u):1-ease(.5,1,u))}
  return v
}
