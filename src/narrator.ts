import {clocksAt} from './content/story.ts'
import { $, $$, icon, clock } from './ui.ts'
import { months, starts, duration } from './content/story.ts'
import { left } from './stage/director.ts'
import { type Frame } from './stage/frame.ts'
import { rainLevel } from './stage/portal.ts'
import { smooth,sprint } from './stage/math.ts'

const experiments:Record<string,string>={
  shake:'<button data-do="tap">'+icon('replay')+' Try a move</button>',
  tilt:'<label>Tilt the ramp <input id="tilt" aria-label="Tilt the ramp" type="range" min="-100" max="100" step="1" value="0"></label>',
  config:'<div class="segments" role="group" aria-label="Compare evaluation software"><button data-do="standard">Standard</button><button data-do="adapter">Provider adapter</button></div>',
  weather:'<label>Rain <input id="rain" aria-label="Rain intensity" type="range" min="0" max="100" step="1" value="0"></label>',
  race:'<button data-do="race">'+icon('replay')+' <span>Replay the clock</span></button>',
  check:'<button data-do="tap">'+icon('search')+' Inspect the task</button>'
}
const cues=(f:Frame)=>{
 const i=f.index,t=f.local
 if(i===3&&f.motion)return 'shake'
 if(i===6)return 'tilt'
 if(i===9&&t<15)return 'config'
 if(i===10&&t>=2.5&&t<14)return 'weather'
 if(i===11&&t>=clocksAt)return 'race'
 if(i===12&&t>=7&&t<11.75&&f.motion)return 'check'
 return ''
}
export class Narrator {
 host=$('#show')
 article=$('#caption')
 line=$('#line')
 heading=$('#headline')
 date=$('#dateline')
 control=$('#interaction')
 reveal=$('#reveal')
 scene=$('#cardMonth')
 time=$('.time')
 play=$('[data-do="play"]')
 slider=$<HTMLInputElement>('#seek input')
 scrub=$('#seek')
 current=$('.current')
 prior=''
 previousTime=-1
 activity='none'
 pause=''
 constructor(){
  this.slider.max=String(duration)
  $('#divisions').innerHTML=starts.slice(1).map(t=>'<i style="left:'+t/duration*100+'%"></i>').join('')
 }
 button(running:boolean){
  const state=running?'Pause':'Play'
  if(this.pause===state)return
  this.pause=state
  this.play.innerHTML=icon(running?'pause':'play')
  this.play.setAttribute('aria-label',state)
  this.play.title=state+' (Space)'
  document.body.classList.toggle('running',running)
 }
 draw(f:Frame,scrubbing:boolean,skip:boolean,three:boolean){
  const {page,index:i,beat,cue,time,motion,local,chapter,input}=f
  const active=page==='story'
  const k=[page,i,beat,three,motion].join('/')
  if(this.prior!==k){
    this.prior=k
    document.body.dataset.view=page
    document.body.classList.toggle('still',!motion)
    $('#story').hidden=$('#transport').hidden=!active
    $('#end').hidden=page!=='end'
    this.host.classList.toggle('flipped',active&&left(i))
    this.host.classList.toggle('paper',active&&(i===3||i===6))
    this.host.classList.toggle('land',active&&(i===1||i===10))
    this.host.classList.toggle('finale',i===13)
    this.host.classList.toggle('flight',i===11&&beat===1)
    this.host.style.setProperty('--accent',chapter.color)
    if(active){
      this.scene.textContent=months[i]
      this.host.dataset.month=chapter.key
      this.date.textContent=cue[1]
      this.heading.textContent=cue[2]
      this.article.dataset.long=String(cue[2].length>19)
      this.line.textContent=cue[3]
      this.current.innerHTML='<b>'+months[i]+'</b>'+icon('arrow')
      this.current.setAttribute('aria-label',months[i]+' · Choose chapter')
      this.current.title=chapter.name
      this.article.getAnimations({subtree:true}).forEach(a=>a.cancel())
      if(motion&&f.moving&&!scrubbing&&!skip&&f.elapsed<.45){
        for(const [j,el] of [this.date,this.heading,this.line].entries())
          el.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:460,delay:(i!==0&&i!==13&&beat===0?490:0)+j*47,easing:'cubic-bezier(.15,.83,.26,1)',fill:'backwards'})
      }
    }
  }
  if(!active)return
  const type=three||i===10?cues(f):i===9&&local<15?'config':i===11&&local>=clocksAt?'race':''
  if(this.activity!==type){
    const focus=this.control.contains(document.activeElement)
    this.control.innerHTML=experiments[type]||''
    this.activity=type
    if(focus)this.play.focus({preventScroll:true})
  }
  if(type==='race'){
    const label=$('span',this.control)
    const text=local===clocksAt&&!f.moving?'Run the clock':'Replay the clock'
    if(label.textContent!==text)label.textContent=text
  }
  if(type==='config'){
    const alternate=input.adaptor??local>=7
    for(const el of $$('[data-do]',this.control)){
       const pressed=String(alternate===(el.dataset.do==='adapter'))
       if(pressed!==el.getAttribute('aria-pressed'))el.setAttribute('aria-pressed',pressed)
    }
  }
  if(type==='weather'&&input.rain===null)$<HTMLInputElement>('#rain').value=String(Math.round(rainLevel(f)*100))
  if(type==='tilt')$<HTMLInputElement>('#tilt').value=String(Math.round((input.tilt??0)*100))
  if(i===13){
     $('#copy').style.opacity=motion?String((1-smooth(3.1,3.95,local)+smooth(5.62,6.3,local))*(1-smooth(10.05,11.37,local))):'1'
  }else if(i===11&&motion&&local<clocksAt){
    $('#copy').style.opacity=String(1-smooth(5.31,6.17,local)+smooth(6.8,7.65,local)-smooth(10.95,11.62,local))
  }else $('#copy').style.opacity='1'
  this.chapterCut(f,skip||scrubbing)
  if(this.previousTime!==Math.floor(time)||scrubbing){
     this.time.innerHTML=clock(time)+'<span class="total"> / '+clock(duration)+'</span>'
     this.slider.setAttribute('aria-valuetext',months[i]+' · '+clock(time)+' of '+clock(duration))
     this.previousTime=Math.floor(time)
  }
  this.scrub.style.setProperty('--at',time/duration*100+'%')
  if(!scrubbing)this.slider.value=String(time)
 }
 private chapterCut(f:Frame,skip:boolean){
    const {motion,moving,chapter,local,index}=f
    const until=chapter.length-local
    const transit=motion&&moving&&!skip&&((until<.29&&index<12)||(local<.985&&index>0&&index<=12))
    this.reveal.style.visibility=transit?'visible':'hidden'
    if(!transit)return
    const t=until<.29?-until:local
    const n=until<.29?index+1:index
    const x=t<0?1-sprint(1+t/.29):-sprint((t-.41)/.58)
    this.reveal.style.clipPath='polygon('+[-22,125,106,-41].map((a,j)=>(a+155*x)+'% '+(j<2?'0':'100%')).join(',')+')'
    this.reveal.style.setProperty('--wipe',['#d62939','#16345a','#bf252f','#114955'][n%4])
    if(this.scene.textContent!==months[n])this.scene.textContent=months[n]
    this.scene.style.transform='translateX('+((.35-t)*12)+'vw) skew(-11deg) rotate(-4deg) scale('+(1+t*.11)+')'
 }
}
