"""Exercise the local research edition without hitting any source sites."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import csv, json, os

root = Path(__file__).resolve().parents[1]
url = (root/'AATF-2026-Editorial-Outline.html').as_uri()
engine=os.environ.get('ENGINE','chromium')
out = root/'working/qa'/('reader' if engine=='chromium' else 'reader-'+engine)
out.mkdir(parents=True,exist_ok=True)
research = json.loads((root/'research/2026-catalog.json').read_text())
stats = research['summary']
with (root/'research/2026-shot-list.csv').open(encoding='utf-8-sig') as stream:
    timeline=list(csv.DictReader(stream))
november=next(row['In (hh:mm:ss)'][3:] for row in timeline if row['Chapter']=='November')
# Fermat's two clocks follow November's opening stories.
fermat=next(row['In (hh:mm:ss)'] for row in timeline if '264 hours' in row['On screen'])
duration=timeline[-1]['Out (hh:mm:ss)'][3:]
errors = []

def shot(page,name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out/(name+'.png'),animations='disabled')

def layout(p,name):
    bad = p.evaluate('''() => {
      let bad=Array.from(document.querySelectorAll("h1,h2,h3,summary,.tools,.bar,.value,nav,.check,button,input,span,select,td,th"))
        .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+3 && !e.matches("input,select,.visually-hidden"))
        .map(e=>[e.className,e.innerText?.slice(0,78),e.scrollWidth-e.clientWidth]);
      return [document.documentElement.scrollWidth-window.innerWidth,bad.slice(0,4)];
    }''')
    if bad[0]>1 or bad[1]:
        errors.append((name,bad))
    print(name,bad,flush=True)

def goto(p,part):
    p.evaluate('s=>location.hash=s',part)
    p.wait_for_timeout(100)

def run(p):
    p.set_default_timeout(3500)
    p.on('pageerror',lambda e: errors.append(('js',str(e))))
    p.on('console',lambda x:errors.append(('log',x.text[:130])) if x.type=='error' else None)
    p.on('request',lambda r:errors.append(('external',r.url[:90])) if r.url.startswith('http') else None)
    p.goto(url,wait_until='load')
    expect(p.locator('body')).to_have_class('ready')
    expect(p.locator('div#chapters > details.month')).to_have_count(12)
    expect(p.locator('.beat')).to_have_count(stats['scenes'])
    expect(p.locator('#timelist .cuts article')).to_have_count(stats['guidedScenes'])
    expect(p.locator('details.record')).to_have_count(stats['stories'])
    expect(p.locator('.metric')).to_have_count(13)
    def resize(w):
        p.set_viewport_size({'width':w,'height':844 if w<800 else 870})
        p.wait_for_timeout(65)
    for w in [1366,1024,821,768,600,560,430,390,360,320]:
        resize(w); layout(p,'front'+str(w))
        if w in [1366,390,768,320]:shot(p,'front'+str(w))
    resize(1366)
    p.locator('#notes').check()
    expect(p.locator('#january .cue').first).to_be_visible()
    p.select_option('#jump','9')
    expect(p.locator('#september')).to_have_attribute('open','')
    expect(p.locator('#september .shot')).to_be_visible()
    p.locator('#september .sources > summary').first.click()
    expect(p.locator('#september .sources a[href*="navier-stokes"]').first).to_be_visible()
    layout(p,'September');shot(p,'september')
    p.locator('#september .chaptertools a').click()
    expect(p.locator('#plan-september')).to_have_attribute('open','')
    expect(p.locator('#plan-september')).to_be_visible()
    p.locator('#plan-september a[href^="#rehearsal?"]').click()
    expect(p.locator('#scenePicker option:checked')).to_have_text('September')
    p.go_back()
    expect(p.locator('#plan-september')).to_be_visible()
    p.locator('#plan-september .lineRefs > a').click()
    expect(p.locator('#september')).to_be_visible()
    p.locator('#openAll').click()
    expect(p.locator('.month[open]')).to_have_count(12)
    check_headings(p)
    layout(p,'expanded')
    p.locator('#openAll').click()
    expect(p.locator('.month[open]')).to_have_count(0)
    p.locator('[data-tab="plan"]').click()
    p.wait_for_timeout(130);shot(p,'plan')
    p.click('#showTimes')
    expect(p.locator('.runline[open]')).to_have_count(12)
    expect(p.locator('.cuts .cue:visible')).to_have_count(stats['guidedScenes'])
    for w in [1366,390,320]:
        resize(w)
        goto(p,'plan')
        goto(p,'plan-november')
        layout(p,'script'+str(w))
        expect(p.locator('#plan-november summary')).to_be_in_viewport()
        if w!=320:shot(p,'script'+str(w))
        p.locator('#plan-november a[href^="#rehearsal?"]').click()
        expect(p.locator('#scenePicker option:checked')).to_have_text('November')
        expect(p.locator('#position')).to_have_text(f'{november} / {duration}')
        expect(p.locator('#roll')).to_be_in_viewport()
        expect(p.locator('#watchInline')).to_be_hidden()
        hour,minute,second=map(int,fermat.split(':'))
        p.locator('#playhead').fill(str(hour*3600+minute*60+second))
        expect(p.locator('#watchInline')).to_be_visible()
        expect(p.locator('#watchLabel')).to_have_text('Sep · 0 h')
        expect(p.locator('#position')).to_have_text(f'{fermat[3:]} / {duration}')
    resize(1366)
    p.click('#showTimes')
    expect(p.locator('.runline[open]')).to_have_count(0)
    p.locator('a[href="#clocks"]').first.click()
    expect(p.locator('#clocks')).to_be_visible()
    p.wait_for_timeout(130);shot(p,'clocks')
    expect(p.locator('#dial')).to_have_count(1)
    expect(p.locator('#fermat')).to_have_attribute('data-phase','september')
    expect(p.locator('#time')).to_have_value('0')
    p.click('#run');p.wait_for_timeout(345);p.click('#run')
    assert 0<float(p.input_value('#time'))<1.5
    p.click('#run');p.wait_for_timeout(250)
    p.click('[data-tab="facts"]')
    expect(p.locator('#run')).to_have_text('Continue')
    paused=p.input_value('#time')
    goto(p,'clocks')
    assert p.input_value('#time')==paused
    p.locator('#time').press('Home')
    expect(p.locator('#hours')).to_have_text('0 hours')
    p.click('#run')
    expect(p.locator('#fermat')).to_have_attribute('data-phase','hold',timeout=10800)
    expect(p.locator('#hours')).to_have_text('264 hours')
    expect(p.locator('#benchmark')).to_have_attribute('opacity','1')
    expect(p.locator('#fermat')).to_have_attribute('data-phase','rewind')
    p.wait_for_timeout(500)
    assert 0<int(p.inner_text('#hours').split()[0])<264
    expect(p.locator('#fermat')).to_have_attribute('data-phase','reset')
    expect(p.locator('#hours')).to_have_text('0 hours')
    expect(p.locator('#runMonth')).to_have_text('November')
    expect(p.locator('#fermat')).to_have_attribute('data-phase','done')
    expect(p.locator('#hours')).to_have_text('30 hours')
    expect(p.locator('#run')).to_have_text('Replay')
    expect(p.locator('#elapsed')).to_contain_text('9 days and 18 hours')
    expect(p.locator('#time')).to_have_value('14')
    shot(p,'clockend')
    p.click('#wind')
    expect(p.locator('#fermat')).to_have_attribute('data-phase','hold')
    p.click('#finish')
    expect(p.locator('#fermat')).to_have_attribute('data-phase','done')
    p.locator('#time').press('Home')
    p.locator('#time').press('ArrowRight')
    expect(p.locator('#time')).to_have_value('0.1')
    p.locator('#time').press('End')
    expect(p.locator('#hours')).to_have_text('30 hours')
    for w in [768,390,320]:
        resize(w); goto(p,'acting');layout(p,'plan'+str(w));goto(p,'clocks')
        if w==390:shot(p,'clocks390')
    p.locator('[data-tab="facts"]').click()
    expect(p.locator('#facts')).to_be_visible()
    for w in [320,375,768,1366]:
        resize(w);goto(p,'coverage');layout(p,'facts'+str(w))
        if w in [375,1366]:shot(p,'coverage'+str(w))
    goto(p,'metrics');p.locator('.metric>summary strong').first.click()
    p.wait_for_timeout(155);shot(p,'metrics')
    p.locator('[data-tab="catalog"]').click()
    expect(p.locator('#catalog')).to_be_visible()
    p.fill('#search','riemann')
    matches=p.locator('.record:not([hidden])').count()
    assert matches>=4,matches
    p.select_option('#month','11')
    p.select_option('#subject','Mathematics')
    p.select_option('#placement','Chapter')
    p.click('#openResults')
    assert p.locator('.record[open]:visible').count()>=2
    shot(p,'catalog')
    with p.expect_download() as download:
        p.click('#csv')
    path=out/'selected.csv'
    download.value.save_as(path)
    with path.open(encoding='utf-8-sig') as f:
        rows=list(csv.DictReader(f))
    assert len(rows)==p.locator('.record:visible').count()
    assert all(r['Date'].startswith("2026-11") and r['Subject']=='Mathematics' and r['Placement']=='Chapter' for r in rows)
    p.fill('#search','unlikely words 78310')
    expect(p.locator('#nothing')).to_be_visible()
    expect(p.locator('#csv')).to_be_disabled()
    p.click('#clear')
    expect(p.locator('.record:visible')).to_have_count(stats['stories'])
    p.fill('#search','Erdos')
    assert p.locator('.record:visible').count()>=3
    p.fill('#search','Navier Stokes')
    p.reload()
    expect(p.locator('#search')).to_have_value('Navier Stokes')
    p.click('#openResults')
    for w in [1080,768,430,390,320]:
        resize(w);layout(p,'catalog'+str(w))
        if w==390:shot(p,'catalog390')
    goto(p,'november')
    expect(p.locator('#november')).to_be_visible()
    p.locator('#november .chapterend a').click()
    expect(p.locator('#month')).to_have_value('11')
    expect(p.locator('.record:visible')).to_have_count(sum(r['month']==11 for r in research['records']))
    goto(p,'march');p.check('#notes')
    p.locator('#march .side > summary').click()
    goto(p,'march')
    for w in [320,390,680,900,1190]:
        resize(w);layout(p,'chapter'+str(w))
        if w==390:goto(p,'july');shot(p,'july390')
    p.evaluate('''() => {const a=document.querySelectorAll("a[href^='#']");
       if([...a].some(l=>!l.hash.startsWith("#catalog/")&&!document.getElementById(l.hash.slice(1).split("?")[0]))) throw Error("Unresolved in-page link");}''')
    goto(p,'october')
    expect(p.locator('#october')).to_be_visible()
    p.locator('#october > summary').press('Enter')
    expect(p.locator('#october[open]')).to_have_count(0)
    assert p.locator('a[href^="https://news.aatf.ai/?date="]').count()>=stats['links']

def check_headings(p):
    """Compare what a reader sees with the title and copy of the very same record."""
    for index, month in enumerate(p.locator('#chapters .month').all(), 1):
        raw=json.loads((root/f'research/outline/{index:02d}.json').read_text())
        entries=[raw]+raw['beats']
        if 'feature' in raw:
            first=next(e for e in entries if raw['feature'] in e['refs'])
            entries=[first]+[e for e in entries if e is not first]
        headings=month.locator('summary strong.full-title:visible, article.beat > h3:visible')
        expect(headings).to_have_text([s['title'] for s in entries])
        paragraphs=month.locator('article.beat > p')
        expect(paragraphs).to_have_text([s['copy'] for s in entries])
        assert len(set(headings.all_text_contents()))==len(entries)
    print('All 12 months pair each visible heading with its own paragraph',flush=True)

with sync_playwright() as pw:
    b=getattr(pw,engine).launch(**({'channel':'chrome'} if engine=='chromium' else {}))
    ctx=b.new_context(offline=True,reduced_motion='reduce',accept_downloads=True)
    run(ctx.new_page())
    b.close()
if errors:raise AssertionError(errors[:12])
print('Reader passed with airplane mode on')

