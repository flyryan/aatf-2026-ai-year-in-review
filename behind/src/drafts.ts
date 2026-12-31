import shots from '../data/drafts.json'

type Draft={file:string,sha:string,when:string,seen:string}
type Shot={id:string,title:string,text:string,at:number,clock:string,today?:boolean,notes:{after:number,when:string,text:string}[],drafts:Draft[]}
const repo='https://github.com/flyryan/aatf-2026-ai-year-in-review/commit/'
const day=(w:string)=>{const h=Number(w.slice(11,13));return `Dec ${Number(w.slice(8,10))}, ${h%12||12}:${w.slice(14,16)} ${h<12?'AM':'PM'}`}

// Every shot is a stack of its own old versions, the newest on top. The red line uncovers the one below.
export function drafts(){
  const box=document.getElementById('stacks')!
  box.append(...(shots as Shot[]).map(shot=>{
    const n=shot.drafts.length,name=(i:number)=>shot.today&&i===n-1?'Today':day(shot.drafts[i].when),el=document.createElement('article');el.className='stack'
    el.innerHTML=`<div class="tell"><h3>${shot.title}</h3><p>${shot.text}</p></div>
      <div class="pinned"><div class="glass">${shot.drafts.map((d,i)=>`<img src="./drafts/${d.file}" width="1280" height="720" alt="${i===n-1?'The shot today':'Draft '+(i+1)+' of '+n}: ${d.seen}" loading="lazy" decoding="async" draggable="false">`).join('')}<i class="cut"></i></div>
      <input type="range" min="0" max="${n-1}" step="0.01" value="${n-1}" aria-label="Versions of this shot, oldest to newest"></div>
      <div class="about"><ol>${shot.drafts.map((d,i)=>`<li><button type="button">${name(i)}</button></li>`).join('')}</ol><p class="seen" aria-live="polite"></p><p class="hand"></p></div>`
    const rail=el.querySelector('input')!,glass=el.querySelector<HTMLElement>('.glass')!,pictures=[...el.querySelectorAll('img')],cut=el.querySelector<HTMLElement>('.cut')!
    const buttons=[...el.querySelectorAll('button')],seen=el.querySelector('.seen')!,hand=el.querySelector('.hand')!
    let shown=-1,moving=0
    const show=()=>{
      const v=Number(rail.value),low=Math.min(n-1,Math.floor(v+1e-6)),part=v-low
      pictures.forEach((p,i)=>{p.style.visibility=i===low||i===low+1&&part>0?'visible':'hidden';p.style.clipPath=i===low+1?`inset(0 ${(1-part)*100}% 0 0)`:'none'})
      cut.style.left=part*100+'%';cut.style.opacity=part>.002&&part<.998?'1':'0'
      const k=Math.round(v);if(k===shown)return
      shown=k;const d=shot.drafts[k],note=shot.notes.find(m=>m.after===k)
      buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===k)))
      seen.innerHTML=`${d.seen}<br>${shot.today&&k===n-1?'':`<a href="${repo+d.sha}">The code change</a> &nbsp; `}${k===n-1?`<a href="https://2026.aatf.ai/#t=${shot.at}">See it at ${shot.clock}</a>`:''}`
      hand.textContent=note?`“${note.text}”`:'';if(note){const t=document.createElement('time');t.textContent=note.when;hand.append(t)}
      rail.setAttribute('aria-valuetext',`${name(k)}. ${d.seen}`)
    }
    const go=(to:number)=>{
      cancelAnimationFrame(moving)
      const from=Number(rail.value),began=performance.now(),long=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.min(1400,520*Math.abs(to-from))
      const run=(now:number)=>{const x=long?Math.min(1,(now-began)/long):1;rail.value=String(from+(to-from)*x*x*(3-2*x));show();if(x<1)moving=requestAnimationFrame(run)}
      moving=requestAnimationFrame(run)
    }
    rail.addEventListener('input',()=>{cancelAnimationFrame(moving);show()})
    rail.addEventListener('keydown',e=>{const by={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(by){e.preventDefault();go(Math.max(0,Math.min(n-1,Math.round(Number(rail.value))+by)))}})
    buttons.forEach((b,i)=>{b.onclick=()=>go(i)})
    let grip:{x:number,v:number}|undefined
    glass.addEventListener('pointerdown',e=>{cancelAnimationFrame(moving);grip={x:e.clientX,v:Number(rail.value)};glass.setPointerCapture(e.pointerId)})
    glass.addEventListener('pointermove',e=>{if(grip){rail.value=String(grip.v+(e.clientX-grip.x)/glass.clientWidth);show()}})
    const drop=()=>{if(grip){grip=undefined;go(Math.round(Number(rail.value)))}};glass.addEventListener('pointerup',drop);glass.addEventListener('pointercancel',drop)
    show();return el
  }))
}
