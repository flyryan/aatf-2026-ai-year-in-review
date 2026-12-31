// The lead sheet of "The City That Answered", read from the file the film was scored from.
import abc from '../../art/astra/City.abc?raw'
import mix from '../../public/astra/score.m4a?url'

type Note={at:number,long:number,pitch:number}
export type Passage={bar:number,text:string,line:string}
// One bar is eight eighths, 1.6 seconds at 150 beats a minute.
export const barTime=1.6
export function read(source:string){
  const notes:Note[]=[],passages:Passage[]=[],scale:Record<string,number>={C:1,D:2,E:4,F:6,G:7,A:9,B:11}
  let at=0,tied=false
  for(const line of source.split('\n')){
    const say=/^% (\d+)\. (.+)$/.exec(line)
    if(say){passages.push({bar:Number(say[1]),text:say[2],line:''});continue}
    if(!line.startsWith('"'))continue
    const now=passages[passages.length-1];now.line+=(now.line?'\n':'')+line
    for(const [,name,octave,long,tie] of line.replace(/"[^"]*"/g,'').matchAll(/([A-Ga-gz])([,']*)(\d*)(-?)/g)){
      const length=Number(long||1)
      if(name!=='z'){
        const pitch=scale[name.toUpperCase()]+(name===name.toUpperCase()?60:72)+[...octave].reduce((s,o)=>s+(o===','?-12:12),0)
        const last=notes[notes.length-1]
        if(tied&&last.pitch===pitch&&last.at+last.long===at)last.long+=length
        else notes.push({at,long:length,pitch})
      }
      tied=tie==='-';at+=length
    }
  }
  return {notes,passages,bars:at/8}
}

export function score(){
  const box=document.getElementById('roll')!,canvas=box.querySelector('canvas')!,c=canvas.getContext('2d')!,button=document.getElementById('play') as HTMLButtonElement
  const list=document.getElementById('passages')!,raw=document.getElementById('abc')!
  const {notes,passages,bars}=read(abc),audio=new Audio();audio.preload='none';audio.src=mix
  raw.textContent=abc.trim()
  const low=Math.min(...notes.map(n=>n.pitch))-2,high=Math.max(...notes.map(n=>n.pitch))+2
  const css=getComputedStyle(document.documentElement),colour=(n:string)=>css.getPropertyValue(n).trim()
  let wide=0,tall=0,ratio=1,now=-1
  const items=passages.map(p=>{
    const li=document.createElement('li'),go=document.createElement('button')
    go.type='button';go.innerHTML=`<span>Bar ${p.bar+1}</span>`;go.append(p.text)
    go.onclick=()=>{jump(p.bar*barTime);start()};li.append(go);list.append(li);return go
  })
  const end=bars*barTime,seen=()=>Math.min(bars,Math.max(12,Math.floor(wide/36)))
  function draw(){
    const t=audio.currentTime,span=seen(),bar=wide/span,first=Math.max(0,Math.min(bars-span,t/barTime-span*.35)),x=(e:number)=>(e/8-first)*bar,y=(p:number)=>tall-(p-low)/(high-low)*tall
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,wide,tall)
    c.fillStyle=colour('--faint');for(let p=low;p<=high;p+=2)c.fillRect(0,y(p),wide,.5)
    c.fillStyle=colour('--rule');for(let b=0;b<=bars;b++)c.fillRect(x(b*8),0,b%4?1:2,tall)
    const thick=Math.max(5,tall/(high-low)*.8),head=t/barTime*8
    for(const n of notes){
      const on=head>=n.at&&head<n.at+n.long&&!audio.paused
      c.fillStyle=on?colour('--red'):colour('--ink');c.fillRect(x(n.at)+1,y(n.pitch)-thick/2,n.long/8*bar-2.5,thick)
    }
    c.fillStyle=colour('--red');c.fillRect(Math.max(0,x(head)-1),0,2.5,tall)
    let i=passages.length-1;while(i>0&&passages[i].bar*barTime>t+.02)i--
    if(i!==now){now=i;items.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)))}
    box.setAttribute('aria-valuenow',String(Math.min(bars,Math.floor(t/barTime)+1)));box.setAttribute('aria-valuetext',`Bar ${Math.min(bars,Math.floor(t/barTime)+1)}. ${passages[i].text}`)
    if(!audio.paused)requestAnimationFrame(draw)
  }
  const jump=(t:number)=>{audio.currentTime=Math.max(0,Math.min(end-.05,t));draw()}
  const start=()=>audio.play().catch(()=>{button.textContent='The sound didn’t load. Try again'})
  button.onclick=()=>audio.paused?void start():audio.pause()
  audio.onplay=()=>{button.textContent='Pause';requestAnimationFrame(draw)};audio.onpause=audio.onended=()=>{button.textContent='Play the score';draw()};audio.onseeked=draw
  box.addEventListener('click',e=>{const span=seen(),first=Math.max(0,Math.min(bars-span,audio.currentTime/barTime-span*.35));jump((first+(e.clientX-box.getBoundingClientRect().left)/wide*span)*barTime)})
  box.addEventListener('keydown',e=>{const by={ArrowRight:1,ArrowLeft:-1}[e.key];if(by){e.preventDefault();jump(audio.currentTime+by*barTime)}else if(e.key===' '){e.preventDefault();button.click()}})
  box.setAttribute('aria-valuemax',String(bars))
  new ResizeObserver(()=>{wide=box.clientWidth;tall=box.clientHeight;ratio=Math.min(devicePixelRatio||1,2);canvas.width=wide*ratio;canvas.height=tall*ratio;draw()}).observe(box)
}
