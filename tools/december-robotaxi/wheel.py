"""Draw the fifteen-spoke wheel that the painted one follows. Writes wheel.svg."""
from pathlib import Path
import os
HOME=Path(__file__).resolve().parents[2]/'working/december/robotaxi'
HOME.mkdir(parents=True,exist_ok=True);os.chdir(HOME)
import math
W=2048;C=1024;R=930
ink='#1c1820'
o=[f'<rect width="{W}" height="{W}" fill="#8792a8"/>',
 f'<circle cx="{C}" cy="{C}" r="{R}" fill="#26242b" stroke="{ink}" stroke-width="22"/>',
 f'<circle cx="{C}" cy="{C}" r="{R*.94}" fill="none" stroke="#3a3740" stroke-width="8"/>',
 f'<circle cx="{C}" cy="{C}" r="{R*.665}" fill="#00c853" stroke="{ink}" stroke-width="10"/>',
 f'<circle cx="{C}" cy="{C}" r="{R*.635}" fill="none" stroke="#4d4c57" stroke-width="{R*.06}"/>',
 f'<circle cx="{C}" cy="{C}" r="{R*.605}" fill="none" stroke="{ink}" stroke-width="8"/>']
for i in range(15):
    a=360/15*i
    o.append(f'<g transform="translate({C} {C}) rotate({a})"><path d="M-46 -150 L-20 -{R*.61} L20 -{R*.61} L46 -150Z" fill="#45444f" stroke="{ink}" stroke-width="9"/><path d="M0 -170 L0 -{R*.6}" stroke="#8a8894" stroke-width="7"/></g>')
o.append(f'<circle cx="{C}" cy="{C}" r="172" fill="#45444f" stroke="{ink}" stroke-width="9"/>')
for i in range(5):
    a=math.radians(72*i-90);o.append(f'<circle cx="{C+118*math.cos(a)}" cy="{C+118*math.sin(a)}" r="26" fill="#a9a7ae" stroke="{ink}" stroke-width="7"/>')
o.append(f'<circle cx="{C}" cy="{C}" r="68" fill="#8a8894" stroke="{ink}" stroke-width="9"/>')
open('wheel.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}">'+''.join(o)+'</svg>')
