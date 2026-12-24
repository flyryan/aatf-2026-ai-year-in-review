"""Every field recording of the film with its maker and its page, for the credits
under Sources. Read from the sound logs in art/, so that a new sound is credited
as soon as it is logged:  python3 art/ending/films/recordings.py
Says how many there are, and stops at one without a title or a maker."""
import json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[3]
link=re.compile(r'https://(?:freesound\.org/people/[^/ ]+/sounds/\d+/|bigsoundbank\.com/[a-z0-9-]+\.html)')
found={}
def add(url,title,who):
    e=found.setdefault(url,[None,None])
    e[0]=e[0] or title; e[1]=e[1] or who
def walk(o):
    if isinstance(o,dict):
        if link.fullmatch(str(o.get('url'))):
            assert o.get('license')=='CC0-1.0',o
            add(o['url'],o['title'],o['who'])
        for v in o.values():walk(v)
    elif isinstance(o,list):
        for v in o:walk(v)
logs=[p for p in sorted((root/'art').rglob('*')) if p.suffix in('.md','.json','.txt') and p.is_file()]
for p in logs:
    s=p.read_text(errors='ignore')
    if not link.search(s):continue
    if p.suffix=='.json':walk(json.loads(s));continue
    for m in link.finditer(s):
        a=s.rfind('\n',0,m.start())+1;b=s.find('\n',m.end());line=s[a:b if b>0 else len(s)];url=m.group(0)
        t=re.search(r'\[([^\]]+)\]\('+re.escape(url)+r'\)(?: by ([^|]+?)(?= \||$))?',line)
        if t:
            title,who=t.group(1),t.group(2)
            if not who and ' by ' in title:title,who=title.rsplit(' by ',1)
            elif not who and ', ' in title:who,title=title.split(', ',1)
        else:
            t=re.search(r'(?:^|[.:] )([^.:]+(?:\.(?:wav|ogg|mp3))?) by ([^,]+), CC0, '+re.escape(url),line)
            title,who=t.groups() if t else (None,None)
        add(url,title and title.strip(),who and who.strip().rstrip(','))
bad=[u for u,(t,w) in found.items() if not t or not w]
if bad:sys.exit('No title or maker for '+', '.join(bad))
clean=lambda t:re.sub(r'\.(wav|mp3|ogg|WAV)$','',t)
rows=sorted(([clean(t),w,u] for u,(t,w) in found.items()),key=lambda r:(r[1].lower(),r[0].lower()))
(root/'src/ending/after/recordings.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False) for r in rows)+'\n]\n')
print(len(rows),'recordings by',len({r[1] for r in rows}),'people')
