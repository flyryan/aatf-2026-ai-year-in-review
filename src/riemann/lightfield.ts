import {type C,type Point,sheet,mix,ease,windowed,pulse,TAU} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {type View,halo,sparkle,track,dissolve} from './light.ts'
import {impression,impressing,rosettePan,type Impression} from './inscription.ts'
import {type Stars,lattice,tracing,fileCount,windowRadius} from './tracery.ts'
import {finish} from '../overture/steps.ts'
import {again,emptied} from '../overture/kept.ts'
import {LightCard,type Moment,most,plenty,reach,square} from './lightcard.ts'
import {shafts} from './shafts.ts'

export function aisle(v:View,t:number){
  const {w,h,portrait:p}=v
  const center=ease(96.44,98.41,t)
  const x=w*(.5+(p?0:.179+.014*ease(89,95,t))*(1-center))+rosettePan(v,t)
  const y=h*(.5+(p?.123:.015)*(1-center))+
    track(t,[[73,0],[78,-29],[81,12,16],[86,111],[88.43,77,-43],[91,0]])*Math.min(w,h)/900
  // We start high and slightly outside. By the time we are between
  // the piers there's already a clear line of sight along the nave.
  const distance=track(t,[[72,1600,-180],[75,961,-174],[78,581,-81],
    [80.7,437,-46],[84.2,303,-36],[87.6,194,-23],[90.65,151,-9],
    [94.5,126,-5],[97.24,108,-14],[98.62,77,-12],[102.38,64,-3.7],[105.6,16,-31]])
  const focal=Math.min(p?w*1.14:h*.99,p?h*.94:w*.691)*(p?1-.126*ease(89,96,t)*(1-center):1)
  const yaw=track(t,[[72,-.587,.01],[76,-.427,.074],[80,-.124,.072],[84,.017],[89,0]])
  const pitch=track(t,[[72,.217],[77,.114,-.057],[80,-.029,-.051],[84,-.078,.012],[88,0]])
  const bank=track(t,[[72,.139],[76,.074,-.046],[80,-.067],[86,.034],[89.44,0]])
  const cb=Math.cos(bank),sb=Math.sin(bank),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  // Yaw, pitch, roll. One perspective divide after all three rotations.
  const a=cy*cb+sy*sp*sb,b=cp*sb,d=sy*cb-cy*sp*sb
  const e=cy*sb-sy*sp*cb,f=-cp*cb,g=sy*sb+cy*sp*cb
  const j=-sy*cp,k=sp,l=cy*cp
  const image=(X:number,Y:number,Z=0):Point=>{
    const gain=focal/(distance+j*X+k*Y+l*Z)
    return [x+gain*(a*X+b*Y+d*Z),y+gain*(e*X+f*Y+g*Z)]
  }
  return {x,y,focal,distance,yaw,pitch,bank,image,r:windowRadius*focal/distance,a,b,d,e,f,g,j,k,l}
}
export type Aisle=ReturnType<typeof aisle>

// Fronts of light, in world units from the central window. Each wave
// traverses the entire structure before the joint letter appears.
export function waves(t:number){
  const reveal=track(t,[[72.16,0,20],[74.8,99,47],[78.4,282,56],[80.83,435,45]])
  const outbound=(t-83.93)*166
  const inbound=(89.51-t)*145
  return {reveal,outbound,inbound}
}
// While the camera swings in, the seven piers left of the window stand one
// behind the other, and their light adds up to a white bar. Measure the light in
// upright strips, because that is the shape it piles up in, and hold back what
// is too much. Small bright things such as the window stay as they are.
// lightcard.ts has the numbers.
export const restraint=(light:number)=>light<=plenty?1:(plenty+(most-plenty)*(1-Math.exp((plenty-light)/(most-plenty))))/light
type Sheets={w:number,h:number,full:C,half:C,small:C,mist:C}
type Dots={w:number,h:number,columns:number,light:Float32Array,held:Float32Array,samples:Uint32Array,image:ImageData,pixels:Uint32Array}
const sheets=(w:number,h:number):Sheets=>({w,h,full:sheet(w,h),half:sheet(w>>1,h>>1),small:sheet(w>>2,h>>2),mist:sheet(w>>4,h>>4)})
function surface(full:C,w:number,h:number):Dots{
  const samples=new Uint32Array(w*h),image=full.createImageData(w,h)
  const pixels=new Uint32Array(image.data.buffer)
  const columns=Math.ceil(w/square)+2,rows=Math.ceil(h/square)+2
  return {w,h,columns,light:new Float32Array(columns*rows),held:new Float32Array(columns*rows),samples,image,pixels}
}
function hold({columns,light,held}:Dots){
  const rows=light.length/columns
  for(let x=0;x<columns;x++)for(let y=0;y<rows;y++){
    let sum=0
    for(let j=Math.max(-reach,-y);j<=Math.min(reach,rows-1-y);j++)sum+=light[(y+j)*columns+x]*(reach+1-Math.abs(j))
    held[y*columns+x]=restraint(sum/((reach+1)*square)**2)
  }
}
// Between the middles of four squares the limit changes evenly, so that no
// square can be seen.
function heldAt({columns,held}:Dots,x:number,y:number){
  const u=x/square+.5,v=y/square+.5,i=u|0,j=v|0,f=u-i,g=v-j,n=j*columns+i
  return (held[n]*(1-f)+held[n+1]*f)*(1-g)+(held[n+columns]*(1-f)+held[n+columns+1]*f)*g
}
function emit(dest:Uint32Array,index:number,amount:number,warm:number){
  const yellow=amount*warm|0
  dest[index]+=((yellow<<16)+((amount|0)-yellow))
}
// The lights are added up on a sheet that is never larger than this.
function plane(v:View){
  const q=Math.min(Math.max(.82,v.q),1600/Math.max(v.w,v.h),960/Math.min(v.w,v.h))
  return {q,w:Math.round(v.w*q),h:Math.round(v.h*q)}
}
const arriving=(t:number)=>windowed(t,72.22,73.1,97.63,98.17)
function moment(t:number):Moment{
  return {...waves(t),marked:pulse(t,89.54,.49),exposure:.87+.24*ease(77,81,t),beat:t*4.32%TAU,strong:arriving(t)*sat((t-72.16)*.51)}
}
// The glow of the lights: each sheet smaller, and so softer, than the one before.
function spread(full:C,half:C,small:C,mist:C){
  const {width:w,height:h}=full.canvas
  half.drawImage(full.canvas,0,0,w>>1,h>>1)
  small.drawImage(half.canvas,0,0,w>>2,h>>2)
  mist.drawImage(small.canvas,0,0,w>>4,h>>4)
}
// How long before the first light the sheets are laid out: a second is plenty for its few steps.
const ahead=1,early=12
export class Lights{
  private stars?:Stars
  private swing?:Float64Array
  private sheets?:Sheets
  private dots?:Dots
  // By the graphics card where it can, otherwise by the code below.
  private card?:LightCard|null
  private building?:Generator<void>
  // The card is there for the shafts alone.
  private opening?:Generator<void>
  private imprint?:Impression
  private getting?:Generator<void>
  private trying?:{w:number,h:number,steps:Generator<void>}
  constructor(){emptied(me=>me.clear(),this)}
  private clear(){this.card?.dispose();this.card=this.building=this.opening=this.sheets=this.dots=this.getting=this.trying=undefined}
  trace(){return this.stars??=lattice()}
  lettering(){return this.imprint??=impression(this.trace())}
  // Right after a stop the browser may refuse. The code below draws until it doesn't.
  private ask(){
    this.card=LightCard.make()??null
    if(!this.card)again(()=>{this.card=undefined})
  }
  prepare(){
    if(this.imprint&&(this.card?.ready||this.card!==undefined&&this.swing))return
    if(this.card===undefined)this.ask()
    if(this.card)this.card.hurry=true
    finish(this.steps())
  }
  // For a film that plays another scene meanwhile. A jump in the middle has all of it at once,
  // and that stays.
  *steps():Generator<void>{
    if(!this.stars){const stars=yield* tracing();this.stars??=stars;yield}
    if(!this.imprint){const imprint=yield* impressing(this.trace());this.imprint??=imprint;yield}
    if(this.card===undefined){this.ask();yield}
    this.building??=this.card?.build(this.trace())
    while(!this.building?.next().done&&this.building)yield
    if(!this.card?.ready&&!this.swing){const swing=yield* this.flickering();this.swing??=swing}
  }
  // Every light flickers in its own time: cos(phase+t*4.32). With the cosine and sine of its
  // phase at hand, a moment of all 175,187 takes one cosine and one sine.
  flicker(){return this.swing??=finish(this.flickering())}
  private *flickering(){
    const {seed,order}=this.trace(),swing=new Float64Array(2*fileCount)
    for(let i=0;i<fileCount;i++){
      if(i&&i%32768===0)yield
      const phase=seed[i]*1382+order[i]*.14
      swing[2*i]=Math.cos(phase);swing[2*i+1]=Math.sin(phase)
    }
    return swing
  }
  dispose(){this.clear();this.stars=this.swing=this.imprint=undefined}
  // The shafts of the rose window, by the same card. They stay until the window is passed, which
  // is after the lights. Whoever jumps there, or is there when the graphics stop, sees them drawn
  // one by one, the same to the eye, until the card has what they need. That is one step a picture.
  shafts(c:C,v:View,x:number,y:number,r:number,t:number,brightness:number,tilt:number){
    if(brightness<.001)return
    if(this.card?.lit&&!this.card.lost){this.card.shafts(c,plane(v),v,x,y,r,t,brightness,tilt);return}
    shafts(c,x,y,r,t,brightness,tilt)
    if(t<=98.17)return
    if(this.card===undefined){this.ask();if(this.card)this.opening=(this.card as LightCard).open()}
    else this.opening?.next()
  }
  // Without the window in sight nobody needs a card that is there for the shafts alone. One that
  // has the lights as well stays with the scene, for whoever goes back.
  rest(){
    if(!this.opening||this.building)return
    this.card?.dispose();this.card=this.opening=undefined
  }
  // The sheets and every program of the card once before the first light, a step a picture. In
  // one go, with the first light, an iPad stood still for three pictures.
  // Whoever has jumped into the scene comes without what was prepared before it, and gets that first.
  rehearse(v:View,t:number){
    if(t<=72.22-early||t>72.22)return
    if(!this.imprint||!(this.card?.ready||this.card===null&&this.swing)){(this.getting??=this.steps()).next();return}
    if(t<=72.22-ahead||!this.card||this.card.lost)return
    const {w,h}=plane(v)
    if(this.trying?.w!==w||this.trying.h!==h)this.trying={w,h,steps:this.trial(v,this.card)}
    this.trying.steps.next()
  }
  private *trial(v:View,card:LightCard):Generator<void>{
    const {full,half,small,mist}=this.room(v),t=73.1
    yield
    yield* card.passes(full,full,v,plane(v).q,aisle(v,t),moment(t))
    yield
    spread(full,half,small,mist)
  }
  private room(v:View){
    const {w,h}=plane(v)
    return this.sheets?.w===w&&this.sheets?.h===h?this.sheets:this.sheets=sheets(w,h)
  }
  draw(c:C,v:View,t:number,cam:Aisle){
    if(t<=72.22||t>98.17)return
    this.prepare()
    const {q}=plane(v),{full,half,small,mist}=this.room(v),m=moment(t),{exposure,marked}=m
    if(arriving(t)===0)return
    if(this.card?.ready&&!this.card.lost)this.card.draw(c,full,v,q,cam,m)
    else this.scatter(c,full,v,t,cam,{q,exposure,marked,strong:m.strong})
    spread(full,half,small,mist)
    c.save()
    c.globalCompositeOperation='screen'
    dissolve(c,arriving(t),()=>{
      c.drawImage(mist.canvas,0,0,v.w,v.h)
      c.drawImage(small.canvas,0,0,v.w,v.h)
      c.drawImage(half.canvas,0,0,v.w,v.h)
      c.drawImage(full.canvas,0,0,v.w,v.h)
    })
    c.restore()
  }
  private scatter(c:C,full:C,v:View,t:number,cam:Aisle,{q,exposure,marked,strong}:{q:number,exposure:number,marked:number,strong:number}){
    const {xyz,seed,heat,order}=this.trace(),{width:w,height:h}=full.canvas
    const {x,y,distance,focal,a,b,d,e,f,g,j,k,l}=cam
    const {reveal,outbound,inbound}=waves(t)
    const layer=this.dots?.w===w&&this.dots?.h===h?this.dots:this.dots=surface(full,w,h)
    const {samples,pixels,image,columns,light,held}=layer
    const bright:{x:number,y:number,r:number,power:number,warm:boolean,flicker:number}[]=[]
    const swing=this.flicker(),turn=Math.cos(t*4.32),rise=Math.sin(t*4.32)
    samples.fill(0);light.fill(0)
    const centerX=q*x,centerY=q*y
    for(let i=0;i<fileCount;i++){
      const o=order[i],s=seed[i]
      const u=reveal-o-s*17
      if(u<=0)continue
      const X=xyz[3*i],Y=xyz[3*i+1],Z=xyz[3*i+2]
      const depth=distance+j*X+k*Y+l*Z
      if(depth<19)continue
      const scale=focal/depth
      const lag=sat(1-u/45)
      const unstable=1+lag*lag*.153
      const x0=centerX+(a*X+b*Y+d*Z)*scale*q*unstable
      const y0=centerY+(e*X+f*Y+g*Z)*scale*q*unstable
      if(x0<0||x0>=w-1||y0<0||y0>=h-1)continue
      const relight=outbound-o,replay=o-inbound
      const wave=Math.max(0,1-Math.min(Math.abs(relight),Math.abs(replay))/32)
      const passed=sat((relight+7)/19),retreat=sat((replay+7)/19)
      const warmth=mix(heat[i]*.56,.89,passed*.63+retreat*.37)
      const warm=mix(warmth,.65,lag)
      const flicker=turn*swing[2*i]-rise*swing[2*i+1]
      const energy=(.37+s*s*1.22)*(.91+.43*flicker)
      const power=energy*(.63+wave*wave*3.91+1.35*lag+marked*.96)*sat(u*.33)*sat((depth-19)/58)
      const amount=Math.min(1103,69*power*Math.min(5.44,scale*q)*exposure)
      const ix=x0|0,iy=y0|0
      const idx=iy*w+ix
      const dx=x0-ix,dy=y0-iy
      emit(samples,idx,amount*(1-dx)*(1-dy),warm)
      emit(samples,idx+1,amount*dx*(1-dy),warm)
      emit(samples,idx+w,amount*(1-dx)*dy,warm)
      emit(samples,idx+w+1,amount*dx*dy,warm)
      // One square of margin all around.
      light[((y0/square|0)+1)*columns+(x0/square|0)+1]+=amount
      if(s>.9948&&power>.19){
        bright.push({x:x0,y:y0,r:Math.min(20,scale**.52*(1.21+power*2)),power,warm:warm>.5,flicker})
      }
    }
    hold(layer)
    c.save()
    c.globalCompositeOperation='screen'
    for(const {x,y,r,power,warm,flicker} of bright){
      c.globalAlpha=strong*Math.min(1,.17+.35*power)*heldAt(layer,x,y)
      halo(c,x/q,y/q,r*3.54,r*3.54,warm?'gold':'cyan')
      if(flicker>.42)sparkle(c,x/q,y/q,1.57*r,cam.bank)
    }
    c.restore()
    // Four in five of these pixels are dark. For the others this is heldAt, a line at a time.
    pixels.fill(0xff000000)
    for(let y=0,i=0;y<h;y++){
      const v=y/square+.5,row=(v|0)*columns,down=v-(v|0),up=1-down
      for(const first=i,end=i+w;i<end;i++){
        const pair=samples[i]
        if(!pair)continue
        const u=(i-first)/square+.5,n=row+(u|0),right=u-(u|0),left=1-right
        const limit=(held[n]*left+held[n+1]*right)*up+(held[n+columns]*left+held[n+columns+1]*right)*down
        const cool=(pair&65535)*limit,warm=(pair>>>16)*limit
        const r=Math.min(255,warm*1.37+cool*.32)
        const g=Math.min(255,warm*.92+cool*.91)
        const b=Math.min(255,warm*.31+cool*1.47)
        pixels[i]=0xff000000|r|(g<<8)|(b<<16)
      }
    }
    full.putImageData(image,0,0)
  }
}
