"""Build the offline reader and the plain-text editions. No remote requests."""
import re
import math
import json
from documents import (ROOT, HERE, OUT, WEB, book, months, data, evidence, stats, scores, shots,
                       h, metadata, record_links, mini_links, stamp, stamp_clock, duration,
                       link, uri, validate)
from catalogue import STAGES, export_record
from editions import export_markdown


def icon(d):
    return ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" '
            'stroke-linecap="round" stroke-linejoin="round" width="18" height="18" aria-hidden="true">'
            '<path d="'+d+'"></path></svg>')


ARROW = icon('M4 12h16m-7-7 7 7-7 7')
UP = icon('M12 20V4m-7 7 7-7 7 7')
PRINT = icon('M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 11.5h1')
MARK = '<span class="toggle" aria-hidden="true"></span>'


def paragraph_rows(rows):
    return ''.join(f'<h3>{h(title)}</h3><p>{h(copy)}</p>' for title,copy in rows)


def opt(value,label):
    return f'<option value="{h(str(value))}">{h(str(label))}</option>'


def sources(refs):
    answers=[]
    for k in refs:
        r=data[k]
        answers.append(f'<div><strong>{h(r["title"])}</strong><span class="links">{record_links(r)}</span></div>')
    n = sum(len(data[k]['sources'])+len(data[k]['archive']) for k in refs)
    if n==1:
        return mini_links(refs)
    return ('<details class="sources"><summary>Sources and AATF coverage <span class="counter">'+str(n)+
            '</span></summary><div>'+''.join(answers)+'</div></details>')


def more_date(k):
    r=data[k]
    return (f'<li><time datetime="{r["date"]}">{h(stamp(r["date"]))}</time>'
            f'<div><strong>{h(r["title"])}</strong><p>{h(r["detail"])}</p>'
            f'<span class="links">{record_links(r,short=True)}</span></div></li>')


def cue_note(s):
    cue=s.get('film')
    if not cue:
        return ''
    sound = f'<p class="sound">{h(cue["sound"])}</p>' if cue.get('sound') else ''
    lines = ''.join(f'<p class="caption"><q>{h(line)}</q></p>' for line in cue['line'].splitlines())
    return (f'<aside class="cue"><time>{stamp_clock(cue["start"])}–{stamp_clock(cue["end"])}</time>'
            f'{lines}<p>{h(cue["move"])}</p>{sound}</aside>')


def story_notes(s):
    notes = ''.join(f'<p>{h(note)}</p>' for note in s.get('notes', []))
    return f'<div>{notes}</div>' if notes else ''


def chapter(m):
    name,slug=m['name'],m['slug']
    scenes = ''.join(f'<article class="beat" id="{slug}-{i}"><h3>{h(s["title"])}</h3>'
                     f'<p>{h(s["copy"])}</p>{story_notes(s)}{sources(s["refs"])}{cue_note(s)}</article>' for i,s in enumerate(m['scenes'],1))
    dates = ''.join(more_date(k) for k in m['also'])
    label = str(len(m['also']))+' more stories from '+name
    timed = stamp_clock(m['seconds'])
    return f'''<details class="month" id="{slug}" data-month="{m["month"]}">
     <summary><span class="monthname">{name}</span>
      <span class="overview"><strong class="full-title">{h(m["scenes"][0]["title"])}</strong><span>{h(m["summary"])}</span></span>
      {MARK}
     </summary>
     <div class="chaptercopy">
      <div class="chaptertools"><span>{len(m["scenes"])} stories · {len(m["sequence"])} in the film</span>
      <a href="#plan-{slug}">Storyboard {timed}</a></div>
      <aside class="shot"><h3>Skunky’s part</h3>
      <p>{h(m["shot"])}</p></aside>
      {scenes}
      <details class="extra side"><summary>{label}</summary><ol>{dates}</ol></details>
      <div class="chapterend"><a href="#catalog/{m["month"]}">Browse all {m["stories"]} {name} entries {ARROW}</a>
      <button class="linkButton closeChapter js" type="button">Close {name}</button></div>
     </div>
    </details>'''


def script_table(sequence):
    output = []
    for time,title,*parts in sequence:
        if len(parts)==1:
            words = '<p>'+h(parts[0])+'</p>'
        else:
            caption,move,sound,src=parts
            words = (f'<p class="spoken"><q>{h(caption)}</q></p><p>{h(move)}</p>'
                     f'<p class="sound">{h(sound)}</p>'+(mini_links(src) if src else ''))
        output.append(f'<article><time>{h(time)}</time><div><h3>{h(title)}</h3>{words}</div></article>')
    return ''.join(output)


def timing():
    rows=[]
    for m,interval in shots():
        cue_sheet = ''.join('<article>'+cue_note(s)+mini_links(s['refs'])+'</article>' for s in m['sequence'])
        rows.append(f'''<details class="runline" id="plan-{m["slug"]}">
         <summary><time>{interval}</time><strong>{m["name"]}</strong>{MARK}</summary>
         <p class="js"><a href="#rehearsal?month={m["name"]}">Preview {m["name"]} at {stamp_clock(m["sequence"][0]["film"]["start"])}</a></p>
         <p>{h(m["shot"])}</p><p>{h(m["direction"])}</p>
         <div class="cuts">{cue_sheet}</div>
         <div class="lineRefs"><span>{len(m["sequence"])} scenes</span><a href="#{m["slug"]}">Read {m["name"]} {ARROW}</a></div></details>''')
    return ''.join(rows)


def methods():
    body = ''.join(f'<tr><th scope="row"><a href="#{m["slug"]}">{m["name"]}</a></th>'
                   f'<td>{m["prior"]}</td><td>{len(m["scenes"])}</td><td>{m["inCopy"]}</td>'
                   f'<td>{len(m["also"])}</td><td>{m["stories"]}</td></tr>' for m in months)
    totals = [stats['prior'],stats['scenes'],stats['inCopy'],stats['selected']-stats['inCopy'],stats['stories']]
    return ('<div class="matrix"><table><caption class="visually-hidden">Coverage by month compared with 2025</caption>'
            '<thead><tr><th scope="col">Month</th><th scope="col">2025<br>bullets</th><th scope="col">2026<br>stories</th>'
            '<th scope="col">Main<br>text</th><th scope="col">More<br>dates</th><th scope="col">Full<br>file</th>'
            '</tr></thead><tbody>'+body+'</tbody><tfoot><tr><th scope="row">Year</th>'+
            ''.join('<td>'+str(n)+'</td>' for n in totals)+'</tr></tfoot></table></div>')


def forecast(item):
    a,b,c,ids,*urls=item
    return (f'<h3>{h(a)}</h3><p><strong>{h(b)}</strong> {h(c)}</p>'+mini_links(ids)
            + (f'<span class="links">{link(urls[0][1],urls[0][0])}</span>' if urls else ''))


def compare(a,b,c,d,refs):
    return ('<article class="evidence"><h3>'+h(a)+'</h3>'
            f'<p class="values"><strong>{h(b)}</strong><span aria-hidden="true"> → </span>'
            f'<span class="visually-hidden"> to </span><strong>{h(c)}</strong></p>'
            '<p>'+h(d)+'</p>'+mini_links(refs)+'</article>')


def metric(r):
    earlier, later = r['earlierSource'], r['laterSource']
    links = (link(earlier, 'Source for both figures') if earlier == later
             else link(earlier, 'Earlier source')+' '+link(later, 'Later source'))
    return (f'<details class="metric"><summary><strong>{h(r["measure"])}</strong>'
            f'<span>{h(r["earlier"])}</span>'
            f'<span>{h(r["later"])}</span>{MARK}</summary>'
            f'<p>{h(r["note"])}<span class="links">{links}</span></p></details>')


def story(r):
    k=r['id']
    return f'''<details class="record" id="entry-{k}" data-m="{r["month"]}" data-topic="{h(r["topic"])}" data-place="{h(r["place"])}">
     <summary><time datetime="{r["date"]}">{stamp(r["date"])}</time>
      <strong>{h(r["title"])}</strong><span class="subject">{h(r["topic"])}</span>{MARK}</summary>
     <div class="recordbody">
      <p class="itemcopy">{h(r["detail"])}</p>
      <p class="muted">{h(r["place"])} · {r["evidence"]}</p>
      <span class="links">{record_links(r,short=True)}</span>
     </div></details>'''


def art_test():
    # Keep a small visual comparison in the offline reviewer, even without the authoring cache.
    a='public/art/door-free.webp'
    b='research/reader/trace-test.png'
    return f'''<figure class="tracing">
      <div><img loading="lazy" src="{uri(a)}" alt="Approved illustration with detailed chest, eyes and line work."><b>Corrected original</b></div>
      <div><img loading="lazy" src="{uri(b)}" alt="Trace test with lost fur and eye detail."><b>SVG test · rejected</b></div>
      <figcaption>Check the eye, chest and forearm. The trace changed those shapes. Use it only to study how the parts might separate.</figcaption></figure>'''


def dial():
    # Each hour has its own tick. The static state shows November's finish.
    ticks, labels = [], []
    for hour in range(265):
        angle = -135 + 270*hour/264
        if hour % 24 == 0:
            width,length = 2.6,16
            x = 99 * math.sin(math.radians(angle))
            y = -99 * math.cos(math.radians(angle))
            labels.append(f'<text x="{x:.2f}" y="{y+6:.2f}">{hour//24}</text>')
        elif hour % 6 == 0:
            width,length = 1.4,10
        else:
            width,length = .68,5
        ticks.append(f'<path d="M0 -128v{length}" stroke-width="{width}" transform="rotate({angle:.3f})"/>')
    return ((WEB/'dial.svg').read_text().replace('<!-- ticks -->',''.join(ticks))
            .replace('<!-- labels -->',''.join(labels)))


def render(timeline):
    face = dial()
    playback_face = re.sub(r'(id="|href="#|url\(#)([a-z]+)', r'\1play-\2', face)
    sections = {r['month']:r['start'] for r in reversed(timeline)}
    picker = ''.join(opt(start, name) for name,start in reversed(sections.items()))
    parts = {
        'icon':uri('public/brand/favicon.png'),'brand':uri('public/brand/aatf.webp'),
        'trend':uri('public/brand/trendai.svg'),'hero':uri('public/art/proof-free.webp'),
        'title':h(book['title']),'arr':ARROW,'up':UP,'print':PRINT,'intro_links':mini_links('s46 s56'),
        'outline':''.join(chapter(m) for m in months),
        'month_options':''.join(opt(m['month'],m['name']) for m in months),
        'scenes':str(stats['scenes']),'guided':str(stats['guidedScenes']),'selected':str(stats['inCopy']),
        'side':str(stats['selected']-stats['inCopy']),'duration':stamp_clock(duration),'seconds':str(duration),'sub':h(book['sub']),
        'overture':script_table(book['opening']),'ending':script_table(book['finale']),
        'passes':paragraph_rows(book['passes']),'acting':paragraph_rows(book['cast']),
        'rhythm':timing(),'clockrefs':mini_links('s46 s56'),'svgtest':art_test(),
        'steps':'<ol class="order">'+''.join('<li><h3>'+h(title)+'</h3><p>'+h(copy)+'</p></li>'
                for title,copy in book['production'])+'</ol>',
        'threads':''.join(f'<h3>{h(a)}</h3><p>{h(c)}</p>'+mini_links(b) for a,b,c in book['threads']),
        'comparisons':''.join(compare(*r) for r in evidence['comparisons']),
        'forecasts':''.join(forecast(r) for r in evidence['follow']),
        'paths':''.join(f'<h3>{h(x)}</h3><p>{h(y)}</p>'+mini_links(z) for x,_,z,y in evidence['paths']),
        'scores':''.join(metric(r) for r in scores if r['comparable']),
        'exclude':''.join(metric(r) for r in scores if not r['comparable']),
        'questions':''.join('<li>'+h(s)+'</li>' for s in evidence['next']),
        'coverage':methods(),'countintro':h(metadata[0][1]),'method':paragraph_rows(metadata[1:]),
        'stories':str(len(data)),'records':''.join(story(r) for r in data.values()),
        'subjects':''.join(opt(s,s) for s in sorted({r['topic'] for r in data.values()})),
        'places':''.join(opt(s,s) for s in STAGES),
        'dial': face, 'play_dial':playback_face, 'picker':picker,
        'reel':json.dumps(timeline,ensure_ascii=False).replace('<','\\u003c'),
        'js':(WEB/'reader.js').read_text().replace('/* fermatAt */',
                (ROOT/'src/fermat.js').read_text().replace('export function ', 'function ')),
    }
    css = (WEB/'reader.css').read_text()
    for key,filename in (('black','Gotham-Black.otf'),('bold','Gotham-Bold.otf'),
                         ('mono','jetbrains.woff2'),('body','work.woff2')):
        css = css.replace('@@'+key+'@@',uri('public/fonts/'+filename))
    parts['css']=css
    template=(WEB/'template.html').read_text()
    output=re.sub(r'@@(\w+)@@',lambda match:parts[match[1]],template)
    assert '@@' not in output and '/Users/' not in output and 'atlassian.net' not in output
    (ROOT/OUT).write_text(output,encoding='utf8')
    print(OUT, (ROOT/OUT).stat().st_size, 'bytes')


if __name__=='__main__':
    validate()
    export_record(data,stats)
    render(export_markdown())
    print(stats)

