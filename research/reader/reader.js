(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const all = (query, root=document) => Array.from(root.querySelectorAll(query));
  const sections = all(".section");
  const chapters = all(".month");
  const records = all(".record");
  const fields = [get("search"),get("subject"),get("month"),get("placement")];
  const [search,subject,month,place] = fields;
  const baseTitle = document.title;
  const tabs = all("[data-tab]");
  const openResults = get("openResults");
  const fold = x => x.normalize("NFKD").toLowerCase().replace(/\p{M}/gu,"").replace(/[‐‑‒–—]/g,"-");
  const corpus = records.map(e => fold([
    e.textContent, e.querySelector("time").dateTime, month.options[Number(e.dataset.m)].textContent,
    ...all("a",e).map(a=>a.hostname)
  ].join(" ")));
  let visible = records, current = "outline";

  function markExpanded(group, control, name) {
    const expanded = group.length > 0 && group.every(el=>el.open);
    control.textContent = (expanded?"Collapse ":"Expand ")+name;
    control.setAttribute("aria-expanded",String(expanded));
  }
  function toggle(group, control, name) {
    const value = !group.every(el=>el.open);
    group.forEach(el=>{el.open=value});
    markExpanded(group,control,name);
  }
  function updateUrl(hash) {
    try { history.replaceState(null,"",hash) }
    catch { /* Filtering remains functional inside a sandboxed document preview. */ }
  }
  function filter(update=false) {
    const query=fold(search.value.trim()).split(/\s+/).filter(Boolean);
    visible=records.filter((row,index)=>{
      const ok = (!month.value || row.dataset.m===month.value) &&
        (!subject.value || row.dataset.topic===subject.value) &&
        (!place.value || row.dataset.place===place.value) &&
        query.every(v=>corpus[index].includes(v));
      row.hidden=!ok;
      return ok;
    });
    const n=visible.length;
    get("nothing").hidden=n>0;
    get("csv").disabled=openResults.disabled=n===0;
    get("hits").textContent=n===records.length ? n+" entries" : n+" of "+records.length+" entries";
    get("clear").hidden=fields.every(e=>!e.value);
    markExpanded(visible,openResults,"results");
    if(update) {
      const params=new URLSearchParams();
      fields.forEach(el=>{if(el.value)params.set(el.id,el.value)});
      updateUrl("#catalog"+(params.size?"?"+params:""));
    }
  }

  function loadFilter(route, params) {
    fields.forEach(el=>{el.value=params.get(el.id)||""});
    if (/^catalog\/(1[0-2]|[1-9])$/.test(route)) month.value=route.split("/")[1];
    filter();
  }
  function jump(target,focus) {
    if(!target) return;
    if(target.tagName==="DETAILS")target.open=true;
    let box=target.parentElement?.closest("details");
    while(box){box.open=true;box=box.parentElement?.closest("details")}
    requestAnimationFrame(()=>{
      if(target.classList.contains("section")) window.scrollTo(0,0);
      else target.scrollIntoView({block:"start",behavior:"instant"});
      if(focus) {
        const focusable = target.tagName==="DETAILS"?target.querySelector("summary"):target;
        if(!focusable.hasAttribute("tabindex") && focusable.tagName!=="SUMMARY") focusable.tabIndex=-1;
        focusable.focus({preventScroll:true});
      }
    });
  }
  function route(focus=true) {
    const [fragment,qs] = location.hash.slice(1).split("?");
    if(fragment==="work"){get("work").focus();return}
    let target = get(fragment||"outline");
    if(fragment?.startsWith("catalog/")) target=get("catalog");
    const section=target?.closest(".section")||get("outline");
    if(!target || !section.contains(target)) target=section;
    current=section.id;
    sections.forEach(e=>{e.hidden=e!==section});
    tabs.forEach(a=>{
      if(a.dataset.tab===current) {
        a.setAttribute("aria-current","page");
        document.title=current==="outline"?baseTitle:a.textContent+" · "+baseTitle.split(" · ")[0];
      } else a.removeAttribute("aria-current");
    });
    if (current==="catalog") loadFilter(fragment,new URLSearchParams(qs));
    if (fragment!=="clocks") pauseClock();
    if (fragment!=="rehearsal") stopRead();
    else if(qs){
      const month=new URLSearchParams(qs).get("month");
      if(chapterTimes.has(month))goShot(chapterTimes.get(month));
    }
    jump(target,focus && !target.classList.contains("section"));
  }
  document.addEventListener("click",event=>{
    const anchor = event.target.closest("a[href^='#']");
    if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (location.hash===anchor.hash) {event.preventDefault();route()}
  });
  window.addEventListener("hashchange",()=>route());
  function showBack(){get("up").hidden=window.scrollY<650}
  window.addEventListener("scroll",showBack,{passive:true});
  get("up").onclick=()=>{
    window.scrollTo(0,0);
    tabs.find(a=>a.dataset.tab===current).focus({preventScroll:true});
  };
  get("notes").onchange=e=>{
    document.body.classList.toggle("notes",e.target.checked);
    if(e.target.checked && !chapters.some(c=>c.open)) chapters[0].open=true;
  };
  get("jump").onchange=e=>{
    const m=chapters[Number(e.target.value)-1];
    if(!m)return;
    const next="#"+m.id;
    if(location.hash===next) jump(m,true); else location.hash=next;
    e.target.value="";
  };
  const openAll=get("openAll");
  const planChapters=all(".runline");
  const showTimes=get("showTimes");
  showTimes.onclick=()=>toggle(planChapters,showTimes,"every month");
  planChapters.forEach(c=>c.addEventListener("toggle",()=>markExpanded(planChapters,showTimes,"every month")));
  markExpanded(planChapters,showTimes,"every month");
  openAll.onclick=()=>toggle(chapters,openAll,"all");
  chapters.forEach(ch=>{
    ch.addEventListener("toggle",()=>markExpanded(chapters,openAll,"all"));
    ch.querySelector(".closeChapter").onclick=()=>{
      ch.open=false;
      ch.querySelector("summary").focus({preventScroll:true});
      ch.scrollIntoView({block:"start"});
    };
  });
  openResults.onclick=()=>toggle(visible,openResults,"results");
  let queued=false;
  get("allRecords").addEventListener("toggle",()=>{
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;markExpanded(visible,openResults,"results")});
  },true);
  fields.forEach(el=>el.addEventListener("input",()=>filter(true)));
  get("filters").onsubmit=event=>{event.preventDefault();filter(true)};
  get("clear").onclick=()=>{fields.forEach(el=>el.value="");filter(true); search.focus()};
  get("csv").onclick=()=>{
    const lines=[["Date","Subject","Placement","Event","Summary","Evidence","Source","AATF edition","Additional sources","ID"]];
    visible.forEach(r=>{
      const anchors=all(".recordbody a",r);
      const sources=anchors.filter(a=>a.hostname!=="news.aatf.ai").map(a=>a.href);
      const archive=anchors.filter(a=>a.hostname==="news.aatf.ai").map(a=>a.href);
      lines.push([r.querySelector("time").dateTime,r.dataset.topic,r.dataset.place,
                  r.querySelector("strong").textContent,r.querySelector(".itemcopy").textContent,
                  r.querySelector(".muted").textContent.split(" · ").at(-1),sources[0],archive.join("\n"),
                  sources.slice(1).join("\n"),r.id.slice(6)]);
    });
    const escape=s=>'"'+(/^[\s]*[+=@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
    const file = new Blob(["\uFEFF",lines.map(line=>line.map(escape).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(file), a=document.createElement("a");
    a.href=url;a.download="AATF-2026-"+visible.length+"-entries.csv";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };

  /* fermatAt */
  function positionHand(prefix,state) {
    const {phase,hours,november}=state;
    get(prefix+"needle").setAttribute("transform","rotate("+(-135+270*hours/264)+")");
    get(prefix+"trail").setAttribute("stroke-dasharray",hours+" 265");
    get(prefix+"winder").setAttribute("transform","translate(0 "+(phase==="rewind" ? 4:0)+")");
    get(prefix+"benchmark").setAttribute("opacity",november||phase==="hold"||phase==="rewind"?"1":"0");
  }
  const timeline=JSON.parse(get("reelData").textContent);
  const length=timeline.at(-1).end;
  const pick=get("scenePicker"), playhead=get("playhead"), roll=get("roll");
  const chapterTimes=new Map(timeline.map(t=>[t.month,t.start]).reverse());
  const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(p=>String(p).padStart(2,"0")).join(":");
  let at=0,entry=-1,reading=false,epoch=0,reelFrame=0,wholeSecond=-1;
  function renderShot(seconds) {
    at=Math.min(length,Math.max(seconds,0));
    const i=timeline.findLastIndex(shot=>shot.start<=at), shot=timeline[i];
    if(i!==entry){
      entry=i;
      pick.value=String(chapterTimes.get(shot.month));
      if(!shot.clock&&!shot.cues)get("spoken").textContent=shot.line||"No caption";
      get("spoken").classList.toggle("noCaption",!shot.line);
      get("captionpaper").classList.toggle("withTime",shot.clock);
      get("watchInline").hidden=!shot.clock;
      get("actionNote").textContent=shot.direction+(shot.sound?" "+shot.sound:"");
      get("readSources").innerHTML=shot.refs;
      get("shotCount").textContent="Shot "+(i+1)+" of "+timeline.length;
      get("previous").disabled=i===0;
      get("advance").disabled=i===timeline.length-1;
    }
    if(shot.cues){
      const cue=shot.cues.findLast(q=>q.at<=at-shot.start);
      const caption=cue?.text||"No caption";
      if(get("spoken").textContent!==caption){
        get("spoken").textContent=caption;
        get("spoken").classList.toggle("noCaption",!cue);
      }
    }else if(shot.clock){
      // The inline clock follows the two passes in the November film.
      // The separate, interactive replay below runs at a fixed 30 hours/s.
      const t=at-shot.start, november=t>=5.5;
      const hours=november?30*Math.min(1,(t-5.5)/2.2):264*Math.max(0,Math.min(1,(t-1)/3.3));
      const state={hours,november,phase:t>=8?"done":november?"november":t>=4.3?"hold":"september"};
      const caption=shot.line.split("\n")[state.phase==="done"?1:0];
      if(get("spoken").textContent!==caption)get("spoken").textContent=caption;
      positionHand("play-",state);
      const label=(state.november?"Nov":"Sep")+" · "+Math.floor(state.hours+1e-7)+" h";
      if(get("watchLabel").textContent!==label)get("watchLabel").textContent=label;
    }
    const now=Math.floor(at);
    if(now!==wholeSecond){
      wholeSecond=now;
      playhead.value=String(now);
      get("position").textContent=timecode(now)+" / "+timecode(length);
      playhead.setAttribute("aria-valuetext",shot.month+", "+timecode(now)+" of "+timecode(length));
    }
    const label=reading?"Pause":at===length?"Replay":at?"Resume":"Play";
    if(roll.textContent!==label)roll.textContent=label;
  }
  function stopRead(){
    if(!reading)return;
    reading=false;
    cancelAnimationFrame(reelFrame);
    renderShot(at);
  }
  function goShot(t){
    stopRead();
    renderShot(t);
  }
  function nextFrame(now){
    if(!reading)return;
    const t=(now-epoch)/1000;
    if(t>=length)reading=false;
    renderShot(t);
    if(reading)reelFrame=requestAnimationFrame(nextFrame);
  }
  roll.onclick=()=>{
    if(reading){stopRead();return}
    pauseClock();
    if(at===length)renderShot(0);
    reading=true;
    epoch=performance.now()-at*1000;
    renderShot(at);
    reelFrame=requestAnimationFrame(nextFrame);
  };
  pick.onchange=()=>goShot(Number(pick.value));
  playhead.oninput=()=>goShot(Number(playhead.value));
  get("previous").onclick=()=>goShot(timeline[Math.max(0,entry-1)].start);
  get("advance").onclick=()=>goShot(timeline[Math.min(entry+1,timeline.length-1)].start);
  get("stageNotes").onchange=e=>{get("actionNote").hidden=!e.target.checked};
  get("readSources").addEventListener("focusin",stopRead);
  playhead.max=String(length);
  renderShot(0);
  const slider=get("time"), run=get("run"), dial=get("fermat");
  let playing=false, raf=0, startAt=0, position=0, lastPhase="";
  const instructions = {
    september:["September","Claude agents write a formal proof of Fermat’s Last Theorem."],
    hold:["September","Proof complete in eleven days."],
    rewind:["Rewinding","September’s finish stays marked at day eleven."],
    reset:["November","Same theorem. Same clock speed."],
    november:["November","The new team repeats the task."],
    done:["November","9 days and 18 hours faster than September."]
  };
  function draw(second) {
    position=Math.max(0,Math.min(second,14));
    const {phase,hours,november}=fermatAt(position);
    const whole=Math.floor(hours+1e-7);
    positionHand("",{phase,hours,november});
    const value=whole+(whole===1?" hour":" hours");
    const [month,detail]=instructions[phase];
    if(get("hours").textContent!==value)get("hours").textContent=value;
    if(lastPhase!==phase){
      lastPhase=phase;
      dial.dataset.phase=phase;
      get("runMonth").textContent=month;
      get("elapsed").textContent=detail;
      get("phaseText").textContent=month+". "+detail;
    }
    slider.value=String(position);
    slider.setAttribute("aria-valuetext",month+", "+value+". "+detail);
    get("readPosition").textContent="0:"+String(Math.floor(position)).padStart(2,"0")+" / 0:14";
    const label=playing?"Pause":position===14?"Replay":position>0?"Continue":"Start clock";
    if(run.textContent!==label)run.textContent=label;
  }
  function pauseClock(){
    if(!playing)return;
    cancelAnimationFrame(raf);
    playing=false;
    draw(position);
  }
  function seek(t) {
    pauseClock();draw(t);
  }
  function animate(now){
    if(!playing)return;
    draw((now-startAt)/1000);
    if(position>=14)pauseClock();
    else raf=requestAnimationFrame(animate);
  }
  function play(start) {
    stopRead();pauseClock();playing=true;
    startAt=performance.now()-start*1000;
    draw(start);raf=requestAnimationFrame(animate);
  }
  run.onclick=()=>{
    if(playing)pauseClock();else play(position>=14?0:position);
  };
  get("wind").onclick=()=>play(9.25);
  get("finish").onclick=()=>seek(14);
  slider.oninput=()=>seek(Number(slider.value));
  function stopPlayback(){stopRead();pauseClock()}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopPlayback()});
  document.addEventListener("click",e=>{if(e.target.closest("a[target=_blank]"))stopPlayback()});
  if("IntersectionObserver" in window){
    new IntersectionObserver(items=>{
      if(!items[0].isIntersecting)stopRead();
    }).observe(get("captionpaper"));
    new IntersectionObserver(items=>{
      if(!items[0].isIntersecting)pauseClock();
    }).observe(dial);
  }
  let folded=null;
  window.addEventListener("beforeprint",()=>{
    stopPlayback();
    if(folded!==null)return;
    folded=all(".section:not([hidden]) details:not([hidden])").filter(e=>!e.open);
    folded.forEach(e=>e.open=true);
  });
  window.addEventListener("afterprint",()=>{
    (folded||[]).forEach(e=>e.open=false);
    folded=null;
  });
  get("print").onclick=()=>window.print();
  draw(0);
  markExpanded(chapters,openAll,"all");
  document.body.classList.add("ready");
  route(false);showBack();
})();
