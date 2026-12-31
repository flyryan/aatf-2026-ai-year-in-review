import history from '../data/history.json'

type Row=[sha:string,when:string,mask:number,subject:string]
const rows=history.rows as Row[],columns=history.columns
const repo='https://github.com/flyryan/aatf-2026-ai-year-in-review/commit/'
// What the film lasted at the end of these days. The making-of counts them the same way.
const lengths:Record<string,string>={'2026-12-17':'8:18','2026-12-18':'11:13','2026-12-19':'18:38','2026-12-20':'20:04','2026-12-21':'26:12','2026-12-22':'31:08','2026-12-23':'36:04','2026-12-30':'39:32'}
const lens=64
const day=(when:string)=>'Dec '+Number(when.slice(8,10))
const clock=(when:string)=>{const h=Number(when.slice(11,13));return (h%12||12)+':'+when.slice(14,16)+(h<12?' AM':' PM')}

// Finished frames, pinned where the sheet is empty and tied to the change that first built the scene.
const pins=[
  {shot:'rally',row:'Complete the first April cut',from:4,at:6,up:32,time:262.3,name:'April’s rally'},
  {shot:'train',row:'Follow the July train',from:7,at:9,up:30,time:535,name:'July’s train'},
  {shot:'emissary',row:'Dive through the tumbler',from:9,at:11,up:30,time:751.6,name:'September’s fireflies'},
  {shot:'stacks',row:'Raise all 722',from:10,at:12,up:30,time:941.1,name:'October’s papers'},
  {shot:'cathedral',row:'Illuminate one star',from:11,at:6,up:20,time:1423,name:'November’s cathedral'},
  {shot:'whale',row:'Assemble the Astra flight',from:13,at:8,up:24,time:1691.4,name:'Astra’s whale'},
  {shot:'town',row:'Draw Fourteen Lines',from:14,at:2,up:16,time:1824.6,name:'Claude’s town'},
].map(p=>({...p,i:rows.findIndex(r=>r[3].startsWith(p.row))})).filter(p=>p.i>=0)

export function days(){
  const sheet=document.getElementById('sheet')!,canvas=document.getElementById('marks') as HTMLCanvasElement,strip=document.getElementById('lens') as HTMLAnchorElement
  const c=canvas.getContext('2d')!,view=canvas.parentElement!,time=strip.querySelector('time')!,ticks=strip.querySelector('i')!,text=strip.querySelector('span')!
  const ink=getComputedStyle(document.documentElement),colour=(n:string)=>ink.getPropertyValue(n).trim()
  let head=34,wide=0,tall=0,margin=0,step=0,ratio=1,at=-1,pointer:number|undefined,queued=false
  const starts=rows.flatMap((r,i)=>i&&rows[i-1][1].slice(0,10)===r[1].slice(0,10)?[]:[i])
  sheet.setAttribute('aria-valuemax',String(rows.length))
  const cards=pins.map(p=>{
    const a=document.createElement('a');a.className='pin';a.href='https://2026.aatf.ai/#t='+p.time
    a.innerHTML=`<img src="./pictures/${p.shot}.webp" width="1280" height="720" alt="" loading="lazy" decoding="async"><span>${p.name}</span>`
    view.insertBefore(a,strip);return a
  })
  function size(){
    wide=view.clientWidth;tall=view.clientHeight;ratio=Math.min(devicePixelRatio||1,2)
    margin=wide<700?62:112;step=wide<700?2.2:2.6;head=(wide-margin)/columns.length<44?50:34
    canvas.width=Math.round(wide*ratio);canvas.height=Math.round(tall*ratio)
    sheet.style.height=rows.length*step+lens+head+tall*.5+'px';sheet.style.setProperty('--margin',margin+'px');ask()
  }
  const ask=()=>{if(!queued){queued=true;requestAnimationFrame(draw)}}
  // Rows above the lens keep their place, the ones below make room for it.
  function draw(){
    queued=false
    const box=sheet.getBoundingClientRect(),top=55,off=Math.max(0,top-box.top)
    if(box.top>innerHeight||box.bottom<0)return
    const reach=Math.max(1,sheet.offsetHeight-tall),y=pointer??head+(tall-head-lens)*Math.min(1,off/reach*1.15)
    const row=Math.max(0,Math.min(rows.length-1,Math.round((off+y-head-lens/2)/step)))
    const place=(i:number)=>head+i*step-off+(i>row?lens-step:0),cell=(wide-margin)/columns.length
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,wide,tall)
    const from=Math.max(0,Math.floor((off-head-lens)/step)),to=Math.min(rows.length,Math.ceil((off+tall)/step))
    c.fillStyle=colour('--faint')
    for(let i=Math.ceil(from/12)*12;i<to;i+=12)c.fillRect(margin,place(i),wide-margin,.5)
    c.fillStyle=colour('--rule')
    for(let k=0;k<=columns.length;k++)c.fillRect(Math.min(wide-1,margin+k*cell),0,1,Math.min(tall,place(rows.length-1)+step))
    c.fillStyle=colour('--ink')
    for(let i=from;i<to;i++){
      if(i===row)continue
      const [,,mask]=rows[i],top=place(i)
      for(let k=0;k<columns.length;k++)if(mask>>k&1)c.fillRect(margin+k*cell+cell*.16,top,cell*.68,step*.72)
    }
    for(const i of starts){
      const top=place(i);if(top<-60||top>tall)continue
      c.fillStyle=colour('--rule');c.fillRect(0,top-1,wide,1.5);c.fillStyle=colour('--ink')
      c.textBaseline='top';c.textAlign='left';c.font=`800 ${wide<700?17:22}px Cond`;c.fillText(day(rows[i][1]),2,top+6)
      const long=lengths[rows[i][1].slice(0,10)]
      if(long){c.font=`500 ${wide<700?12:14}px Work`;c.fillStyle=colour('--soft');c.fillText(wide<700?long:long+' of film',2,top+(wide<700?25:31))}
    }
    if(cell>=50)pins.forEach((p,k)=>{
      const card=cards[k],left=margin+p.at*cell+8,across=4*cell-16,high=across*.5625+58,top=place(p.i)-p.up*step,show=top>-high&&top<tall
      card.style.visibility=show?'visible':'hidden'
      if(!show)return
      card.style.width=across+'px';card.style.transform=`translate(${left}px,${top}px)`
      // The red pencil: a ring around the mark, and a line to the frame.
      const x=margin+(p.from+.5)*cell,y=place(p.i)+step*.4,right=p.at>p.from,end=right?left:left+across,y1=Math.max(top+20,Math.min(top+high-20,y+14))
      c.strokeStyle=colour('--red');c.lineWidth=2.2;c.lineCap='round'
      c.beginPath();c.ellipse(x,y,cell*.46,7,-.05,.3,6.7);c.stroke()
      const from=x+(right?1:-1)*cell*.46
      c.beginPath();c.moveTo(from,y+1);c.quadraticCurveTo((from+end)/2,y-9,end,y1);c.stroke()
    })
    c.fillStyle=colour('--paper');c.fillRect(0,0,wide,head);c.fillStyle=colour('--rule');c.fillRect(0,head-1.5,wide,1.5)
    c.fillStyle=colour('--ink');c.textBaseline='middle';c.textAlign='center'
    const small=cell<44;c.font=`800 ${small?11:15}px Cond`
    columns.forEach((n,k)=>{const x=margin+(k+.5)*cell
      if(small){c.save();c.translate(x,head-4);c.rotate(-Math.PI/2);c.textAlign='left';c.fillText(n,0,0);c.restore()}else c.fillText(n,x,head/2)})
    strip.style.transform=`translateY(${place(row)}px)`
    if(row!==at){
      at=row;const [sha,when,,subject]=rows[row]
      time.replaceChildren(day(when),document.createElement('br'),clock(when));text.textContent=subject;strip.href=repo+sha
      ticks.replaceChildren(...columns.flatMap((_,k)=>{if(!(rows[row][2]>>k&1))return [];const b=document.createElement('b');b.style.left=(k+.16)/columns.length*100+'%';b.style.width=.68/columns.length*100+'%';return b}))
      sheet.setAttribute('aria-valuenow',String(row+1));sheet.setAttribute('aria-valuetext',`${day(when)}, ${clock(when)}: ${subject}`)
    }
  }
  new ResizeObserver(size).observe(view);addEventListener('scroll',ask,{passive:true});document.fonts.ready.then(ask)
  view.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!strip.matches(':active')){pointer=Math.max(head+lens/2,e.clientY-view.getBoundingClientRect().top);ask()}})
  view.addEventListener('pointerleave',()=>{pointer=undefined;ask()})
  sheet.addEventListener('keydown',e=>{
    const by={ArrowDown:1,ArrowUp:-1,PageDown:40,PageUp:-40}[e.key]
    if(by){e.preventDefault();scrollBy({top:by*step,behavior:'instant'})}
    else if(e.key==='Enter'&&e.target===sheet)strip.click()
  })
}
