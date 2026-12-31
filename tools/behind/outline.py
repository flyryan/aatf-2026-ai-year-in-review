# python outline.py IN.json OUT.json   Writes the lettering of a tape as outlines, so that no typeface goes along.
import io,json,re,sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
files={('Gotham',900):'tools/public-copy/stand-in/Black.otf',('Gotham',700):'tools/public-copy/stand-in/Bold.otf',('Jet',0):'public/fonts/jetbrains.woff2',('Work',0):'public/fonts/work.woff2'}
cache={}
def face(family,weight):
    key=(family,weight if family=='Gotham' else 0)
    if key not in files:return None
    if key not in cache:
        t=TTFont(files[key]);t.flavor=None;b=io.BytesIO();t.save(b)
        cache[key]=(t,t.getGlyphSet(),hb.Font(hb.Face(b.getvalue())),t['head'].unitsPerEm)
    return cache[key]
d=json.load(open(sys.argv[1]));names=d['names'];state=[{'font':'10px sans-serif','textAlign':'start'}];left=[]
fill=names.index('fill')
for c in d['calls']:
    n=names[c[0]] if c[0]>=0 else ''
    if n=='save':state.append(dict(state[-1]))
    elif n=='restore' and len(state)>1:state.pop()
    elif n in('font','textAlign','letterSpacing'):state[-1][n]=c[2]
    elif n in('fillText','strokeText'):
        s=state[-1];m=re.match(r'(?:(\d+|bold|normal) )?([\d.]+)px (.*)',s['font'])
        weight={'bold':700,'normal':400,None:400}.get(m[1]) or int(m[1]);size=float(m[2]);family=m[3].split(',')[0].strip(' "')
        f=face(family,weight)
        if not f:left.append([c[2],s['font']]);continue
        t,glyphs,font,em=f;k=size/em;text,x,y=c[2:5]
        b=hb.Buffer();b.add_str(text);b.guess_segment_properties();hb.shape(font,b)
        space=float(s.get('letterSpacing','0px')[:-2]);wide=sum(p.x_advance*k+space for p in b.glyph_positions)
        fit=min(1,c[5]/wide) if len(c)>5 else 1
        x-={'center':.5,'right':1,'end':1}.get(s['textAlign'],0)*wide*fit
        pen=SVGPathPen(glyphs,ntos=lambda v:('%.2f'%v).rstrip('0').rstrip('.'))
        order=t.getGlyphOrder();at=0
        for i,p in zip(b.glyph_infos,b.glyph_positions):
            glyphs[order[i.codepoint]].draw(TransformPen(pen,(k*fit,0,0,-k,x+(at+p.x_offset*k)*fit,y-p.y_offset*k)));at+=p.x_advance*k+space
        d['paths'].append([['svg',pen.getCommands()]])
        c[:]=[fill if n=='fillText' else names.index('stroke'),c[1],{'p':len(d['paths'])-1}]
def short(v):
    if isinstance(v,float):return int(v) if v==int(v) else round(v,3) if abs(v)>=1 else float('%.4g'%v)
    if isinstance(v,list):return [short(x) for x in v]
    if isinstance(v,dict):return {k:short(x) for k,x in v.items()}
    return v
json.dump(short(d),open(sys.argv[2],'w'),separators=(',',':'),ensure_ascii=False)
print('left as text:',left)
