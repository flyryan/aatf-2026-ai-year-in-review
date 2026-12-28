import {type C,type as text,ease} from '../overture/paint.ts'
import {mix,sat} from '../stage/math.ts'
import {lines,credit} from './cues.ts'
import {ramp} from './clock.ts'

type Word={text:string,beats:number[]}
type Line={base:number,voice:string,rows:Word[][]}
const verse=lines as unknown as Line[]
export const voice={you:'700 Caveat',claude:'500 Newsreader'} as const
const font=(l:Line)=>l.voice==='claude'?voice.claude:voice.you
// The next line, typed where the cursor waits, a letter at a time.
export const next={row:15,text:'A train.',beats:[134,134.3,134.5,134.75,135,135.25,135.5,136],size:128,stretch:1.5}
const css=(f:string,size:number)=>f.replace(' ',' '+size+'px ')+', serif'

// The page itself, fourteen ruled lines and one that is still empty. The
// red channel holds the ink. The stage uncovers it at the pencil's pace.
export const rows=16,left=.02
const paperWide=2048,rowTall=128
type Mark={row:number,from:number,to:number,at:number,until:number}
export const marks:Mark[]=[]
export function sheet(){
  const canvas=document.createElement('canvas');canvas.width=paperWide;canvas.height=rows*rowTall
  const c=canvas.getContext('2d')!
  c.fillStyle='#000';c.fillRect(0,0,canvas.width,canvas.height)
  c.textBaseline='alphabetic';marks.length=0
  verse.forEach((l,i)=>{
    const words=l.rows.flat(),claude=l.voice==='claude',size=claude?88:110
    const y=(i+.76)*rowTall
    c.font=css(font(l),size);c.fillStyle=claude?'#f00000':'#d80000'
    // Letters on the page are drawn wider than tall, to fit its proportions.
    const whole=words.map(w=>w.text).join(' ')
    const stretch=Math.min(1.42,paperWide*.95/c.measureText(whole).width)
    let done=''
    words.forEach((w,j)=>{
      const x=c.measureText(done).width*stretch+paperWide*left
      c.save();c.translate(x,y);c.scale(stretch,1);c.fillText(w.text,0,0);c.restore()
      done+=w.text+' '
      const next=words[j+1]?.beats[0]??w.beats[w.beats.length-1]+1.4
      marks.push({row:i,from:x/paperWide,to:(x+c.measureText(w.text).width*stretch)/paperWide,at:w.beats[0]-.35,until:Math.min(w.beats[0]+1.25,next-.4)})
    })
  })
  c.font=css(voice.you,next.size);c.fillStyle='#d80000'
  c.save();c.translate(paperWide*left,(next.row+.675)*rowTall);c.scale(next.stretch,1);c.fillText(next.text,0,0);c.restore()
  for(let i=0;i<next.text.length;i++){
    const edge=(n:number)=>left+c.measureText(next.text.slice(0,n)).width*next.stretch/paperWide
    marks.push({row:next.row,from:edge(i),to:edge(i+1),at:next.beats[i],until:next.beats[i]+.04})
  }
  return canvas
}
// How far the writing has come: line, position along it, pencil height.
export function nib(b:number){
  let last=marks[0]
  if(!last||b<=last.at)return {row:0,x:last?.from??0,up:1,moving:0}
  for(let i=0;i<marks.length;i++){
    const m=marks[i]
    if(b<m.at){
      // Lifted, and on the way to the next word.
      const gap=m.at-last.until,k=ramp(last.until,m.at,b)
      return {row:k<.5?last.row:m.row,x:m.row===last.row?mix(last.to,m.from,k):k<.5?last.to:m.from,
        glide:mix(last.to,m.from,k),line:mix(last.row,m.row,k),up:Math.min(1,gap*.8)*Math.sin(Math.PI*k),moving:0}
    }
    if(b<m.until){const k=(b-m.at)/(m.until-m.at);return {row:m.row,x:mix(m.from,m.to,k),up:0,moving:1}}
    last=m
  }
  return {row:last.row,x:last.to,up:1,moving:0}
}

const shade=(c:C,x:number,y:number,rx:number,ry:number,k:number)=>{
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,`rgba(4,14,26,${.62*k})`);g.addColorStop(.55,`rgba(4,14,26,${.34*k})`);g.addColorStop(1,'rgba(4,14,26,0)')
  c.save();c.translate(x,y);c.scale(rx,ry);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
// The words of the line being spoken, each on its own beat.
export type Setting={x:number,y:number,size:number,align:'left'|'center'}
export function place(w:number,h:number,line:number):Setting{
  const phone=w/h<1.2,claude=verse[line].voice==='claude'
  if(phone)return {x:w*.5,y:h*.115,size:w*(claude?.074:.094),align:'center'}
  if(claude)return {x:w*.058,y:h*.158,size:Math.min(w*.0435,h*.0775),align:'left'}
  // The first line is the longest beside his face, and would run into his eye.
  return {x:w*.058,y:h*.165,size:Math.min(w*.0545,h*.097)*(line===0?.88:1),align:'left'}
}
// When a line takes the place of the one before. An upbeat waits for its
// strong beat here, so the last word before it can be read.
const enters=(l:Line)=>{const first=l.rows[0][0].beats[0];return first<l.base?first+(l.voice==='claude'?.4:.25):first-.2}
export function caption(c:C,b:number,skip:(line:number)=>number=()=>1,whole=false){
  const {width:w,height:h}=c.canvas
  for(let i=0;i<verse.length;i++){
    const l=verse[i],words=l.rows.flat(),final=words[words.length-1],start=enters(l),last=final.beats[final.beats.length-1]
    const end=Math.min(verse[i+1]?enters(verse[i+1])-.3:999,last+(l.voice==='you'?3.4:verse[i+1]?2.6:1.9))
    // On a still card the line is simply there, all of it.
    const alpha=whole?+(b>=l.base&&b<(verse[i+1]?.base??135)):ease(start,start+.2,b)*(1-ease(end,end+.3,b))*skip(i)
    if(alpha<=.004)continue
    const {x,y,size,align}=place(w,h,i),claude=l.voice==='claude',lead=size*(claude?1.24:.98)
    const face=font(l)
    c.save();c.globalAlpha*=alpha
    c.font=css(face,size)
    const wide=Math.max(...l.rows.map(r=>c.measureText(r.map(v=>v.text).join(' ')).width))
    shade(c,align==='left'?x+wide*.45:x,y+lead*(l.rows.length-1)*.5-size*.3,wide*.82+size,lead*l.rows.length*.95+size*.7,1)
    c.textBaseline='alphabetic';c.shadowColor='rgba(3,12,22,.75)';c.shadowBlur=size*.16;c.shadowOffsetY=size*.03
    l.rows.forEach((row,r)=>{
      const total=c.measureText(row.map(v=>v.text).join(' ')).width
      let done=''
      for(const v of row){
        const X=(align==='left'?x:x-total/2)+c.measureText(done).width,Y=y+r*lead,W=c.measureText(v.text).width
        const quick=v===final?.7:1,long=quick*(claude?.7:Math.min(.95,.3+.09*v.text.length)),k=whole?1:sat((b-Math.max(start,v.beats[0]-(claude?.12:.3)))/long)
        done+=v.text+' '
        if(k<=0)continue
        c.save();c.fillStyle='#fff4da'
        if(claude){c.globalAlpha*=k*k*(3-2*k);c.fillText(v.text,X,Y+(1-k)**2*size*.08)}
        else{
          // Written from left to right, with the slant of the hand.
          const e=X-size*.25+(W+size*.5)*k
          c.beginPath();c.moveTo(X-size*.4,Y-size*1.1);c.lineTo(e+size*.16,Y-size*1.1);c.lineTo(e-size*.16,Y+size*.5);c.lineTo(X-size*.4,Y+size*.5);c.clip()
          c.fillText(v.text,X,Y)
        }
        c.restore()
      }
    })
    c.restore()
  }
}

// The same small print as the other guest's film, at the same place. Over the
// desk it is light. Once the page fills the frame it is ink on paper.
// It is there half a second after the cut, on the poem's clock.
export const bylineOpacity=(t:number)=>ease(-1.3,-.9,t)*(1-ease(5.55,6.05,t))
export function byline(c:C,t:number,paper:boolean){
  const show=bylineOpacity(t)
  if(show<=0)return
  const {width:w,height:h}=c.canvas,phone=w/h<1.2
  c.save();c.globalAlpha*=show
  if(!paper){
    const g=c.createLinearGradient(0,h*.765,0,h)
    g.addColorStop(0,'#06131e00');g.addColorStop(.6,'#06131ec4');g.addColorStop(1,'#06131ef3')
    c.fillStyle=g;c.fillRect(0,h*.765,w,h*.235)
  }
  const size=Math.min(w*(phone?.039:.0188),h*(phone?.029:.031))
  const parts=phone?credit.replace(' to make','\nto make').split('\n'):[credit]
  if(!paper){c.shadowColor='#030e17';c.shadowBlur=size*.24;c.shadowOffsetY=size*.058}
  parts.forEach((s,i)=>text(c,s,w/2,h*.929-(parts.length-1-i)*1.23*size,size,paper?'#3b2a26':'#fff6e4','600 Work','center',.9*w))
  c.restore()
}
