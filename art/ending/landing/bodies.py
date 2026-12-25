"""His arms, his head and his chest as bodies that keep the lamp's light away, for limbs.ts.
The movement gives them 60 times a second, for the wide and the upright film. Here only the joints are kept, and of
each joint's way only the points between which it runs straight. The film needs them while the lamp is on.
  python art/ending/landing/bodies.py [SLIDES.json PULLS.json]     (writes bodies.json beside this file)
Both lists come from art/ending/turns/limbs.py."""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
LISTS = sys.argv[1:] or [HERE + '/../turns/limbs-slides.json', HERE + '/../turns/limbs-pulls.json']
SPANS = (5.0, 7.984), (20.0, 22.6)
OFF = .5                                # a joint may be so many millimetres beside its way
UNIT = 10                               # numbers in tenths of a millimetre


def straight(way):
    """The fewest points of a way, each [picture, x, y, z], between which all others lie within OFF."""
    kept, a = [0], 0
    while a < len(way) - 1:
        b, best = a + 1, a + 1
        while b < len(way):
            if all(math.dist([p + (q - p) * (i - a) / (b - a) for p, q in zip(way[a], way[b])], way[i]) * 1000 <= OFF for i in range(a + 1, b)):
                best = b
            elif b - best > 6:
                break
            b += 1
        kept.append(best)
        a = best
    return [n for i in kept for n in (i, *(round(v * 1000 * UNIT) for v in way[i]))]


def packed(rows):
    count = {len(r) for r in rows}
    assert len(count) == 1 and all([b[6:] for b in r] == [b[6:] for b in rows[0]] for r in rows), 'other bodies on the way'
    ways, bodies = [], []

    def joint(way):
        if way not in ways:
            ways.append(way)
        return ways.index(way)
    for n in range(count.pop()):
        bodies.append([joint([r[n][0:3] for r in rows]), joint([r[n][3:6] for r in rows]), *rows[0][n][6:]])
    return bodies, [straight(w) for w in ways]


parts = []
for file, (a, b) in zip(LISTS, SPANS):
    told = json.load(open(file))
    cut = {}
    for shape in ('wide', 'tall'):
        i, j = (round((t - told['start']) * told['rate']) for t in (a, b))
        cut[shape] = packed(told[shape][i:j + 1])
    assert cut['wide'][0] == cut['tall'][0]
    parts.append({'from': a, 'rate': told['rate'], 'bodies': cut['wide'][0], 'wide': cut['wide'][1], 'tall': cut['tall'][1]})
out = HERE + '/bodies.json'
json.dump(parts, open(out, 'w'), separators=(',', ':'))
print('bodies', [len(p['bodies']) for p in parts], 'joints', [len(p['wide']) for p in parts], os.path.getsize(out) // 1024, 'KB')
