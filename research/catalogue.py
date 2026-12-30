"""Compile the AATF editorial record using only local, public material."""
from __future__ import annotations
import calendar
import csv
import datetime as dt
import io
import json
import re
import sqlite3
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT / 'research'
ARCHIVE = ROOT / 'working' / 'research' / '2026.sqlite'
NAMES = list(calendar.month_name)
LABELS = list(calendar.month_abbr)
LAST = dt.date(2026, 12, 29)
OPENING, CLOSING = 52, 28
PREFIX = {'early-additions':'a', 'middle-additions':'b', 'late-additions':'c',
          'science':'s', 'world':'w', 'models':'m'}
AATF_LINK = re.compile(r'https://news\.aatf\.ai/\?date=(\d{4}-\d\d-\d\d)&category=(news|research|social|reddit)#item-([\w-]+)')
STAGES = ['Chapter', 'More dates', 'Research']
CATEGORIES = {'primary': 'Firsthand', 'reported': 'Reporting'}
# Hand count of timeline bullets, excluding the 2025 executive summary and essays.
BASELINE = [11, 8, 11, 8, 7, 9, 4, 7, 6, 6, 8, 14]


def read(path):
    return json.loads((HERE / path).read_text(encoding='utf8'))


def dump(path, obj):
    (HERE / path).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


def tidy(s):
    return (unicodedata.normalize('NFC', s.strip()).replace('Nvidia','NVIDIA')
            .replace('GPT‑', 'GPT-').replace('ARC‑AGI', 'ARC-AGI').replace('\u00a0', ' '))


def validate_link(url):
    parts = urlsplit(url)
    assert parts.scheme == 'https' and parts.netloc and not parts.username, url
    assert not re.search(r'localhost|/Users/|127\.0\.0\.1|\.atlassian\.net|file:|token=|key=|[\s<>"]', url, re.I), url
    return url


def make_record():
    topics, mergers, edits = (read(k+'.json') for k in ['topics','merged','revisions'])
    raw, assigned = {}, {}
    for file in sorted((HERE / 'catalog').glob('*.json')):
        desk = file.stem
        for n, entry in enumerate(read(file), 1):
            k = entry.get('key', PREFIX.get(desk, desk) + str(n))
            assert k not in raw and re.fullmatch(r'[a-z][a-z\d-]+', k), k
            raw[k] = entry
    for category, keys in topics.items():
        for k in keys.split():
            assert k not in assigned, 'Duplicate category '+k
            assigned[k] = category
    assert set(assigned) == set(raw)-set(mergers), (set(raw)-set(assigned)-set(mergers), set(assigned)-set(raw))
    assert not (set(edits)-set(assigned)) and not (set(mergers)-set(raw))
    assert not (set(mergers.values())-set(assigned))
    archive = sqlite3.connect(ARCHIVE.as_uri()+'?mode=ro',uri=True) if ARCHIVE.exists() else None
    results = []
    for k, cat in assigned.items():
        row = {**raw[k], **edits.get(k,{})}
        date = dt.date.fromisoformat(row['date'])
        assert date.month == row['month'] and date.year == 2026 and date <= LAST, k
        assert row['confidence'] in CATEGORIES, k
        refs = [{'label':row.get('sourceLabel','Source'),'url':row['source']}]
        refs.extend(row.get('extra', []))
        refs.extend({'label':a,'url':b} for a,b in row.get('links',{}).items())
        seen, sources, archive_links = set(), [], []
        for ref in refs:
            url = validate_link(ref['url'])
            if url.rstrip('/') in seen:
                continue
            seen.add(url.rstrip('/'))
            sources.append({'label':ref['label'], 'url':url})
        for sibling in [row] + [raw[i] for i,j in mergers.items() if j == k]:
            for link in [sibling.get('archive', ''), *sibling.get('archives', [])]:
                if not link or link in archive_links:
                    continue
                match = AATF_LINK.fullmatch(link)
                assert match, (k, link)
                if archive:
                    assert archive.execute('SELECT 1 FROM items WHERE report=? AND cat=? AND id=?',match.groups()).fetchone(), (k,link)
                archive_links.append(link)
        results.append(dict(id=k, date=date.isoformat(), month=date.month, topic=cat,
                            title=tidy(row['title']), detail=tidy(row['detail']),
                            evidence=CATEGORIES[row['confidence']], sources=sources, archive=archive_links))
    if archive:
        archive.close()
    return sorted(results, key=lambda x:(x['date'], x['title']))


def readable(point, settling):
    captions = point['line'].split('\n') if point.get('cues') else [point['line']]
    assert len(captions)==len(point['shown']), point
    # A continuous shot needs one settling interval. A new caption on the same
    # picture can use its whole interval. Subtracting fractional times late in
    # the reel can turn 3.6 seconds into 3.599999999999909.
    return all(until > shown and len(caption.split())*60 <= 150*round(
        until-shown-max(0,settling-max(0,shown-point['start'])),6)
        for caption,(shown,until) in zip(captions,point['shown']))


def compile_outline():
    records = make_record()
    data = {r['id']:r for r in records}
    months, assigned = [], {}
    cursor = OPENING
    for month in range(1,13):
        m = read('outline/%02d.json'%month)
        assert month == m['month']
        scenes = [dict(title=m['title'],copy=m['copy'],refs=m['refs'],film=m.get('film'),
                       notes=m.get('notes', []))] + m['beats']
        sequence = sorted((s for s in scenes if s.get('film')),key=lambda b:b['film']['order'])
        assert len(sequence) >= 4
        # A film's first action may precede the lead story of the reading edition.
        if 'feature' in m:
            feature = next(s for s in scenes if m['feature'] in s['refs'])
            scenes = [feature] + [s for s in scenes if s is not feature]
        assert m['indexTitle']==scenes[0]['title'], m['indexTitle']
        first_second = cursor
        for i, scene in enumerate(sequence,1):
            point = scene['film']
            # A brief first or second visit may share a story across the
            # month. The reading budget still applies to each visit.
            repeats = ('option' in point and
                       sum(b['film'].get('option') == point['option'] for b in sequence) > 1)
            # The November montage carries one continuous camera and shade
            # across the short visits. Each still has a separate reading budget.
            floor,settle = (3,.8) if m.get('montage') else (5 if repeats else 6,1.5)
            assert point['order']==i and point['seconds']>=floor and point['move']
            point['start'] = cursor
            cursor += point['seconds']
            # Two scenes may share a half second. Behind them it is whole again.
            cursor = int(cursor) if cursor%1==0 else cursor
            point['end'] = cursor
        assert cursor-first_second==m['seconds'], month
        # A story with several captions gives the time of each in the shot. In
        # one continuous shot that may be a little before or after its cut.
        # Every caption is measured by how long it stands.
        cues = [(point,cue['at']) for s in sequence for point in [s['film']]
                for cue in point.get('cues') or [dict(at=0)]]
        assert cues[0][1]>=0
        times = [point['start']+at for point,at in cues]+[cursor]
        for (point,at),shown,until in zip(cues,times,times[1:]):
            point.setdefault('shown',[]).append((shown,until))
        # December cuts between whole seconds, so the rounded times can take most of a second from
        # a shot. Its cue sheet says how long each one really stands.
        if month == 12:
            sheet = json.loads((ROOT / 'art/december/cues.json').read_text())
            # Several stories can share the last long shot. `within` says how far into the
            # shot of the story before it each further one starts.
            starts,cuts = iter(s['start'] for s in sheet['shots']),[]
            for scene in sequence:
                inside = scene['film'].get('within')
                cuts.append(shot+inside if inside else (shot := next(starts)))
            assert next(starts,None) is None
            cuts.append(sheet['duration'])
            for scene,a,b in zip(sequence,cuts,cuts[1:]):
                point = scene['film']
                point['shown'] = [(point['start'],max(point['end'],round(point['start']+b-a,6)))]
        for scene in sequence:
            assert readable(scene['film'], .8 if m.get('montage') else 1.5), scene['film']
        m['sequence'] = sequence
        ballot = {}
        for b in scenes:
            assert b['refs'] and len(set(b['refs'])) == len(b['refs'])
            option = (b.get('film') or {}).get('option')
            for ref in b['refs']:
                assert data[ref]['month']==month, (month,ref)
                # A film can return to its own story. Both visits carry the
                # same ballot number, and the catalog counts the story once.
                assert ref not in assigned or option and ballot.get(ref)==option, (month, ref)
                assigned[ref] = STAGES[0]
                ballot[ref] = option
        for ref in m['also']:
            assert ref not in assigned and data[ref]['month']==month, (month, ref)
            assigned[ref] = STAGES[1]
        m['also'].sort(key=lambda k: data[k]['date'])
        m['scenes'] = scenes
        m['name'] = NAMES[month]
        m['slug'] = m['name'].lower()
        m['inCopy'] = len({k for b in scenes for k in b['refs']})
        m['selected'] = m['inCopy'] + len(m['also'])
        m['stories'] = sum(row['month'] == month for row in records)
        m['prior'] = BASELINE[month-1]
        m['words'] = sum(len(p.split()) for b in scenes for p in (b['title'], b['copy'], *b.get('notes', [])))
        months.append(m)
    for r in records:
        r['place'] = assigned.get(r['id'], STAGES[2])
    stats = {k:sum(m[k] for m in months) for k in ['inCopy','selected','stories','prior','words']}
    stats.update(scenes=sum(len(m['scenes']) for m in months),
                 daily=sum(bool(r['archive']) for r in records),
                 links=sum(len(r['archive']) for r in records),
                 firsthand=sum(r['evidence']==CATEGORIES['primary'] for r in records),
                 sources=len({s['url'] for r in records for s in r['sources']}),
                 guidedScenes=sum(len(m['sequence']) for m in months),
                 guidedSeconds=cursor+CLOSING, through=LAST.isoformat())
    return months, data, stats


def export_record(data,stats):
    records = list(data.values())
    dump('2026-catalog.json',dict(summary=stats,records=records))
    out = io.StringIO()
    sheet = csv.writer(out)
    sheet.writerow(['Date','Month','Section','Subject','Event','Summary','Evidence','Source',
                    'AATF edition','Additional sources','Related AATF coverage','ID'])
    for r in records:
        cells = [r['date'], NAMES[r['month']],r['place'],r['topic'],r['title'],r['detail'],
                r['evidence'],r['sources'][0]['url'],(r['archive'] or [''])[0],
                '\n'.join(s['url'] for s in r['sources'][1:]),'\n'.join(r['archive'][1:]),r['id']]
        sheet.writerow([("'" if x.lstrip().startswith(('=','+','-','@')) else '')+x for x in cells])
    (HERE/'2026-catalog.csv').write_text(out.getvalue(), encoding='utf-8-sig', newline='')


if __name__ == '__main__':
    months,data,stats = compile_outline()
    export_record(data,stats)
    print(stats)
    print('Month / sections / entries in text / with more dates / research file')
    for m in months:
        print(m['name'],len(m['scenes']),m['inCopy'],m['selected'],m['stories'])

