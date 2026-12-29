import recordings from './recordings.json' with {type:'json'}

// The complete credits: what, who, and where the screen gives less than this page
// does, its short form (names/roll.ts). The wording for the voices is part of their
// licence: makers, year, licence with its link, where it comes from and what we changed.
const plain=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
const out=(href:string,text:string)=>`<a target="_blank" rel="noopener noreferrer" href="${plain(href)}">${plain(text)}</a>`
export const news='https://news.aatf.ai/'
const zero=out('https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0'),open=out('https://openfontlicense.org/','SIL Open Font License 1.1')
const people=new Set((recordings as string[][]).map(r=>r[1])).size
export const field=['Field recordings',`${recordings.length} recordings by ${people} people on ${out('https://freesound.org/','Freesound')} and ${out('https://bigsoundbank.com/','BigSoundBank')}, all ${zero}.`] as const
const gotham='Gotham by '+out('https://www.typography.com/','Hoefler&Co.'),three=out('https://threejs.org/','three.js'),mit=out('https://github.com/mrdoob/three.js/blob/r182/LICENSE','MIT License')
const faces=[['https://github.com/weiweihuanghuang/Work-Sans','Work Sans'],['https://github.com/JetBrains/JetBrainsMono','JetBrains Mono'],['https://github.com/productiontype/Newsreader','Newsreader'],['https://github.com/googlefonts/caveat','Caveat'],['https://github.com/googlefonts/AntonFont','Anton']].map(([a,b])=>out(a,b)).join(', ')+' and '+out('https://github.com/jpt/barlow','Barlow Condensed')
export const rows:readonly (readonly [what:string,who:string,short?:string])[]=[
  ['Every story',out(news,'AI News Daily, news.aatf.ai')],
  ['Idea, choice of stories, direction, final word','Ryan Duff'],
  ['Film, code, animation and score','GPT-6.3 Astra by OpenAI, from the opening through December’s first full cut. Claude Opus 5.6 by Anthropic from December 22 on, including June’s railway yard, six longer December stories, the landing and the credits.'],
  ['Sound design, Foley and score remastering','GPT-6.3 Astra with OpenAI Sound.'],
  ['“The City That Answered”','GPT-6.3 Astra, given six hours to make it on its own.'],
  ['“Fourteen Lines”','Claude Opus 5.6, given six hours to make it on its own.'],
  ['Paintings','Nano Banana 3 by Google. June’s railway yard: GPT Image 2.5 by OpenAI.'],
  ['Motion studies','Seedance 2.5 and 2.6 by ByteDance.'],
  ['Camera plans, windmill mechanism, whale',out('https://www.blender.org/','Blender')],
  ['Choir voices',`${out('https://doi.org/10.5281/zenodo.1442513','VocalSet: A Singing Voice Dataset')} by Wilkins, Seetharaman, Wahl and Pardo (2018), licensed under ${out('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}, via ${out('https://github.com/thepok/epic-choir','Epic Choir')} by thepok, licensed under CC BY 4.0. Modified: retuned, layered, sequenced and mixed for this film. The makers of VocalSet do not endorse it.`],
  ['Orchestra and solo violin',`${out('https://github.com/sgossner/VSCO-2-CE','Versilian Studios Chamber Orchestra 2, Community Edition')}, ${zero}.`],
  ['Drums',`${out('https://github.com/sfzinstruments/karoryfer.big-rusty-drums','Karoryfer Big Rusty Drums')}, ${zero}.`],
  ['Humpback whales',`Recorded off American Samoa by ${out('https://www.pmel.noaa.gov/acoustics/multimedia.html','NOAA’s Pacific Marine Environmental Laboratory')} and in Glacier Bay by the ${out('https://www.nps.gov/glba/learn/nature/soundclips.htm','National Park Service')}. Retimed and layered.`],
  ['Whale plate',`${out('https://commons.wikimedia.org/wiki/File%3AThe_marine_mammals_of_the_north-western_coast_of_North_America_%28Plate_VII%29_BHL16226136.jpg','Charles Melville Scammon, The Marine Mammals of the North-western Coast of North America, plate VII')}, 1874. Public domain, scanned by the Biodiversity Heritage Library, via Wikimedia Commons.`],
  ['Land on June’s globe',`${out('https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/','Natural Earth, 1:110m land')}. Public domain.`],
  ['Interview with Terence Tao',`${out('https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s','Numberphile')}, October 15, 2026.`],
  ['Notification sound',out('https://www.youtube.com/watch?v=b8HbliNN3Gw','Sound Wala, Twitter Notifications')],
  ['Spoken lines in October',`${out('https://huggingface.co/hexgrad/Kokoro-82M','Kokoro-82M')}, Apache License 2.0, and ${out('https://github.com/espeak-ng/espeak-ng','eSpeak NG')}.`],
  ['Handwriting in the paper town','<span data-writers>Quotations from 133 works, in 51 handwriting typefaces.</span>'],
  ['Typefaces',`${gotham} Under the ${open}: ${faces}.`,`${gotham}, ${faces}`],
  // The years are those in the notice of the version we ship.
  ['Drawn with',`${three}. Copyright © 2010–2025 three.js authors, ${mit}.`,`${three}, ${mit}`]
]
export const credits=`
<section class="full" id="credits" aria-labelledby="fullCredits">
<h3 id="fullCredits">Credits</h3>
<dl>${rows.map(([what,who])=>`<dt>${what}</dt><dd>${who}</dd>`).join('')}
<dt>${field[0]}</dt><dd>${field[1]}
<details><summary>All ${recordings.length} recordings</summary><ul>${(recordings as string[][]).map(([title,who,url])=>`<li>${out(url,title)} by ${plain(who)}</li>`).join('')}</ul></details></dd></dl>
</section>`

// Every writer and every typeface of the paper town. The film's own page names
// them at the story itself, so there a link leads to it. Elsewhere the list
// opens here, and is fetched only then.
export function writers(notes:HTMLElement){
  const line=notes.querySelector('[data-writers]')
  if(!line)return
  if(document.getElementById('story-opus')){line.insertAdjacentHTML('beforeend',' <a href="#story-opus">All of them, at the story</a>');return}
  const more=document.createElement('details');more.innerHTML='<summary>All works and typefaces</summary>'
  line.after(more)
  more.addEventListener('toggle',async()=>{
    if(!more.open||more.dataset.full)return
    more.dataset.full='yes'
    try{
      const all=(await import('./writers.json')).default as {writers:string[][],fonts:string[][]}
      const list=(items:string[])=>`<ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul>`
      more.insertAdjacentHTML('beforeend',list(all.writers.map(([who,work,year,url])=>out(url,`${who}, ${work}, ${year}`)))+list(all.fonts.map(([name,right,licence,url])=>`${out(url,name)}. ${plain(right)}. ${plain(licence)}.`)))
    }catch{delete more.dataset.full;more.open=false}
  })
}
