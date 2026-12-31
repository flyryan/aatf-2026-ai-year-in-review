#!/usr/bin/env python3
"""Write behind/data/history.json, the exposure sheet of the production: one row for each change.

  python3 tools/behind/history.py PUBLIC-CHECKOUT [REF]

It reads the public repository, whose commit IDs the page links to. Merges are left out. A row has
the ID, the minute, the columns that the change touched, as bits, and the first line of its message.
"""
import json, re, subprocess, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

MONTHS = 'january february march april may june july august september october november december'.split()
COLUMNS = ['Opening', *(m[:3].title() for m in MONTHS), 'Astra', 'Claude', 'Ending', 'Sound', 'Player', 'Story', 'Tests']
EASTERN = ZoneInfo('America/New_York')
AT = {name: i for i, name in enumerate(COLUMNS)}
FOLDERS = {**{m: m[:3].title() for m in MONTHS}, 'riemann': 'Nov', 'navier': 'Sep', 'previously': 'Opening', 'windmill': 'Mar',
           'astra': 'Astra', 'opus': 'Claude', 'ending': 'Ending', 'lamp': 'Ending'}
SOUND = re.compile(r'\.(m4a|flac|wav|abc|mid|ogg)$|foley|audio|sound|/score|music|mix\.py')
OPENING = re.compile(r'(vortex|opening|terminals|studio|tumbler|art/overture)')


def columns(path):
    found = set()
    parts = path.split('/')
    name = parts[1] if parts[0] in ('src', 'art', 'public', 'tools') and len(parts) > 2 else ''
    if name in FOLDERS:
        found.add(FOLDERS[name])
    elif '/' not in path and path.endswith('.html') and path[:-5] in FOLDERS:
        found.add(FOLDERS[path[:-5]])
    elif path.startswith(('src/overture/', 'art/overture/', 'public/overture/')):
        found.add('Opening' if OPENING.search(path) else 'Player')
    elif path.startswith(('worker/', 'art/peek/', 'public/peek/')):
        found.add('Player')
    if SOUND.search(path):
        found.add('Sound')
    if path.startswith('research/') or path.startswith('AATF-'):
        found.add('Story')
    if path.startswith('tests/'):
        found.add('Tests')
        for word, column in FOLDERS.items():
            if parts[-1].startswith(word):
                found.add(column)
    return found


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ref = sys.argv[2] if len(sys.argv) > 2 else 'main'
    log = subprocess.run(['git', '-C', sys.argv[1], 'log', '--reverse', '--date-order', '--no-merges', '--name-only',
                          '--format=\x1e%H\x1f%aI\x1f%s', ref], capture_output=True, text=True, errors='replace', check=True).stdout
    rows = []
    for entry in log.split('\x1e')[1:]:
        head, *files = entry.split('\n')
        sha, when, subject = head.split('\x1f')
        if subject.startswith('Bring the public copy up'):
            continue
        mask = 0
        for file in filter(None, files):
            for column in columns(file):
                mask |= 1 << AT[column]
        rows.append([sha[:10], datetime.fromisoformat(when).astimezone(EASTERN).strftime('%Y-%m-%dT%H:%M'), mask, subject])
    # Work done side by side came in by merges. The sheet runs by the clock.
    rows.sort(key=lambda row: row[1])
    out = Path(__file__).resolve().parents[2] / 'behind/data/history.json'
    out.write_text(json.dumps({'columns': COLUMNS, 'rows': rows}, ensure_ascii=False, separators=(',', ':')) + '\n')
    empty = sum(not r[2] for r in rows)
    print(len(rows), 'changes,', empty, 'in no column,', out.stat().st_size // 1024, 'KB')
    for i, name in enumerate(COLUMNS):
        hit = [r for r in rows if r[2] >> i & 1]
        print(f'{name:8} {len(hit):4}  first {hit[0][1] if hit else "never"}')


main()
