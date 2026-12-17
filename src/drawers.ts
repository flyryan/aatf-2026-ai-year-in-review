import { $, $$, clock, esc, icon, pad, thumb } from './ui.ts'
import { months, starts, chapters, labels, sources, archive, days, covered, lastDate, total, formatDate, reportURL } from './content/story.ts'

export type Panel='about'|'transcript'|'sources'|'archive'|'chapters'|'options'
export const titles:Record<Panel,string>={about:'About this review',transcript:'Read the story',sources:'Sources',archive:'Daily archive',chapters:'Chapters',options:'Playback'}
export type Preferences={rate:number,motion:boolean,sound:boolean,manual:boolean}
const anchor=(url:string,text:string,cls='')=>'<a href="'+esc(url)+'" class="'+cls+'" target="_blank" rel="noopener noreferrer">'+esc(text)+icon('out')+'</a>'
const action=(id:Panel)=>'<button data-do="'+id+'">'+titles[id]+icon('arrow')+'</button>'
const cover=(index:number)=>'<span aria-hidden="true" class="thumb" style="'+thumb(index,archive.col,archive.rows)+'"></span>'
const tile=(key:string)=>cover(days.findIndex(d=>d.date===key))
const byDay=(day:typeof days[number],i:number)=>'<a class="issue" href="'+reportURL(day.report)+'" target="_blank" rel="noopener noreferrer">'+cover(i)+'<span class="dayText"><b>'+formatDate(day.date,true)+'</b><span>'+esc(day.topics[0])+'</span></span>'+icon('out')+'</a>'
const topicTerms=days.map(d=>[d.date,formatDate(d.date),...d.topics].join(' ').toLocaleLowerCase())
function sourceList(i:number){
  const ch=chapters[i]
  return '<div class="listSources">'+ch.links.map(k=>'<div>'+anchor(sources[k].source,labels[k])+anchor(sources[k].link,'AI News Daily · '+formatDate(sources[k].report,true),'minor')+'</div>').join('')+'</div>'
}
function details(i:number){
 const ch=chapters[i]
 const dates=ch.other?.map(key=>'2026-'+key)||[ch.cover]
 return '<p class="kicker">'+months[i]+'</p><h3>'+ch.name+'</h3><p>'+ch.note+'</p>'+sourceList(i)+'<h4>'+(dates.length===1?'From the archive':'Also that month')+'</h4>'+dates.map(d=>{const id=days.findIndex(day=>day.date===d);return byDay(days[id],id)}).join('')+'<div class="navPanel">'+action('archive')+action('transcript')+'</div>'
}
function contents(active:number){
 return '<div class="contents">'+chapters.map((ch,i)=>'<button data-do="jump" data-ch="'+i+'" '+(i===active?'aria-current="true"':'')+'>'+tile(ch.cover)+'<span><b>'+months[i]+'</b><span>'+ch.name+'</span></span><time>'+clock(starts[i])+'</time></button>').join('')+'</div><div class="navPanel">'+action('transcript')+action('archive')+action('about')+'</div>'
}
function settings(prefs:Preferences){
 const pick=(id:string,label:string,set:boolean,sub:string)=>'<button class="switch" data-do="'+id+'" role="switch" aria-label="'+label+'" aria-checked="'+set+'"><span><b>'+label+'</b><small>'+sub+'</small></span><span class="toggle"></span></button>'
 return '<h4>Speed</h4><div class="speeds">'+[.75,1,1.25,1.5].map(speed=>'<button data-do="rate" data-rate="'+speed+'" aria-pressed="'+(speed===prefs.rate)+'">'+speed+'×</button>').join('')+'</div>'+
 pick('sound','Sound',prefs.sound,'Music and sound effects')+
 pick('manual','Pause between chapters',prefs.manual,'Select Play to begin the next chapter.')+
 pick('motion','Reduce motion',!prefs.motion,'Keep the story and replace camera moves with stills.')+
 '<div class="navPanel">'+action('transcript')+action('about')+'</div>'
}
function about(){
 return '<p class="kicker">AI Acceleration Task Force</p><h3>AATF’s 2026 AI Year in Review</h3><p>Skunky hosts this interactive edition of '+anchor('https://news.aatf.ai/','AI News Daily')+'. This early cut follows a selection of stories from January through December.</p>'+
 '<h4>How we counted</h4><p>The archive spans January 1 through '+lastDate+', 2026. Its '+covered+' daily reports list '+total.toLocaleString('en-US')+' items, including repeated coverage. Each report covers the previous day in US Eastern time. The dates on screen mark announcements or research reports.</p>'+
 '<h4>What you see and hear</h4><p>The AATF team’s daily covers appear throughout. The new Skunky illustrations were made with Nano Banana 3. The browser draws the moving sets and synthesizes the score. The scenes illustrate published work. No live AI model, microphone, or camera is involved.</p>'+
 '<h4>Controls</h4><p>Use Space to pause or play. Left and right jump between chapters. Press M for sound, S for sources, and F for fullscreen. Escape closes a panel.</p>'+
 '<div class="navPanel">'+action('transcript')+action('archive')+action('options')+'</div>'
}
function transcript(){
 return '<p>Follow each chapter at your own pace. The links below each passage open the original announcement and its coverage.</p>'+chapters.map((chapter,i)=>
 '<section class="transcript" id="text-'+i+'"><button data-do="jump" data-ch="'+i+'">'+icon('play')+months[i]+' · '+clock(starts[i])+'</button><h3>'+chapter.name+'</h3>'+
 chapter.cues.map(([,date,title,line])=>'<p><em>'+esc(date)+'</em> <b>'+esc(title)+'</b> '+esc(line)+'</p>').join('')+
 '<details><summary>Context and sources</summary><p>'+chapter.note+'</p>'+sourceList(i)+'</details></section>'
 ).join('')
}
function searchPanel(){
 return '<div class="find"><label>'+icon('search')+'<input type="search" id="filter" aria-label="Search dates and topics" placeholder="Search dates and topics"></label><select id="monthFilter" aria-label="Month"><option value="">All months</option>'+months.slice(1,13).map((m,i)=>'<option value="'+pad(i+1)+'">'+m+'</option>').join('')+'</select></div><p id="result" role="status"></p><div id="days"></div>'
}
function filter(){
 const month=$<HTMLSelectElement>('#monthFilter').value
 const keywords=$<HTMLInputElement>('#filter').value.toLocaleLowerCase().trim().split(/\s+/)
 const results=days.map((day,i)=>i).filter(i=>(month===''||days[i].date.slice(5,7)===month)&&keywords.every(word=>topicTerms[i].includes(word)))
 $('#result').textContent=results.length+(results.length===1?' day':' days')+' · Coverage through '+lastDate
 $('#days').innerHTML=results.length?results.map(i=>byDay(days[i],i)).join(''):'<p>No matching days. Try a different topic or month.</p>'
}
export class Drawer {
 el=$<HTMLDialogElement>('#drawer')
 panel=$('#panel')
 show(id:Panel,index:number,prefs:Preferences){
   const wasOpen=this.el.open
   this.el.dataset.panel=id
   $('#dialogTitle').textContent=titles[id]
   this.panel.innerHTML=id==='archive'?searchPanel():id==='chapters'?contents(index):id==='sources'?details(Math.max(0,index)):
                id==='options'?settings(prefs):id==='transcript'?transcript():about()
   if(!wasOpen)this.el.showModal()
   this.el.scrollTop=0
   this.panel.scrollTop=0
   if(id==='archive'){
     $('#filter').oninput=filter;$('#monthFilter').onchange=filter
     filter()
   }
   if(id==='chapters')$('.contents [aria-current]')?.scrollIntoView({block:'nearest'})
   if(id==='transcript'&&index>0)$('#text-'+index).scrollIntoView({block:'start'})
   $('[data-do=close]').focus({preventScroll:true})
 }
}
