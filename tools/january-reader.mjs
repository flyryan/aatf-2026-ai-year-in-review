// Render public notes for completed chapters from the dated AATF records.
// The source template also works on its own as the standalone January player.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const {records}=JSON.parse(readFileSync('research/2026-catalog.json','utf8'))
const primary={
  atlas:'World Labs’ camera demonstrations',worlds2:'Runway’s GWM Worlds 2 preview',w60:'NVIDIA’s acquisition announcement',
  m78:'ARC Prize’s test results and costs',s46:'Anthropic’s Lean project',s47:'OpenAI’s account of the search',
  w62:'TechCrunch’s interview with Pocket FM',w63:'Dario Amodei’s proposal','rnd-index':'Anthropic’s R&D measurements',
  c3:'OpenAI’s September 25 disclosure',s49:'OpenAI’s announcement',gpqa:'Epoch AI’s price comparison',
  pandoc:'Microsoft Research’s Agensh paper',enzyme:'Anthropic’s research report','hf-council':'UN Security Council transcript',
  medicare:'Australian government review',homebody:'Stanford and Caltech’s HomeBody demonstration',
  accord:'White House accord and signatures','sol-science':'OpenAI’s GPT-6.1 Sol results',m81:'Google’s Gemini 4 Argon announcement',
  m82:'Anthropic’s September release notes',s44:'Google’s methane maps',s45:'Google’s account of the fly atlas',
  astra:'OpenAI’s GPT-6 Astra launch',s48:'Beatriz Yankelevich’s experiment',w61:'Mistral’s funding announcement',
  c1:'Suno’s v6 release',m83:'DeepSeek’s release notes',c2:'Apple’s September software release',m84:'Google’s Gemini Live release',
  m79:'Anthropic’s Cowork update',w64:'OpenAI’s disclosure framework',global9:'Apollo Restore study',m85:'Qwen’s image editing release',
  w66:'British Columbia’s statement',w65:'California’s disclosure laws',m87:'OpenAI’s GPT-6 Sol and Luna launch',
  m86:'Anthropic’s Opus 5.5 pricing',c4:'Xiaomi’s model card',w67:'The Guardian’s reporting from Tarluvada',
  'trend-nv':'TrendAI’s announcement',m80:'OpenAI’s DevDay recap','agent-hours':'OpenAI’s agent usage data',
  sonnet55:'Anthropic’s Sonnet 5.5 results',invideo:'OpenAI’s account of the edits','daybreak-access':'OpenAI’s Daybreak pledge',
  'math-letter':'Mathematicians’ declaration','astra-risk':'OpenAI’s risk assessment',
  's41':'Google DeepMind’s forecast tests',
  'asana':'Asana’s engineering team',
  's42':'Anthropic’s proof and verification',
  'global8':'Google’s sign language demonstration',
  'b16':'Stanford’s payroll study',
  'training-pause':'OpenAI’s August 18 account',
  s39:'OpenAI’s ten results',m72:'LTX’s August 11 release notes',w53:'Anthropic’s watermarking plan',
  'avo':'NVIDIA’s AVO results',
  'race':'Official race results',
  'jalapeno':'OpenAI’s InferenceX measurements',
  'hf-inquiry':'METR and Redwood Research',
  'sight':'University College London Hospitals',
  restore:'Anthropic’s July 1 notice',w45:'Cloudflare’s publisher controls',w46:'Microsoft’s plan',workspace:'Anthropic’s study',
  m63:'Meta’s Muse release',m58:'OpenAI’s GPT-Live demo',robostral:'Mistral’s navigation tests',m59:'ChatGPT release notes',
  s34:'MIT’s boat experiment',b9:'Ollama’s developer figures',s33:'AtCoder’s results',w47:'SK hynix listing notice',
  w48:'New York’s permit rules',global6:'China’s rules for AI companion services',m64:'Thinking Machines’ release',
  global7:'Lenovo’s World Cup report','hf-response':'Hugging Face’s investigation',m60:'Moonshot’s July 16 preview',
  s35:'Terence Tao’s account',m66:'Google’s Flash announcement',w49:'OpenAI’s account of the breach',
  s36:'Google’s quantum memory experiment',w50:'The Guardian’s reporting',s37:'OpenAI’s US rollout',m61:'Anthropic’s Opus 5 release',
  'trend-opus':'TrendAI’s plans for Opus 5',b10:'Kimi K3 model card and license',b11:'OpenAI’s analysis of work tasks',
  'open-secure':'Founding members and goals',b12:'MCP protocol update',pacing:'The open letter and its signers',
  'sol-kernels':'OpenAI’s GPU cost comparison',lyria35:'Google’s Lyria 3.5 release',m62:'OpenAI’s ARC-AGI-3 results',
  'claude-incidents':'Anthropic’s investigation',w51:'European Commission announcement',m65:'Google DeepMind’s robot trials',
  s38:'Google’s Science One paper', 'luna-price':'OpenAI’s price announcement',m67:'DeepSeek’s change log',
  w37:'Anthropic’s filing announcement',copilot:'GitHub’s billing guide',m52:'MiniMax’s model release',s28:'NVIDIA’s Cosmos 3 paper',
  leiden:'International Mathematical Union statement',m53:'Microsoft AI’s test','federal-preview':'White House executive order',
  'training-jobs':'Anthropic’s incident report',enpire:'ENPIRE’s pin test',brain2qwerty:'Meta’s decoding results',
  b5:'Amazon’s warehouse test','claude-lines':'Anthropic’s production data',m54:'NVIDIA’s model report',
  w38:'AirTrunk’s expansion plan','google-spacex':'SpaceX filing with the SEC',m48:'Apple’s Siri preview',w39:'OpenAI’s filing announcement',
  m49:'Anthropic’s June 9 release','stripe-ruby':'Anthropic’s report of Stripe’s testing',diffusiongemma:'Google’s DiffusionGemma release',ace:'Sony’s match results',maxproof:'MiniMax’s report',
  m50:'Anthropic’s June 12 suspension notice',w41:'The Information’s reporting',b6:'SpaceX investor announcement',
  s29:'First Proof preprint',sessions:'Anthropic’s report',m55:'Z.ai’s GLM-5.2 announcement',s31:'Google’s study of follow-up visits',
  s30:'OpenAI and Molecule.one’s experiment','rare-case':'Boston Children’s and OpenAI’s account',s32:'MIT’s research report',
  w42:'Five Eyes advisory','patch-planet':'Trail of Bits’ first week',m56:'Anthropic’s Claude Tag announcement',
  b7:'The Guardian’s investigation in India',w43:'OpenAI’s chip announcement',w44:'IBM’s chip test',
  m51:'OpenAI’s preview announcement',m57:'Anthropic’s Sonnet 5 release',b8:'Ramp and Revelio Labs’ hiring study',
  'gtig-may':'Google Threat Intelligence Group’s May report','cooling-tower':'UK AI Security Institute’s May evaluation',
  'antigravity-os':'How Google built the prototype',
  'primitive-paper':'Primitive sets and von Mangoldt chains',global5:'Lighthouse Reports’ methods and limitations',
  molmoact2:'Ai2’s real-world robot tests',
  m46:'Runway’s technical account',w31:'Report on the lawsuit',w32:'Anthropic’s SpaceX agreement',w33:'European AI rules',
  m41:'OpenAI’s deployment company',m42:'Thinking Machines Lab’s demonstration',s23:'Formal Conjectures project',
  m39:'Ramp’s AI Index',w34:'Cerebras share sale',b1:'Reporting from Western Australia',w35:'Verdict coverage',
  m44:'Google’s Flow announcement',m40:'Gemini at Google I/O',m43:'Gemini 3.5 Flash in Search',b2:'Standard Chartered’s investor presentation',
  b3:'Communication Workers Union',s24:'OpenAI’s explanation and proof',sawin:'Will Sawin’s preprint',s25:'Randomized study',
  s26:'ObsCast paper',s27:'AutoformBot paper',b4:'Waymo’s announcement',w36:'Anthropic’s Series H announcement',
  m45:'Anthropic’s Opus 4.8 announcement',m47:'StepFun’s model card','rubin-ramp':'NVIDIA production update',
  instant:'OpenAI’s GPT-5.5 Instant announcement',daybreak:'OpenAI’s launch announcement','nexus-preprint':'AlphaProof Nexus preprint',
  'glasswing-update':'Project Glasswing’s first report','sum-product':'The four authors’ preprint',
  s18:'Generalist’s robot trials',m29:'Google’s Gemma 4 release',w24:'Microsoft’s Japan investment plan',
  w25:'Anthropic’s Glasswing announcement',s19:'Boston Dynamics’ Spot inspection release',m30:'Meta’s Muse Spark announcement',
  a15:'Cardiac CT study',primitive:'Price’s original post and discussion',a16:'Stanford’s AI Index',
  w26:'Meta and Broadcom agreement',s20:'NVIDIA’s Ising release',a13:'AGIBOT’s production demonstration',
  'trend-claude':'TrendAI’s agreement with Anthropic',s21:'Physical Intelligence’s π0.7 paper',
  m33:'Claude Opus 4.7 release',m34:'Claude Design preview',w27:'Beijing race results',a14:'Deezer’s upload and streaming figures',
  w28:'Anthropic’s AWS agreement',m35:'Moonshot’s Kimi K2.6 release',m36:'ChatGPT Images 2.0 release',
  w29:'Mozilla’s account of the fixes',m38:'Google Cloud’s platform announcement',m37:'ChatGPT release notes',
  s22:'Sony’s results and follow-up matches',quality:'Anthropic’s investigation of Claude Code',m31:'OpenAI’s GPT-5.5 results',
  m32:'DeepSeek’s V4 release',botq:'Figure’s BotQ production report',w30:'Samsung’s quarterly results',
  m20:'Karpathy’s autoresearch project',global4:'CrossSense’s prize announcement',m25:'Anthropic’s computer use preview',arc:'ARC-AGI-3 launch results',
  s13:'Math, Inc. on the two proofs',w17:'Anthropic’s labor market study',m19:'OpenAI’s OSWorld results',global3:'How the WAXAL team collected speech',
  appeal:'Court docket',s14:'Ramsey number preprint and revisions',w18:'Atlassian’s announcement',s15:'Ai2’s MolmoBot research',
  m23:'Mistral Small 4 release',m22:'NVIDIA’s NemoClaw release',m27:'GPT-5.4 mini and nano release',m24:'Cursor’s Composer 2 announcement',
  w19:'OpenAI’s Astral agreement',a10:'English Wikipedia’s guideline',s17:'Anthropic Science announcement',
  s16:'Epoch’s assessment of the problem', 'trend-name':'Trend Micro’s announcement',
  w20:'Arm’s AGI CPU announcement',a11:'Google’s TurboQuant results',m21:'OpenAI’s shutdown dates',gateway:'TrendAI’s gateway announcement',
  m26:'Google’s Flash Live results',translate:'Google Translate announcement',a12:'Meta’s TRIBE paper',a9:'Stanford’s study of AI advice',
  w22:'California’s executive order',m28:'Qwen3.5-Omni announcement',w23:'OpenAI’s financing announcement',
  s3:'Sothanaphan’s paper',m3:'Kimi K2.5 announcement',m4:'Google’s Project Genie preview',a3:'NASA’s account of the drives',
  s1:'Boston Dynamics’ Atlas announcement',w1:'NVIDIA’s Rubin design',m5:'ChatGPT Health announcement',
  w2:'Meta’s nuclear power agreements',m2:'Cowork demo (video)',m1:'Apple and Google’s joint statement',
  w4:'OpenAI and Cerebras agreement',m7:'Anthropic Economic Index',a4:'Wikimedia’s anniversary announcement',
  w6:'OpenAI’s advertising plans',global1:'Baidu and AutoGo announcement',m8:'GLM-4.7-Flash model card',
  w7:'South Korean government announcement (Korean)',w8:'European Commission investigation',
  s4:'NVIDIA’s Earth-2 release',openmath:'How Epoch selected the problems',s5:'AlphaGenome paper in Nature',
  a2:'Anthropic’s coding study',a1:'Steinberger’s OpenClaw announcement',s7:'MASAI trial abstract',m6:'Ars Technica on Moltbook',
  m11:'Nicholas Carlini’s compiler experiment',a5:'How Stripe’s agents work',lyria3:'Google’s Lyria 3 announcement',s11:'Mount Sinai study in Nature Medicine',
  m14:'Codex app announcement',w9:'SpaceX filing with the SEC',m15:'Apple’s Xcode announcement',
  w10:'International AI Safety Report 2026',m9:'Claude Opus 4.6 release',m10:'GPT-5.3-Codex release',
  s9:'DreamDojo preprint',s8:'Waymo’s driving simulator',global2:'Latam-GPT launch (Spanish)',
  w11:'Anthropic’s funding announcement',m12:'Seedance 2.0 release',a6:'Gemini 3 Deep Think results',
  a7:'GLM-5 technical report',s10:'OpenAI’s physics result',m16:'Peter Steinberger’s announcement',
  m13:'Qwen3.5 model card',a8:'Xinhua’s gala coverage',w12:'India’s endorsement list',
  m17:'Gemini 3.1 Pro results',swe:'OpenAI’s SWE-bench audit',s12:'DeepMind’s FirstProof paper',
  w13:'AMD and Meta agreement',w14:'Anthropic’s statement on Pentagon talks',w15:'Block’s shareholder letter',
  m18:'Nano Banana 2 release',w16:'OpenAI’s funding announcement',government:'OpenAI’s Pentagon agreement'
}
const extras={
  global7:'The animated pass illustrates how a team could follow the ball. It depicts an invented play.',
  m62:'The windmill game comes from our March chapter. OpenAI measured both scores on the public games from ARC Prize.',
  brain2qwerty:'Skunky watches a replay. We wrote “Make it snow again” to bring back May’s windmill. The volunteers typed during the recordings. The study did not test whether the model could read silent thoughts.',
  enpire:'People gave feedback while the agents built the automatic checks and resets. After that, the training ran without human intervention. The agents used Git to copy and combine each other’s code. Researchers timed how long it took to find a reliable method. The faster run used eight times as many robots.',
  w42:'The white lights mark the five countries whose agencies gave the warning. The red arcs illustrate it. They show no real attacks, and they start over open sea so that no country looks like the source. Trail of Bits’ fuzzing lab tests how software handles unexpected input.',
  w43:'The first performance results came on August 25. Across three models at peak throughput, OpenAI reported 1.5 to 1.9 times as much work per watt as the systems it tested against.',
  'gtig-may':'A zero-day exploit takes advantage of a flaw before a software fix is available. Both reports on the printer appeared on May 11.',
  'cooling-tower':'Each switch stands for a trial. The lights going out illustrate the risk. The UK lab tested whether the model could disrupt a simulated industrial process. No real plant lost power.',
  'antigravity-os':'One high-level prompt set off 15,314 model calls. Google says its engineers gave the system no further guidance. The windmill on Skunky’s monitor is AATF’s illustration of the computer starting up.',
  'nexus-preprint':'The nine flags mark results under seven problem numbers. Two parts of 12 and two parts of 741 count separately. The team studied a variant of 26 and a question about differences for 138. The blue trail tracks the separate sequence results.',
  'primitive-paper':'Follow the chain on the paper. Each number divides the one before it. A set in which no number divides another can contain at most one number from that chain. The authors used many such paths and calculated how often they visited each number.',
  molmoact2:'For the fold, each gripper has to hang on to its corner as the cloth sags between them. AATF illustrated the motion with a towel in Skunky’s colors.',
  w32:'The deal covered all the computing capacity at Colossus 1. The aerial view is an illustration of the scale of the site.',
  m44:'Skunky’s windmill first appeared in January. AATF animated the snowfall to illustrate the edit. The scene skips the wait for the new video.',
  s24:'In the film, we use one inch as the unit. Each brass rod is that length. Tilting the top row creates two new pairs at that distance. The six pins illustrate the question. Then the same 385 dots make two patterns. In the square grid, 1,688 pairs are one inch apart. In a four-dimensional grid projected flat, 2,112 are. Both counts are our own. The proof uses grids of ever higher dimension and concerns arbitrarily large sets. Will Sawin showed that for arbitrarily large values of n, some sets of n points have more than n^1.014 such pairs.',
  'glasswing-update':'The count covers discoveries. Teams still had to test patches and get them to users. April’s lights on the butterfly counted successful attempts in a Firefox lab test, so the two figures measure different things.',
  w36:'Altimeter Capital, Dragoneer, Greenoaks and Sequoia Capital led the round. The illustration on the page shows Colossus 1, the data center Anthropic booked earlier in May.',
  m45:'Hundreds of agents worked on files in parallel. Sumner read their output and adjusted the instructions as they went. Eleven days passed between the first commit and the May 14 merge. The team still had work to do before it could ship the rewrite.',
  w25:'Each light on the butterfly represents one successful attempt. Multiple attempts could involve the same bug. Anthropic used a lab setup without Firefox’s sandbox and some other protections. Mozilla had already fixed those bugs in Firefox 148.',
  primitive:'Skunky’s example shows how to choose the numbers. Both 6 and 10 divide by 2, both 6 and 15 by 3, and both 10 and 15 by 5. None divides another. Adding 30 would break the rule because all three divide 30.',
  m35:'Each paper plane stands for one agent. The flight shows the maximum number Kimi could run at once. The number it used depended on the task.',
  w29:'Each check mark on Skunky’s printout stands for one fix. The counter shows the total for Firefox 150. Mozilla did not say how long it took to find all 271.',
  s22:'AATF illustrated the rally. The first scorecard counts matches in the paper. The second counts individual professionals Ace beat at least once in Sony’s follow-up tests.',
  m20:'The counter illustrates that estimate. Each mark represents one trial. Loading the program and checking the model took extra time.',
  global4:'The question about the tea bag is an example AATF wrote for the film. CrossSense describes Wispy asking questions aloud.',
  m25:'Skunky asks Claude to open his windmill photo. AATF staged the exchange to show which device does the work.',
  arc:'Claude Opus 4.6 used its highest effort setting on 55 unpublished games. ARC Prize changed the scoring rules in April. AATF made the windmill game for this film. It was never part of the test.',
  s3:'In Lean, * means multiplication and ∣ means “divides evenly.” Skunky underlines (a + b − n)!. The question was how large the gap a + b − n could grow while that division still worked and the other conditions held.',
  m3:'Each paper plane represents one agent. Two return with a map and a windmill sketch.',
  m4:'AATF animated the windmill scene to illustrate how Project Genie worked.',
  a3:'The map illustrates the change in route. Claude proposed waypoints on Earth. Perseverance used its own navigation system on Mars.',
  m11:'Skunky’s press feeds one strip of paper for each agent. The three printouts name the processor families.',
  a5:'The 1,000 tickets illustrate the weekly volume Stripe reported on February 9.',
  lyria3:'The music box plays the melody from January’s windmill scene. AATF arranged it for piano and bass.',
  m17:'AATF designed the puzzle on the music box. Each quarter turn repeats the shape of one windmill sail. The scores come from the full test.'
}
const months=['','January','February','March','April','May','June','July','August','September','October','November','December']
const html=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,label)=>{
  if(new URL(url).protocol!=='https:')throw Error('Unexpected source '+url)
  return '<a target="_blank" rel="noopener noreferrer" href="'+html(url)+'">'+html(label)+'</a>'
}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60+1e-6)).padStart(2,'0')
const day=date=>months[Number(date.slice(5,7))].slice(0,3)+' '+Number(date.slice(-2))
function links(r,related=[]){
  const seen=new Set(),sources=[],archive=[]
  for(const item of [r,...related]){
    for(const {url,label} of item.sources){
      if(seen.has(url))continue
      seen.add(url)
      sources.push(link(url,label==='Source'?primary[item.id]??new URL(url).hostname.replace(/^www\./,''):label))
    }
    for(const [i,url] of item.archive.entries()){
      if(seen.has(url))continue
      seen.add(url)
      const query=new URL(url).searchParams
      const suffix=r.id==='gtig-may'||r.id==='w63'?(query.get('category')==='news'?' · News':' · Social'):
        item.archive.length>1?' ('+(i+1)+')':''
      archive.push([url,'AATF · '+day(query.get('date'))+suffix])
    }
  }
  // Two stories told as one can share an edition. Their links are numbered too.
  const same=label=>archive.filter(([,l])=>l===label)
  const editions=archive.map(entry=>link(entry[0],same(entry[1]).length>1?entry[1]+' ('+(same(entry[1]).indexOf(entry)+1)+')':entry[1]))
  return '<p class="references">'+[...sources,...editions].join(' · ')+'</p>'
}

// How a guest film was made, folded under its entry in Sources. The note
// is art/<film>/making.txt, with a blank line between paragraphs. The
// writers come from lines.json, less any line that writing-sources.txt says
// never made it into the picture, and the recordings from credit.txt.
function making(film){
  const folder='art/'+film+'/'
  const text=name=>existsSync(folder+name)?readFileSync(folder+name,'utf8').trim():''
  const notes=text('making.txt').split(/\n\s*\n/).filter(Boolean).map(p=>'<p>'+html(p)+'</p>')
  // An old archive without https is named but not linked.
  const cite=(url,name)=>url.startsWith('https:')?link(url,name):html(name)
  const [quoted,hands='']=text('writing-sources.txt').split(/\nHANDS .*\n/)
  const shown=quoted&&new Set(quoted.split('\n').slice(2).flatMap(row=>row.split(' | ').at(-1).split(' / ')))
  const lines=JSON.parse(text('lines.json')||'[]').filter(line=>!shown||shown.has(line.text)).map(({text:line,lang,dir,author,work,year,source,english})=>
    '<li><q lang="'+html(lang)+'"'+(dir==='rtl'?' dir="rtl"':'')+'>'+html(line)+'</q> '+
    (english?html(english)+' ':'')+cite(source,[author,work,year].filter(Boolean).join(', '))+'</li>')
  const credit=text('credit.txt').split('\n').filter(Boolean).map(p=>'<p>'+
    html(p).replace(/https:\/\/[^\s,]*[^\s,.]/g,url=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+url.replace(/^https:\/\/|\/$/g,'')+'</a>')+'</p>')
  const parts=[...notes]
  if(lines.length)parts.push('<h4>The writers it quotes</h4><ul class="writers">'+lines.join('')+'</ul>')
  const fonts=hands.split('\n').slice(1).filter(Boolean).map(row=>row.split(' | '))
  const other=fonts.filter(([,,licence])=>!licence.startsWith('SIL'))
  if(fonts.length)parts.push('<h4>The handwriting</h4><p>'+fonts.map(([name,,,url])=>link(url,name)).join(', ')+'. SIL Open Font License 1.1'+
    other.map(([name,,licence])=>', except '+html(name)+' under the '+html(licence)).join('')+'.</p>')
  if(credit.length)parts.push('<h4>Recording credits</h4>'+credit.join(''))
  // Keep the place marked until the note is written.
  const mark=notes.length?'':'<!-- How it’s made goes here, from '+folder+'making.txt -->'
  return mark+(parts.length?'<details class="making"><summary>How it’s made</summary>'+parts.join('')+'</details>':'')
}

function chapter(month,start,end){
  const outline=JSON.parse(readFileSync('research/outline/'+String(month).padStart(2,'0')+'.json','utf8'))
  const shots=[outline,...outline.beats].filter(b=>b.film).sort((a,b)=>a.film.order-b.film.order)
  // The outline and visible timecodes use whole seconds. Seek to the
  // downbeat itself so a jump never cuts into the next shot's first beat.
  const score=month>=9?JSON.parse(readFileSync('art/'+months[month].toLowerCase()+'/cues.json','utf8')):null
  const barTime=bar=>start+bar*score.beats*60/score.bpm
  // Further stories within one long shot start at their own headline, `within` seconds into it.
  let shot=-1
  const cues=score&&shots.map(({film})=>film.within?{...score.shots[shot],option:film.option,start:score.shots[shot].start+film.within}:score.shots[++shot])
  if(score&&(score.start!==start||Math.round(score.duration?start+score.duration:barTime(score.bars))!==end||score.shots.length!==shot+1))
    throw Error(months[month]+' score and outline differ')
  // A December candidate stays out of both the reel and the optional
  // reading list until it has an actual AI News Daily item.
  const reports=records.filter(r=>r.month===month&&(month!==12||
    r.archive.some(url=>/^https:\/\/news\.aatf\.ai\/\?date=\d{4}-\d\d-\d\d&category=\w+#item-[a-f0-9]+$/.test(url)))).sort((a,b)=>a.date.localeCompare(b.date))
  const index=new Map(reports.map(r=>[r.id,r]))
  const used=new Set(['tabs'])
  let time=start
  const sec=shots.map(({film,title,copy,refs,notes=[]},i)=>{
    const id=refs[0],record=index.get(id)
    const cue=cues?.[i],jump=cue?(cue.start===undefined?barTime(cue.bar):start+cue.start):time
    if(cue&&(cue.option!==film.option||Math.round(jump)!==time))throw Error('Check '+months[month]+' cue '+cue.id)
    // Claude's film comes right after the story of its own release.
    const again=used.has(id)&&shots[i-1].refs[0]===id&&shots[i-1].film.option===film.option
    if(!record||(used.has(id)&&!again)||(month<6&&!extras[id]))throw Error('Check story ID '+id)
    used.add(id)
    const related=month>=5?refs.slice(1).map(ref=>{
      if(!index.has(ref))throw Error('Missing related story '+ref)
      used.add(ref)
      return index.get(ref)
    }):[]
    const date=id==='s3'?'Jan 6 & 12':day(record.date)
    if(id==='s3'){
      copy='Paul Erdős, Ronald Graham, Imre Ruzsa and Ernst Straus posed the question in 1975. '+copy
      record.sources.push({label:'1975 paper, p. 91',url:'https://static.renyi.hu/~p_erdos/1975-27.pdf#page=9'})
    }
    const ui='<section id="story-'+(again?cue.id:id)+'"><button data-jump="'+jump+'" aria-label="Play '+clock(time)+' · '+html(title)+'"><span aria-hidden="true">▶</span> '+clock(time)+' · '+date+'</button>'+
      '<h3>'+html(title)+'</h3>'+[copy,...notes,extras[id]].filter(Boolean).map(p=>'<p>'+html(p)+'</p>').join('')+(again?making(cue.id):'')+links(record,related)+'</section>'
    time+=film.seconds
    return ui
  })
  if(time!==end)throw Error(months[month]+' timing changed')
  const archive=reports.filter(r=>!used.has(r.id))
  console.log(months[month],'·',shots.length,'film scenes and',archive.length,'additional reports')
  return sec.join('\n')+'\n<h3>More from '+months[month]+'</h3>\n'+archive.map(r=>
    '<details><summary><span>'+day(r.date)+'</span>'+html(r.title)+'</summary><p>'+html(r.detail)+'</p>'+links(r)+'</details>'
  ).join('\n')
}

const last=Math.max(1,months.findLastIndex(m=>process.argv.includes('--'+m.toLowerCase())))
const [february,march,april,may]=[2,3,4,5].map(n=>last>=n)
const path=months[last].toLowerCase()+'.html'
const page=readFileSync('january.html','utf8')
const jan=chapter(1,52,92)
let result=page.replace(/<div id="chapterNotes">[\s\S]*?<\/div>/,()=>'<div id="chapterNotes">\n'+jan+'\n</div>')
if(!result.includes(jan))throw Error('Missing chapter notes')
if(february){
  const feb=chapter(2,92,131)
  const opening=result.match(/    <button data-jump="0"[\s\S]*?(?=\n    <\/div>\n  <\/dialog>)/)?.[0]
  if(!opening)throw Error('Missing opening notes')
  const all=[opening,jan,feb],starts=[0,52,92]
  let time=131
  for(let i=3;i<=last;i++){
    const file='research/outline/'+String(i).padStart(2,'0')+'.json'
    const end=time+JSON.parse(readFileSync(file,'utf8')).seconds
    starts.push(time);all.push(chapter(i,time,end))
    time=end
  }
  const active=all.length-1,slug=months[active].toLowerCase()
  // December ends on a bar line between two seconds. The player needs it exactly.
  if(last===12)time=starts[active]+JSON.parse(readFileSync('art/december/cues.json','utf8')).duration
  const spent=s=>+s.toFixed(3)
  const menu='<label for="month" class="sr">Browse sources by chapter</label><select id="month">'+
     all.map((_,i)=>'<option value="'+starts[i]+'">'+(months[i]||'Opening')+'</option>').join('')+'</select>'
  const sections=all.map((notes,i)=>'<div data-sources="'+starts[i]+'" hidden>\n'+notes+'\n</div>')
  result=result.replace('Review · January','Review · '+months[active])
    .replace('Opening and January',['Opening',...months.slice(1,active)].join(', ')+' and '+months[active])
    .replace('From the beginning <time','Play from the beginning <time')
    .replace('./src/january/january.css','./src/'+slug+'/'+slug+'.css')
    .replace('PT40S">0:40','PT'+spent(time-starts[active])+'S">'+clock(time-starts[active]))
    .replace('PT1M32S">1:32','PT'+Math.floor(time/60)+'M'+spent(time%60)+'S">'+clock(time))
    .replace('max="92"','max="'+time+'"').replace('0:00 / 1:32','0:00 / '+clock(time))
    .replace('Film sources</h2>','Sources</h2>'+menu)
    .replace(/    <div id="chapterNotes">[\s\S]*?(?=\n    <\/div>\n  <\/dialog>)/,()=>sections.join('\n'))
    .replace('./src/january/player.ts','./src/'+slug+'/player.ts')
  if(!result.includes(all[active]))throw Error('Missing '+months[active])
  if(slug==='december'){
    // The speed comes beside the sound (src/overture/controls.ts), and the motion stands before both.
    const settings=/( *<button id="sound".*\n)( *<button id="reduce".*\n)/
    if(!settings.test(result))throw Error('Missing film settings')
    result=result.replace(settings,'$2$1').replace('    <div id="reader">',`    <button data-listen aria-haspopup="dialog" disabled>
      <svg viewBox="0 0 48 32" aria-hidden="true" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 14v4m7-8v12m7-17v22m7-16v10m7-18v26m7-19v12m7-8v4"/></svg>
      <span><strong>How Astra scored its film</strong>Hear each part on its own</span>
    </button>
    <button data-town aria-haspopup="dialog">
      <svg viewBox="0 0 48 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 29q21-9 42 0M13 24V13.5l11-9.5 11 9.5V24M20 22v-7h8v7"/></svg>
      <span><strong>How Claude built its town</strong>Fold it, read it, add a line</span>
    </button>
    <div id="reader">`)
      .replace('<button id="info"','<button data-listen aria-haspopup="dialog" disabled>How Astra <span>scored its film</span></button>\n        <button data-town aria-haspopup="dialog">How Claude <span>built its town</span></button>\n        <button id="info"')
      .replace('<dialog id="notes"', '<dialog id="making" aria-label="The City That Answered listening room"><div data-room></div></dialog>\n  '+
        '<dialog id="town" aria-label="How Claude built its town"><button aria-label="Close">×</button><p role="status"></p><div data-room></div></dialog>\n  <dialog id="notes"')
  }
  if(may){
    const tilt=readFileSync('src/may/tilt.html','utf8')
    result=result.replace('    <div id="bar"',()=>tilt+'    <div id="bar"')
  }
  if(march){
    const label=april?'Windmill game':'Try the game'
    const game=readFileSync('src/march/game.html','utf8')
    result=result.replace('<button id="info"', '<button id="challenge" aria-haspopup="dialog">'+label+'</button>\n        <button id="info"')
      .replace('<dialog id="notes"',()=>game+'  <dialog id="notes"')
  }
}
if(!existsSync(path)||result!==readFileSync(path,'utf8'))writeFileSync(path,result)
