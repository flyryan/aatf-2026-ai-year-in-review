"""Local HTML, Markdown and CSV editions of the AATF editorial file."""
import base64
from html import escape as h
from urllib.parse import urlsplit
from catalogue import (ROOT, HERE, NAMES, LABELS, LAST, STAGES, read, OPENING, CLOSING,
                       export_record, compile_outline, validate_link, dump)

months, data, stats = compile_outline()
book = read('treatment.json')
evidence = read('evidence.json')
scores = read('checks/scorecard.json')
duration = sum(m['seconds'] for m in months) + OPENING + CLOSING
OUT = 'AATF-2026-Editorial-Outline.html'
WEB = HERE/'reader'
print_name = book['title']
origin = 'https://news.aatf.ai/'
window = 'January 1 through December 27, 2026'
metadata = [
    ('What the counts mean',
     f'The 2025 timeline contained {stats["prior"]} bullets. The reading edition has {stats["scenes"]} stories drawing on {stats["inCopy"]} catalog entries. The film follows {stats["guidedScenes"]} of the stories. The dated lists add {stats["selected"]-stats["inCopy"]} more. Another {stats["stories"]-stats["selected"]} remain in the research file. A scene can cover several events. These editorial counts say how much we chose to cover. They cannot measure the speed of AI progress.'),
    ('How we built the file',
     'We indexed all four AI News Daily feeds for 357 consecutive coverage dates. Separate reviews covered models, software and media, science and medicine, and the businesses and communities affected. Further passes checked every four-month stretch for gaps, then checked the chapter copy against the evidence. We combined duplicate accounts of the same event and kept follow-up results with new evidence.'),
    ('What a date means',
     'The catalog uses the date of the release, announcement, paper or update described. When a later report revealed an earlier event, both dates appear where the difference matters. AATF links point to the edition that carried the story or relevant context. The January 2 through December 24 editions cover the preceding days in US Eastern time.'),
    ('What a source means',
     f'{stats["daily"]} of {stats["stories"]} entries have matching AATF coverage. The remaining {stats["stories"]-stats["daily"]} come from public sources outside the index. “Firsthand” identifies an original report, release, filing, paper, verification record or participant. A company’s result can be firsthand and still await independent testing. “Reporting” identifies journalism. A few publishers require a subscription, sign-in or browser check.'),
    ('Why the totals differ',
     'The index lists 563,622 item slots. The available files contain 563,618 rows and 545,774 distinct item IDs. Four feeds are one row short of their manifest totals. They are the January 13 social feed, the February 5 news and research feeds and the April 12 social feed. Reposts, repeated records and follow-ups mean even unique IDs overcount distinct events.'),
    ('What still needs review',
     'December is open. The final pass needs December 24–31 coverage and the January 1 edition. Recheck the mathematical statements and errata, independent reviews, legal outcomes, access conditions, financial disclosures and final figures before publication. The verification notes describe public records. We did not rerun the mathematical proofs locally.')
]
names = {
    'openai.com':'OpenAI','claude.com':'Anthropic','anthropic.com':'Anthropic','deepmind.google':'Google DeepMind',
    'google.com':'Google','blog.google':'Google','research.google':'Google Research','nvidia.com':'NVIDIA',
    'pubmed.ncbi.nlm.nih.gov':'PubMed','hai.stanford.edu':'Stanford HAI','stanford.edu':'Stanford',
    'sec.gov':'SEC filing','agibot.com':'AGIBOT','microsoft.com':'Microsoft','microsoft.ai':'Microsoft',
    'newsroom.trendmicro.com':'TrendAI','github.com':'GitHub','arcprize.org':'ARC Prize',
    'arxiv.org':'arXiv','nature.com':'Nature','newsroom-deezer.com':'Deezer','doi.org':'Science',
    'terrytao.wordpress.com':'Terence Tao','fda.gov':'FDA','metr.org':'METR','bostondynamics.com':'Boston Dynamics',
    'ai.sony':'Sony AI','theguardian.com':'The Guardian','theinformation.com':'The Information','facebook.com':'Meta',
    'about.fb.com':'Meta','ai.meta.com':'Meta','research.meta.ai':'Meta','aboutamazon.com':'Amazon','suno.com':'Suno',
    'news.mit.edu':'MIT','math.mit.edu':'Andrew Sutherland, MIT',
    'leanprover-community.github.io':'Lean and Mathlib','claymath.org':'Clay Mathematics Institute',
    'alpo.ge':'Levent Alpöge','molecule.one':'Molecule.one','tesla.com':'Tesla','x.com':'X',
    'kimi.com':'Moonshot AI','steipete.me':'Peter Steinberger','openclaw.ai':'OpenClaw','nasa.gov':'NASA',
    'techcrunch.com':'TechCrunch','the-decoder.com':'The Decoder','arstechnica.com':'Ars Technica',
    'darioamodei.com':'Dario Amodei','huggingface.co':'Hugging Face','epoch.ai':'Epoch AI',
    'aivi.org':'AIVI','cursor.com':'Cursor','apple.com':'Apple','stripe.dev':'Stripe','news.lenovo.com':'Lenovo',
    'googleblog.com':'Google','waymo.com':'Waymo','swissre.com':'Swiss Re','youtube.com':'YouTube',
    'blog.youtube':'YouTube','news.samsung.com':'Samsung','figma.com':'Figma','figure.ai':'Figure',
    'thinkingmachines.ai':'Thinking Machines','blog.mozilla.org':'Mozilla','deepseek.com':'DeepSeek',
    'ramp.com':'Ramp','menlovc.com':'Menlo Ventures','getdx.com':'DX','crunchbase.com':'Crunchbase',
    'gaceta.unam.mx':'UNAM','gov.ca.gov':'California','pib.gov.in':'Government of India','consilium.europa.eu':'EU Council',
    'alzheimers.org.uk':'Alzheimer’s Society','lighthousereports.com':'Lighthouse Reports','math.inc':'Math, Inc.',
    'erdosproblems.com':'Erdős Problems','en.wikipedia.org':'English Wikipedia','seed.bytedance.com':'ByteDance',
    'qwen.ai':'Qwen','minimax.io':'MiniMax','mistral.ai':'Mistral','docs.github.com':'GitHub','dmscdn.vuelio.co.uk':'Court of Appeal',
    'pewresearch.org':'Pew Research','spacex.com':'SpaceX','ir.spacex.com':'SpaceX','sc.com':'Standard Chartered',
    'legiscan.com':'LegiScan','cac.gov.cn':'Cyberspace Administration of China','blog.modelcontextprotocol.io':'MCP',
    'news.skhynix.com':'SK hynix','korea.kr':'Government of Korea','dockets.justia.com':'Court docket',
    'oag.ca.gov':'California Attorney General','newsroom.ibm.com':'IBM','ai-act-service-desk.ec.europa.eu':'European Commission',
    'pmhayden.github.io':'Patrick Hayden','pub.sakana.ai':'Sakana AI',
    'ollama.com':'Ollama','ai-2027.com':'AI 2027','xenaproject.wordpress.com':'Xena',
    'worldlabs.ai':'World Labs','runway.com':'Runway','techcrunch.com':'TechCrunch',
    'mathandai.org':'Mathematicians’ declaration','transcripts.un.org':'UN Security Council',
    'pmc.gov.au':'Australian government','presidency.ucsb.edu':'American Presidency Project',
}
names_by_id = {'tabs':'Boris Cherny','openai-slowed':'Sam Altman','m2':'Anthropic','m46':'Runway','s51':'OpenAI','eth':'OpenAI',
               'abc':'MIT verification','s66':'MIT verification','s67':'MIT verification','short':'MIT verification',
               'withdraw':'OpenAI','beal':'OpenAI','sphere':'OpenAI','vp':'OpenAI','s60':'Buckmaster and Alpöge'}


def byline(url, key=''):
    host = urlsplit(url).hostname.removeprefix('www.')
    while host:
        if host in names:
            break
        if host.count('.') < 2:
            return names_by_id.get(key, host)
        host = host.split('.',1)[1]
    return names_by_id.get(key, names.get(host,host))


def identify(k):
    r = data[k]
    return byline(r['sources'][0]['url'], k)


def stamp(date):
    _,m,d = map(int,date.split('-'))
    return f'{LABELS[m]} {d}'


def stamp_clock(n):
    # A second caption within the same shot can fall between beats.
    if n%1:
        return f'{int(n//60):02d}:{n%60:05.2f}'
    return f'{n//60:02d}:{n%60:02d}'


def keys(value):
    return value.split() if isinstance(value,str) else value


def uri(path):
    path = ROOT/path
    kind = {'.woff2':'font/woff2','.otf':'font/otf','.webp':'image/webp','.svg':'image/svg+xml',
            '.png':'image/png','.jpg':'image/jpeg'}[path.suffix]
    return 'data:'+kind+';base64,'+base64.b64encode(path.read_bytes()).decode()


def link(url,label,desc=''):
    title = ' title="'+h(desc)+'"' if desc else ''
    return f'<a href="{h(validate_link(url))}"{title} target="_blank" rel="noopener noreferrer">{h(label)}</a>'


def md_link(url,label):
    url = validate_link(url).replace('(','%28').replace(')','%29')
    return f'[{label}]({url})'


def record_links(r, html=True, short=False):
    fn = link if html else md_link
    a = []
    for i,s in enumerate(r['sources']):
        name = identify(r['id']) if i==0 else s['label']
        if i==0 and not short:
            name = stamp(r['date'])+' · '+name
        a.append(fn(s['url'],name))
    for url in r['archive']:
        when = urlsplit(url).query.split('=')[1].split('&')[0]
        label = 'AATF · '+stamp(when)
        if len(r['archive'])>1:
            label += ' '+urlsplit(url).query.split('=')[-1]
        a.append(fn(url,label))
    return ' '.join(a) if html else ' · '.join(a)


def mini_links(refs, html=True):
    a = []
    for k in keys(refs):
        r = data[k]
        name = stamp(r['date'])+' · '+identify(k)
        url = r['sources'][0]['url']
        a.append(link(url,name,r['title']) if html else md_link(url,name))
    return ('<span class="links">'+' '.join(a)+'</span>') if html else ' · '.join(a)


def shots():
    t = OPENING
    for m in months:
        end = t+m['seconds']
        yield m, stamp_clock(t)+'–'+stamp_clock(end)
        t = end
    assert t + CLOSING == duration


def validate():
    assert len(months) == 12 and len(data)==stats['stories']
    assert len(book['opening']) == 6 and len(book['finale']) == 3
    assert duration == stats['guidedSeconds']
    for m in months:
        assert m['spot'] in {k for s in m['scenes'] for k in s['refs']}
        assert m['inCopy']+len(m['also'])>m['prior']
    for row in scores:
        for field in ('earlierSource','laterSource'):
            validate_link(row[field])
    for r in (*book['threads'], *evidence['comparisons'], *evidence['follow'], *evidence['paths']):
        i = 1 if r in book['threads'] else 2 if r in evidence['paths'] else 4 if r in evidence['comparisons'] else 3
        assert set(keys(r[i])) <= set(data)
    assert max(r['date'] for r in data.values())==LAST.isoformat()
    assert sum(r['place']==STAGES[0] for r in data.values()) == stats['inCopy']
    for k,row in data.items():
        assert row['title'] and len(row['detail'])>25
        assert row['id'] == k and all(s['label'] for s in row['sources'])

