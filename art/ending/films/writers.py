"""The writers and the handwriting typefaces of the paper town, for the credits
in the ending's own page (the film's page has them at the story itself). From
art/opus/writing-sources.txt:  python3 art/ending/films/writers.py"""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[3]
lines,hands=(root/'art/opus/writing-sources.txt').read_text().split('\nHANDS (')
rows=lambda s:[r.split(' | ') for r in s.strip().split('\n')[2:] if r.strip()]
writers=[[who,work,year,link] for who,work,year,link,_ in rows(lines)]
seen=[];[seen.append(w) for w in writers if w not in seen]
fonts=[[name,right,licence,link] for name,right,licence,link in rows('HANDS ('+hands)]
line=lambda r:json.dumps(r,ensure_ascii=False)
(root/'src/ending/after/writers.json').write_text('{"writers":[\n'+',\n'.join(map(line,seen))+'\n],"fonts":[\n'+',\n'.join(map(line,fonts))+'\n]}\n')
print(len(writers),'quotations,',len({(w[0],w[1]) for w in writers}),'works,',len(seen),'rows,',len(fonts),'typefaces')
