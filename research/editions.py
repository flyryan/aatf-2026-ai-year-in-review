"""Plain-text companion outputs. The HTML reader is built from the same data."""
import csv
from catalogue import CLOSING
from documents import (
    HERE, book, months, evidence, stats, scores, data, duration, shots, metadata,
    stamp_clock, stamp, mini_links, md_link, record_links, window, origin
)


def refs(ids):
    return mini_links(ids, html=False)


def textfile(name, entries):
    (HERE/name).write_text('\n\n'.join(x.rstrip() for x in entries if x).strip()+'\n',encoding='utf8')


def outline():
    doc = ['# '+book['title'],f'Working outline · {window}',
           book['intro']+' '+refs('s46 s56'),
           f'The film follows {stats["guidedScenes"]} stories across twelve months. The reading edition has {stats["scenes"]} stories and {stats["inCopy"]} source-linked entries in the main text. Another {stats["selected"]-stats["inCopy"]} appear in the monthly reading lists. The file ends on December 29.',
           '[Read the outline](https://flyryan.github.io/aatf-2026-ai-year-in-review/outline.html) · [Production plan](production-plan.md) · [Timed captions](2026-screen-script.md) · [Evidence and forecasts](2026-comparisons.md) · [Complete catalog](2026-catalog.csv)',
           '## The year at a glance',
           '| Month | Lead | What else happened |\n| --- | --- | --- |\n'+'\n'.join(
               f'| [{m["name"]}](#{m["slug"]}) | {m["indexTitle"]} | {m["summary"]} |' for m in months)]
    for m in months:
        doc.extend(['---', '## '+m['name']])
        for s in m['scenes']:
            paragraphs=[s['copy'],*s.get('notes', [])]
            links=(' · '.join(record_links(data[k],False) for k in s['refs'])
                   if s.get('notes') else refs(s['refs']))
            doc.extend(['### '+s['title'],*paragraphs[:-1],paragraphs[-1]+' '+links])
        doc.append('### More from '+m['name'])
        doc.append('\n'.join('- **'+stamp(data[k]['date'])+'** · '+data[k]['title']+'. '+
                             record_links(data[k],False,short=True) for k in m['also']))
    doc.extend(['---','## Where the story ends',
                'Scientists using AI estimated they saved eight hours a week. Skunky opens his 2027 notebook as the daily archive comes into view.',
                '[Questions for 2027 and the evidence behind them](2026-comparisons.md#questions-for-2027) · [Daily archive]('+origin+')'])
    textfile('2026-outline.md',doc)


def production():
    doc=['# '+book['title']+' · Production plan',
         f'The timed script runs **{stamp_clock(duration)}**. Give viewers time to read each headline and follow the action. Opening the sources or playing the puzzle pauses the clock. The plan was written before the film was finished. [The film](https://2026.aatf.ai/) runs 39:32, with a look back at 2025 in front and a longer ending.',
         book['sub'],'[Timed script for the entire sequence](2026-screen-script.md) · [Shot list for editing](2026-shot-list.csv)',
         '## How to pace the year',
         'Give the year’s biggest developments enough time to show what changed, who had access and what happened next. Readers can pause to explore the rest of each chapter. Keep one sentence or one numerical comparison in focus at a time. Read mode retains context, limitations, dates and evidence. Pause for interaction or reading, and resume at the same instant.',
         *['**'+a+'**  \n'+b for a,b in book['passes']],
         '## First 52 seconds']
    for time,title,line,move,sound,src in book['opening']:
        doc.extend(['### '+time+' · '+title,'> '+line,move,'*'+sound+'*'+(' '+refs(src) if src else '')])
    doc.extend(['## Chapter plan','Times are targets for the uninterrupted path. Leave the final frame of each chapter available until the reader moves on in manual mode. Each quotation below is a possible chapter line. The full running order is in the timed script.'])
    doc.append('**ARC-AGI-3** · [Windmill route and chapter handoffs](windmill.md). Keep the marble where the last shot left it. Change the puzzle shots of March, July and August together.')
    for m,period in shots():
        doc.extend(['### '+period+' · '+m['name']+' · '+m['indexTitle'],
                    '> '+m['caption'],m['shot'],m['direction']+' '+refs(m['spot']),
                    '[Read the '+m['name']+' outline](2026-outline.md#'+m['slug']+')'])
    doc.extend(['## Final 28 seconds', *[f'**{time} · {headline}**  \n{body}' for time,headline,body in book['finale']],
                '## What returns', *['**'+a+'**\n\n'+c+' '+refs(b) for a,b,c in book['threads']],
                '## Animation tests', *['**'+a+'**  \n'+b for a,b in book['cast']],
                '**Give each scene its own sound**', *book['soundChecks'],
                '## Production order', *[f'{j}. **{a}**  \n   {b}' for j,(a,b) in enumerate(book['production'],1)],
                '[Evidence, comparisons and limits](2026-comparisons.md) · [All research](2026-catalog.csv)'])
    textfile('production-plan.md',doc)


def comparisons():
    doc = ['# '+book['title']+' · Evidence',f'Editorial checks · {window}',
           '## Comparisons worth showing']
    for a,b,c,d,e in evidence['comparisons']:
        doc.extend(['### '+a,f'**{b} → {c}**  \n{d} {refs(e)}'])
    doc.append('## Last year’s forecasts')
    for title,end,copy,k,*external in evidence['follow']:
        links = refs(k)
        if external:
            links += ' · '+md_link(external[0][1],external[0][0])
        doc.extend(['### '+title, '**'+end+'** '+copy+' '+links])
    for a,b,c,d in evidence['paths']:
        doc.extend(['### '+a, d+' '+refs(c)])
    doc.append('## Year-over-year evidence')
    for state in [True,False]:
        doc.append('### Measures with a usable comparison' if state else '### Excluded from growth charts')
        rows=['| Measure | Earlier | Later | Interpretation |','| --- | --- | --- | --- |']
        for s in scores:
            if s['comparable'] != state:
                continue
            rows.append('| '+' | '.join([s['measure'],md_link(s['earlierSource'],s['earlier']),md_link(s['laterSource'],s['later']),s['note']])+' |')
        doc.append('\n'.join(rows))
    doc += ['## Questions for 2027','\n'.join('- '+x for x in evidence['next']),'## Coverage check']
    rowset = ['| Month | 2025 bullets | 2026 stories | Entries in main text | More dates | Full catalog |','| --- | ---: | ---: | ---: | ---: | ---: |']
    rowset += ['| '+' | '.join(map(str,[m['name'],m['prior'],len(m['scenes']),m['inCopy'],len(m['also']),m['stories']]))+' |' for m in months]
    rowset.append('| **Year** | '+ ' | '.join(map(str,[stats['prior'],stats['scenes'],stats['inCopy'],stats['selected']-stats['inCopy'],stats['stories']]))+' |')
    doc += ['\n'.join(rowset), *['**'+a+'**  \n'+b for a,b in metadata],
            '[Source manifest](https://news.aatf.ai/data/index.json) · [Mathematics notes](checks/math.md) · [Measurement notes](checks/scorecard.md) · [Catalog](2026-catalog.csv)']
    textfile('2026-comparisons.md',doc)


def screen_script():
    timeline = []
    doc = ['# '+book['title']+' · Screen script',
           f'Proposed uninterrupted runtime of {stamp_clock(duration)}. Each quotation is a proposed caption. The paragraph below it describes the picture. Use the source links for evidence and the full reading edition for context.',
           'Allow 0.8 seconds to settle in the November montage and 1.5 seconds elsewhere. After that, no caption requires more than 150 words per minute. Longer pauses, reading a source or trying an interaction extend the running time.',
           '[Editorial outline](2026-outline.md) · [Production plan](production-plan.md) · [Editing list](2026-shot-list.csv)',
           '## Opening']
    rows = [['Chapter','In (hh:mm:ss)','Out (hh:mm:ss)','Seconds','On screen','Staging','Sound','Catalog IDs','Source links']]
    def shot(name,start,end,line,staging,sound,ids,cues=None,settling=1.5,until=None):
        time_in,time_out=stamp_clock(start),stamp_clock(end)
        clock='s56' in ids
        if clock:
            ids=['s46','s56']
        captions=line.split('\n')
        if cues:
            assert not clock and not cues[0].get('append')
            cuts=[start+cue['at'] for cue in cues]+[until or end]
        else:
            cuts=[start,start+8,until or end] if clock else [start,until or end]
        assert len(captions)==len(cuts)-1
        for caption,a,b in zip(captions,cuts,cuts[1:]):
            # A continuous shot needs one settling interval. A new
            # caption on the same picture can use its whole interval.
            settle=max(0,settling-max(0,a-start))
            # Subtracting fractional cue times late in the reel can turn
            # 3.6 seconds into 3.599999999999909. Compare at microsecond precision.
            available=round(b-a-settle,6)
            assert b > a and len(caption.split())*60 <= 150*available, (name, caption)
        timeline.append(dict(month=name, start=start, end=end, line=line,
                             direction=staging, sound=sound, refs=mini_links(ids),
                             clock=clock))
        if cues:
            changes=[]
            for caption,cue in zip(captions,cues):
                text=changes[-1]['text']+' '+caption if cue.get('append') else caption
                changes.append(dict(at=cue['at'],text=text))
            timeline[-1]['cues']=changes
        rows.append([name,'00:'+time_in,'00:'+time_out,end-start,line,staging,sound,', '.join(ids),
                     '\n'.join(data[k]['sources'][0]['url'] for k in ids)])
        doc.append('**'+time_in+'–'+time_out+'** · '+str(end-start)+' seconds')
        for caption,a in zip(captions,cuts):
            if a!=start:
                doc.append('**'+stamp_clock(a)+'**'+(' · November run complete' if clock else ''))
            if caption:
                doc.append('> '+caption)
        doc.append(staging+(' *'+sound+'*' if sound else '')+(' '+refs(ids) if ids else ''))
    def span(time):
        return [int(x.split(':')[0])*60+int(x.split(':')[1]) for x in time.split('–')]
    for t,title,line,move,sound,key in book['opening']:
        a,b=span(t)
        shot('Opening',a,b,line,move,sound,key.split())
    for m,interval in shots():
        doc.append('## '+m['name'])
        for s in m['sequence']:
            r=s['film']
            shot(m['name'],r['start'],r['end'],r['line'],r['move'],r.get('sound',''),s['refs'],
                 r.get('cues'),.8 if m.get('montage') else 1.5,r['shown'][-1][1])
    doc.append('## End credits')
    for t,title,body in book['finale']:
        a,b=span(t)
        shot('Close',duration-CLOSING+a,duration-CLOSING+b,'Explore AI News Daily' if b==CLOSING else '',body,'',[])
    assert all(row[2]==nxt[1] for row,nxt in zip(rows[1:],rows[2:]))
    assert sum(row[3] for row in rows[1:])==duration
    textfile('2026-screen-script.md',doc)
    with (HERE/'2026-shot-list.csv').open('w',encoding='utf-8-sig',newline='') as f:
        csv.writer(f).writerows(rows)
    return timeline


def export_markdown():
    outline()
    comparisons()
    production()
    return screen_script()
