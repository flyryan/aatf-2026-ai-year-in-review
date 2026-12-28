// Nano Banana 3 takes a finished picture apart. Every sheet is a real cut
// of Skunky's portrait, so the room behind him is complete once he lifts away.
import {type C,type Set,edge,rect,text,oval,line,paint,pen,dissolve,halo,sparkle,sheet,windowed,pulse,
  ease,mix,pearl,cyan,gold,spot,tint} from './stage.ts'
import {beyond,chest,collar,wood,writingArm,type Desk} from '../overture/arms.ts'
import {deskShadow,drawArm,resting} from '../overture/far-arm.ts'
import {head} from '../overture/face.ts'
import {source} from '../overture/plates.ts'
import type {Paints} from '../overture/paint.ts'

export const W=725,H=520
export const swatch='#2F6FED'
type Q=ReturnType<typeof sheet>
const cuts=new Map<string,HTMLCanvasElement>()
// The browser has lost its graphics process, and the next one is not there yet.
let lost=false
function cut(name:string,draw:(q:Q)=>void){
  let el=cuts.get(name)
  if(!el){
    const q=sheet(W*2,H*2)
    q.scale(2,2);draw(q);el=q.canvas;cuts.set(name,el)
  }
  return el
}
// A layer on its sheet. Until the next process is there a new cut would stay
// empty, and reading one back makes the page wait. So it is drawn from the
// pictures themselves, straight into its place.
type Sheet=readonly [name:string,draw:(q:C)=>void]
function lay(c:C,[name,draw]:Sheet){
  if(!lost){c.drawImage(cut(name,draw),0,0,W,H);return}
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip()
  draw(c);c.restore()
}
// The sheets show the opening's desk, from far enough away that both paws are on the wood.
const view=.92,left=270,above=15
const inset=(q:C)=>{q.scale(view,view);q.translate(-left,-above)}
// The desk of the painting begins just where it does in the opening, so his arms rest
// on it. He sits behind it.
const ceiling=-111,tall=712,fall=.238*tall/1243
export const desk:Desk=[ceiling+.6451*tall+109*fall,fall]
export const arm=resting(0,0)
const room=(p:Paints):Sheet=>['room',q=>{inset(q);q.drawImage(source(p.studio),-109,ceiling,1243,tall)}]
// What he leaves on the wood while he sits there.
const shade=(p:Paints):Sheet=>['shade',q=>{
  inset(q);q.clip(wood(desk))
  chest(q,0,0,desk);deskShadow(q,arm,arm)
  spot(q,754,477,99,24,'#25100edb','#1c0f0c00');spot(q,672,505,99,23,'#2b1910a2','#28110700')
}]
// Below his arms the belly comes from the painting that his scarf is cut from. Its fur
// ends in a line like the one on his chest. Flank and back are the drawn ones, further down.
const fur='M760 453L761 470Q762 484 768 498Q773 510 779 526L773 522Q776 537 777 545Q779 554 781 565L774 560Q774 574 771 586L766 610'
const trunk=fur+'H560V540L574 516L590.5 499L605.9 490L622 453Z'
function belly(q:C,p:Paints){
  const part=(draw:(m:Q)=>void)=>{
    const m=sheet(860,360)
    m.scale(2,2);m.translate(-490,-440);draw(m);return m
  }
  const put=(c:C)=>{
    c.save();c.clip(new Path2D(trunk));c.translate(492.6,234);c.scale(.48,.471)
    c.drawImage(source(p.torso),0,0,1024,1024);c.restore()
  }
  if(lost)put(q)
  else{
    const m=part(put),lay=(im:CanvasImageSource)=>m.drawImage(im,490,440,430,180)
    // It takes over from the chest under his arm, and the arm throws its shadow on it.
    m.globalCompositeOperation='destination-out';paint(m,'M480 430H930V474H480Z',tint(m,0,456,0,473,'#000','#0000'))
    m.globalCompositeOperation='source-atop'
    lay(part(q=>{
      q.save();q.translate(4,13);writingArm(q,p,0,0,18,false,false,0,desk,true);q.restore()
      q.globalCompositeOperation='source-in';q.fillStyle='#7d64528c';q.fillRect(480,430,460,200)
    }).canvas)
    q.drawImage(m.canvas,490,440,430,180)
  }
  paint(q,fur,null,1.85,edge)
  // The two traces of his flank end where the desk hid them.
  for(const [x,y] of [[847,523],[861,535]]){
    paint(q,'M'+(x-6)+' '+(y-3.4)+'h12V640h-12Z','#171823')
    oval(q,x,y,3.4,3.4,'#171823',0,1.9,'#9f9eac8a')
  }
}
function figure(q:C,p:Paints,seated:boolean){
  inset(q)
  q.save();if(seated)q.clip(beyond(desk))
  q.drawImage(source(p.tail),719,84,425,425);chest(q,0,0,seated?desk:[H+300,0])
  q.restore()
  if(!seated)belly(q,p)
  drawArm(q,p.arm,arm);writingArm(q,p,0,0,18,false,false,0,desk,true)
  head(q,p,-1,643,372,-.06,true,false)
}
// At the desk. On a sheet of his own nothing hides him, and he goes on to its lower edge.
const skunky=(p:Paints):Sheet=>['skunky',q=>figure(q,p,true)]
const alone=(p:Paints):Sheet=>['alone',q=>figure(q,p,false)]
function scarf(p:Paints,change:boolean):Sheet{
  return [change?'blue':'red',q=>{
    // Only a finished cut can be dyed. Until then the scarf stays red.
    if(lost){inset(q);collar(q,{torso:source(p.torso)},0,0);return}
    const m=sheet(760,500)
    m.scale(2,2);m.translate(-490,-205);collar(m,{torso:source(p.torso)},0,0)
    // The cut takes a splinter of his shoulder's outline along, under the knot.
    m.globalCompositeOperation='destination-out';paint(m,'M768.5 324L774 331L784 341.5V348L764 340Z','#000')
    if(change){
      // Re-shade only the silk. Ink lines, folds and highlights stay put.
      const patch=m.getImageData(0,0,760,500),a=patch.data
      for(let i=0;i<a.length;i+=4){
        const [r,g,b]=[a[i],a[i+1],a[i+2]]
        if(r-g<=18||r-b<=21)continue
        const k=ease(18,64,r-g)
        a[i]=mix(r,.42*b+.1*r,k);a[i+1]=mix(g,.44*r+.46*g,k);a[i+2]=mix(b,Math.min(255,r*1.03+18),k)
      }
      m.putImageData(patch,0,0)
    }
    inset(q);q.drawImage(m.canvas,490,205,380,250)
  }]
}
// The face overlaps the knot. Put the chin back over the scarf on its own cut.
const chin=(p:Paints):Sheet=>['chin',q=>{
  inset(q);head(q,p,-1,643,372,-.06,true,false)
}]
export const marks={select:.52,lift:1.06,paint:2.92,type:4.06,clear:5.02,join:6.22}
export const discard=()=>cuts.clear()
export const lose=()=>{lost=true}
export const recover=()=>{lost=false;discard()}
export function warm(p:Paints){
  // One in every frame.
  if(!lost)for(const [name,draw] of [room(p),shade(p),skunky(p),alone(p),scarf(p,false),scarf(p,true),chin(p)])
    if(!cuts.has(name)){cut(name,draw);return}
}

export const spread=(t:number)=>windowed(t,marks.lift,marks.lift+1.02,marks.join,marks.join+.72)
const cleared=(t:number)=>ease(marks.clear,marks.clear+.62,t)
// As he lifts off, his shade goes from the desk, and what it hid of him appears.
// It stays when he comes back, because by then the desk is gone.
export const off=(t:number)=>Math.max(ease(.04,.3,spread(t)),cleared(t))
// Just outside the red silk, all the way round it.
export const outline='M822 263L830 268L829 279L812 304L820 317L835 328L830 338L814 343L792 344L778 338L764 326L752 324L739 334L708 367L686 386L654 409L631 434L621 437L598 408L586 381L579 350L584 320L590 311L602 312L613 318L623 329L640 333L672 324L725 303L750 287L763 281L776 269L788 266Z'
function checks(c:C,alpha=1){
  c.save();c.globalAlpha*=alpha
  rect(c,0,0,W,H,0,'#dfe7e6')
  c.fillStyle='#b7c6c8'
  const n=29
  for(let y=0;y*n<H;y++)for(let x=y%2;x*n<W;x+=2)c.fillRect(x*n,y*n,Math.min(n,W-x*n),Math.min(n,H-y*n))
  c.restore()
}
function tab(c:C,label:string,color:string,v:number){
  if(v<=0)return
  dissolve(c,v,()=>{
    const w=label.length*18+48
    rect(c,0,-52,w,52,9,'#0a2232',2.4,color)
    oval(c,22,-26,7,7,color)
    text(c,label,39,-15,30,pearl,'700 Jet')
  })
}
// A whole sheet is higher than the screen. It leaves the screen, and goes back
// into it, only as high as the opening, so the frame never cuts it off at once.
const opening=406,flat=.891
export const trim=(open:number)=>(H-opening/flat)/2*(1-ease(.05,.5,open))
type Layer={label:string,color:string,depth:number,draw:()=>void,on?:number,checked?:number}

// Drawn in the screen's own units, 646 by 404, from its centre. At rest the
// sheets lie flush with the monitor. Then they pull towards us along one axis.
export function picture(s:Set,t:number,clip:Path2D){
  const {c}=s,p=s.a as Paints
  const open=spread(t)
  const paintOn=ease(marks.paint+.38,marks.paint+1.02,t)
  const clear=cleared(t)
  const typed=ease(marks.type,marks.type+.62,t)
  // Orthographic turn about the vertical axis with the lens a little above.
  const yaw=-.5*open,pitch=.2*open,k=flat*mix(1,.94,open)
  const ax=Math.cos(yaw),ay=Math.sin(yaw)*Math.sin(pitch),by=Math.cos(pitch)
  const sway=open*.035*Math.sin(t*1.3)
  const top=trim(open),high=H-2*top,round=mix(9,3,ease(.05,.5,open))
  const free=off(t)
  const layers:Layer[]=[
    {label:'Background',color:'#8fc4d6',depth:-1.4,on:1-clear,draw:()=>{lay(c,room(p));dissolve(c,1-free,()=>lay(c,shade(p)))}},
    {label:'Skunky',color:gold,depth:-.36,checked:1,draw:()=>{
      if(free<1)lay(c,skunky(p))
      dissolve(c,free,()=>lay(c,alone(p)))
    }},
    {label:'Scarf',color:cyan,depth:.62,draw:()=>{
      lay(c,scarf(p,false))
      if(paintOn>0){
        c.save();c.beginPath();c.rect(0,0,view*(581+262*paintOn-left),H);c.clip()
        lay(c,scarf(p,true));c.restore()
      }
    }},
    {label:'Text',color:'#ffb48a',depth:1.24,on:ease(marks.type-.1,marks.type+.1,t),draw:()=>{
      const word='Skunky',n=Math.ceil(word.length*typed)
      c.font='900 92px Gotham, sans-serif';c.lineJoin='round'
      c.lineWidth=17;c.strokeStyle='#0a2232';c.strokeText(word.slice(0,n),34,H-52)
      text(c,word.slice(0,n),34,H-52,92,'#ffd47a','900 Gotham')
      if(typed<1&&typed>0)rect(c,40+c.measureText(word.slice(0,n)).width,H-128,6,88,2,cyan)
    }}
  ]
  c.save()
  if(open<.02)c.clip(clip)
  else dissolve(c,open,()=>{
    // The screen that the sheets left behind.
    c.save();c.clip(clip);rect(c,-324,-203,648,406,0,'#06151f')
    for(let x=-300;x<=300;x+=40)line(c,[x,-203],[x,203],1,'#5bb6bd22')
    for(let y=-180;y<=180;y+=40)line(c,[-324,y],[324,y],1,'#5bb6bd22')
    c.restore()
  })
  // Each sheet moves along the axis it faces. Nearer sheets sit lower and left.
  const place=(l:Layer)=>{
    const z=l.depth*open*172,dx=-Math.sin(.62+sway)*z,dy=.36*z
    c.translate(dx+58*open,dy-20*open+(l.label==='Background'?150*clear*open:0))
    c.transform(ax*k,ay*k,0,by*k,0,0)
    c.translate(-W/2,-H/2)
  }
  for(const l of layers){
    const on=l.on??1
    if(on<=0)continue
    c.save()
    place(l)
    c.globalAlpha*=on
    if(open>.02&&!lost){
      if(l.checked||l.label==='Background')dissolve(c,open*.6,()=>c.drawImage(shadow(),-46,top-34,W+120,high+120))
    }
    // Only on its way through the opening does a sheet need the round corners
    // of the screen.
    const passing=open>=.02&&open<.5,tiles=()=>{if(l.checked)checks(c,Math.max(open*.62,clear))}
    if(!passing)tiles()
    c.save();c.beginPath()
    if(passing)c.roundRect(0,top,W,high,round);else c.rect(0,0,W,H)
    c.clip()
    if(passing)tiles()
    if(open>.02&&!l.checked&&l.label!=='Background')dissolve(c,.055*open,()=>rect(c,0,0,W,H,0,'#c9fff7'))
    l.draw();c.restore()
    if(l.label==='Scarf')dissolve(c,windowed(t,marks.select-.05,marks.select+.2,marks.paint+1.1,marks.paint+1.4),()=>{
      c.save();inset(c);c.setLineDash([11,8]);c.lineDashOffset=-t*44
      paint(c,outline,null,4,'#fffadc');c.restore()
    })
    if(open>.02)dissolve(c,open,()=>{
      rect(c,0,top,W,high,round,null,3.4,l.color)
      pen(c,[[0,top],[W*.42,top],[0,H*.62]],'#ffffff14')
      tab(c,l.label,l.color,ease(.5,.95,open))
    })
    c.restore()
    // The chin rests over the knot. It belongs to Skunky's sheet, so it stays
    // on the face while the scarf leaves and returns.
    if(l.label==='Scarf')dissolve(c,1-ease(.04,.3,open),()=>{
      c.save();place(layers[1]);lay(c,chin(p));c.restore()
    })
  }
  c.restore()
  tools(c,t,open)
}
const shadow=()=>cut('shadow',q=>{
  q.filter='blur(34px)';q.fillStyle='#02101a';q.fillRect(50,50,W-100,H-100);q.filter='none'
})
function tools(c:C,t:number,open:number){
  // One tap selects the scarf. The exact color arrives as a chip.
  const x0=(view*(750-left)-W/2)*flat,y0=(view*(343-above)-H/2)*flat
  dissolve(c,windowed(t,.05,.3,marks.lift+.1,marks.lift+.45),()=>{
    const u=ease(.1,marks.select-.04,t),x=mix(230,x0,u),y=mix(196,y0,u)
    const hit=pulse(t,marks.select+.02,.12)
    halo(c,x,y,42+70*hit,42+70*hit,'cyan')
    if(hit>.05)sparkle(c,x,y,54*hit)
    pen(c,[[x,y],[x,y+38],[x+10,y+29],[x+17,y+44],[x+25,y+40],[x+18,y+26],[x+30,y+25]],pearl,3,edge)
  })
  const on=windowed(t,marks.paint-.42,marks.paint-.05,marks.paint+1.25,marks.paint+1.6)
  dissolve(c,on,()=>{
    const drop=ease(marks.paint-.42,marks.paint,t),go=ease(marks.paint+.1,marks.paint+.42,t)
    const x=mix(-22,-62,go),y=mix(-262,-196,drop)
    c.save();c.translate(x,y)
    rect(c,-118,-31,236,62,14,'#0a2232',3,'#8fc4d6')
    rect(c,-107,-21,42,42,8,swatch,2.4,pearl)
    text(c,swatch,-53,11,31,pearl,'700 Jet')
    c.restore()
    if(go>0&&t<marks.paint+.62){
      const u=ease(marks.paint+.08,marks.paint+.42,t)
      const px=mix(x-86,-97,u),py=mix(y+30,62,u*u)
      dissolve(c,1-ease(marks.paint+.42,marks.paint+.6,t),()=>{
        halo(c,px,py,40,40,'cyan');oval(c,px,py,11,15,swatch,0,2.4,pearl)
      })
    }
  })
}
