"""Run the offline editorial replay and check every cut against the editing list."""
from datetime import datetime, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os, csv

root = Path(__file__).resolve().parents[1]
engine = os.getenv("ENGINE","chromium")
base = (root / "AATF-2026-Editorial-Outline.html").as_uri()
out = root / "working/qa" / ("reader" if engine == "chromium" else "reader-webkit")
out.mkdir(parents=True, exist_ok=True)
with (root/"research/2026-shot-list.csv").open(encoding="utf-8-sig") as stream:
    rows = list(csv.DictReader(stream))

def sample(page, name):
    page.locator("#rehearsal").screenshot(path=out/(name+".png"))

def exercise(p):
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith("http") else None)
    start = datetime(2026,12,16,11)
    p.clock.install(time=start)
    p.goto(base+"#rehearsal",wait_until="load")
    p.evaluate('document.fonts.ready')
    expect(p.locator('#rehearsal')).to_be_visible()
    p.set_default_timeout(4000)
    p.clock.pause_at(start+timedelta(minutes=1))
    sample(p, "script-start")
    p.click("#roll")
    expect(p.locator("#roll")).to_have_text("Pause")
    elapsed = 0
    for index,row in enumerate(rows):
        value = p.locator('#spoken').text_content()
        pan = row["Chapter"]=="April" and int(row["Seconds"])==28
        first = "No caption" if pan else (row["On screen"] or "No caption").splitlines()[0]
        assert value==first,(elapsed,value,row)
        assert row['In (hh:mm:ss)']==f'00:{elapsed//60:02d}:{elapsed%60:02d}'
        assert p.input_value("#playhead")==str(elapsed)
        assert p.locator('#scenePicker option:checked').text_content()==row["Chapter"]
        interval=int(row["Seconds"])
        if pan:
            release,opus,mythos,access=row["On screen"].splitlines()
            p.clock.fast_forward(3900)
            expect(p.locator('#spoken')).to_have_text("No caption")
            p.clock.fast_forward(100)
            expect(p.locator('#spoken')).to_have_text(release)
            for dt,caption in [(6,opus),(5,opus+' '+mythos),(5,access)]:
                p.clock.fast_forward(dt*1000)
                expect(p.locator('#spoken')).to_have_text(caption)
                if mythos in caption:
                    sample(p,"script-glasswing")
            p.clock.fast_forward(8000)
        elif row["Chapter"]=="November" and "s56" in row["Catalog IDs"]:
            for dt, label in [(5,"Sep · 264 h"),(.5,"Nov · 0 h"),(2.5,"Nov · 30 h")]:
                p.clock.fast_forward(int(dt*1000))
                expect(p.locator('#watchLabel')).to_have_text(label)
                expect(p.locator('#spoken')).to_have_text(row["On screen"].splitlines()[int(label=="Nov · 30 h")])
            sample(p,"script-watch")
            p.clock.fast_forward((interval-8)*1000)
        else:
            p.clock.fast_forward(interval*1000)
        elapsed+=interval
    assert rows[-1]['Out (hh:mm:ss)']==f'00:{elapsed//60:02d}:{elapsed%60:02d}'
    assert int(p.locator('#playhead').get_attribute('max'))==elapsed
    duration=rows[-1]['Out (hh:mm:ss)'][3:]
    expect(p.locator('#position')).to_have_text(f'{duration} / {duration}')
    expect(p.locator('#roll')).to_have_text('Replay')
    p.click('#roll')
    p.clock.fast_forward(7900)
    p.click('#roll')
    expect(p.locator('#roll')).to_have_text('Resume')
    p.clock.fast_forward(10000)
    assert p.input_value('#playhead')=='7'
    p.click('#advance')
    expect(p.locator('#playhead')).to_have_value('16')
    p.click('#previous')
    expect(p.locator('#playhead')).to_have_value('7')
    p.select_option('#scenePicker',label='November')
    expect(p.locator('#playhead')).to_have_value(str(sum(int(r['Seconds']) for r in rows[:next(i for i,r in enumerate(rows) if r['Chapter']=='November')])))
    p.locator('#stageNotes').uncheck()
    expect(p.locator('#actionNote')).to_be_hidden()
    p.locator('#stageNotes').check()
    for width in [1366,768,560,390,320]:
        p.set_viewport_size(dict(width=width,height=854))
        p.clock.run_for(100)
        result=p.evaluate('''()=>{
          const slider=document.querySelector("#playhead"), max=innerWidth;
          const data=JSON.parse(document.querySelector("#reelData").textContent);
          const errors=[];
          for (const scene of data){
            slider.value=scene.start+Math.floor((scene.end-scene.start)/2);
            slider.dispatchEvent(new Event("input"));
            for(const node of document.querySelectorAll("#rehearsal :is(.reel,button,select,#spoken,#watchLabel,.filmbar,.shotInfo,.playerbuttons)")){
              if(node.clientWidth && (node.scrollWidth>node.clientWidth+3||node.getBoundingClientRect().right>max+1))
                errors.push([scene.start,node.id,node.className,node.scrollWidth,node.clientWidth]);
            }
          }
          return errors
        }''')
        assert not result,(width,result[:5])
        p.select_option('#scenePicker',label='November')
        p.clock.run_for(60)
        if width in (320,390):
            sample(p, "script-w"+str(width))
    print(engine,len(rows),f"shots through {duration}. Checked all shot times, chapters, captions, rewind and controls.")
    assert not errors,errors[:4]

with sync_playwright() as pw:
    b=getattr(pw,engine).launch(**({'channel':'chrome'} if engine=='chromium' else {}))
    exercise(b.new_context(offline=True,viewport=dict(width=1366,height=870)).new_page())
    b.close()
