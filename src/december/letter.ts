import {type C,rand,sheet} from './stage.ts'
import {emptied,gone} from '../overture/kept.ts'

// Three pages of a letter nobody can read, because nobody wrote it: the pen only makes the
// movements of writing. The formulas are real. They belong to the pairs of numbers that the
// lamps on the two shores show (strait.ts). Everything is drawn here, once.
export const page={wide:840,high:1092},pages=3
const ink='#1c2646',size=8,pitch=30
let seed=0
const next=()=>rand(++seed),between=(a:number,b:number)=>a+(b-a)*next()

// One word: a round for every letter, some of them reaching up or down.
function word(p:Path2D,x:number,y:number,letters:number){
  let at=x,low=0
  for(let i=0;i<letters;i++){
    const r=next(),up=r<.2?between(2.1,2.6):r>.94?1.5:between(.8,1.1),down=r>.78&&r<.89?between(-1.3,-.95):0
    const wide=between(.95,1.5),curl=.42*between(.35,1.15),flat=r>.6&&r<.7
    for(let k=0;k<12;k++){
      const u=k/12*2*Math.PI,rise=flat?.18+.4*(1-Math.cos(u))/2:(1-Math.cos(u))/2,from=u<Math.PI?low:down,v=from+(up-from)*rise
      const px=at+size*(wide*k/12-curl*Math.sin(u)+v*.38),py=y-v*size
      if(i||k)p.lineTo(px,py);else p.moveTo(px,py)
    }
    at+=size*wide;low=down
  }
  p.lineTo(at+3,y-1)
  if(next()<.3){const a=x+size*letters*between(.25,.7);p.moveTo(a,y-size*1.75);p.lineTo(a+size*between(.7,1.5),y-size*1.9)}
  if(letters>4&&next()<.035)for(let k=0;k<3;k++){p.moveTo(x-3,y-size*(.2+k*.3));p.lineTo(at+5,y-size*(.42+k*.24))}
  return at
}
function writing(c:C,top:number,bottom:number,formulas:[number,string][]){
  let y=top,first=true
  const p=new Path2D()
  while(y<bottom){
    const f=formulas.find(([at])=>Math.abs(at-y)<pitch/2)
    if(f){
      formula(c,f[1],y+22);y+=pitch*2.1;first=true;continue
    }
    let x=76+(first?46:0)+between(-3,3)
    const ends=next()<.1,end=page.wide-between(48,84),stop=ends?between(300,640):end
    while(x<stop-50)x=word(p,x,y+between(-1.2,1.2),2+Math.floor(between(0,3.4)+next()*4.6),)+between(12,19)
    first=ends;y+=pitch
  }
  c.strokeStyle=ink;c.lineWidth=1.65;c.lineCap=c.lineJoin='round';c.stroke(p)
}
// ^ sets the next sign or the next {group} higher, _ lower.
function formula(c:C,text:string,y:number){
  const parts=[...text.matchAll(/([\^_])(?:\{([^}]*)\}|(.))|([^\^_PS]+|[PS])/g)].map(([,how,group,one,plain])=>({text:plain??group??one,how:how??''}))
  const font=(how:string)=>`700 ${how?25:42}px Caveat`
  let long=0
  // The film's handwriting has no Greek, so the pen makes P(roduct) and S(um) itself.
  const greek:Record<string,[wide:number,line:string]>={P:[31,'M2-27C9-28 19-27.5 29-28.5M8-27C8.5-18 7.5-9 7 0M23-28C22.5-18 23.5-9 23.5 0'],S:[27,'M24-25C24-27 23.5-28 22-28L4-27.5C8-23 12-18.5 14.5-14.5C11-10 6.5-5 2.5-.5C9-1 17-1 24-1.5L24.5-5']}
  const wide=(q:{text:string})=>greek[q.text.trim()]?.[0]??c.measureText(q.text).width
  for(const q of parts){c.font=font(q.how);long+=wide(q)}
  let x=(page.wide-long)/2
  c.fillStyle=ink;c.textAlign='left';c.textBaseline='alphabetic'
  for(const q of parts){c.font=font(q.how);const own=greek[q.text.trim()]
    if(own){c.save();c.translate(x,y);c.strokeStyle=ink;c.lineWidth=3.1;c.lineCap=c.lineJoin='round';c.stroke(new Path2D(own[1]));c.restore()}
    else c.fillText(q.text,x,y+(q.how==='^'?-14:q.how?8:0))
    x+=wide(q)}
}
let kept:C|undefined
export const drop=()=>{gone(kept);kept=undefined}
emptied(drop,'december')
export function letter(){
  if(kept)return kept.canvas
  const c=sheet(page.wide*pages,page.high);seed=1967
  for(let i=0;i<pages;i++){
    c.save();c.translate(i*page.wide,0);c.beginPath();c.rect(0,0,page.wide,page.high);c.clip()
    c.fillStyle='#f3e9d0';c.fillRect(0,0,page.wide,page.high)
    const old=c.createRadialGradient(420,546,300,420,546,720)
    old.addColorStop(0,'#d9bd8500');old.addColorStop(1,'#b98d5052');c.fillStyle=old;c.fillRect(0,0,page.wide,page.high)
    // Fibers.
    for(let k=0;k<420;k++){c.fillStyle=k%2?'#8f6c3a16':'#fffbe930';c.fillRect(between(0,840),between(0,1092),between(3,22),1)}
    if(i===0)writing(c,82,1040,[[352,'y^2 + y = x^3 − x^2'],[742,'a_p = p − N_p']])
    if(i===1)writing(c,82,1040,[[232,'q P(1 − q^n)^2 (1 − q^{11n})^2'],[652,'S a_n n^{−s}']])
    if(i===2)writing(c,82,440,[[202,'P(1 − a_p p^{−s} + p^{1−2s})^{−1}']])
    c.restore()
  }
  return (kept=c).canvas
}
