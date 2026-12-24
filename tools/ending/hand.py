"""The order in which a pen makes each letter of the red notes.

  python3 tools/ending/hand.py [preview.png]     (needs numpy pillow scikit-image fonttools brotli)

Caveat only has outlines. This finds the middle of every letter, follows it from
the top left the way a hand does, and writes the strokes to
src/ending/world/hand.json: thousandths of the type size, baseline at 0, y down.
"""
import json, math, os, sys, tempfile
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from skimage.morphology import skeletonize

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SIZE, PAD, BASE = 500, 200, 600
TEXT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?-–—‑’‘“”\'"()&·…/+'
AROUND = [(-1, 0), (0, -1), (0, 1), (1, 0), (-1, -1), (-1, 1), (1, -1), (1, 1)]


def font():
    f = TTFont(os.path.join(ROOT, 'public/fonts/caveat.woff2'))
    f.flavor = None
    path = os.path.join(tempfile.mkdtemp(), 'caveat.ttf')
    f.save(path)
    face = ImageFont.truetype(path, SIZE)
    try:
        face.set_variation_by_axes([700])
    except OSError:
        pass
    return face, set(f.getBestCmap())


def graph(sk):
    """Pieces of the skeleton between its ends and its crossings."""
    pts = {(int(y), int(x)) for y, x in zip(*np.nonzero(sk))}
    near = lambda p: [(p[0] + a, p[1] + b) for a, b in AROUND if (p[0] + a, p[1] + b) in pts]

    def crossings(p):
        ring = [(p[0] + a, p[1] + b) in pts for a, b in [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]]
        return sum(ring[i] and not ring[i - 1] for i in range(8))
    kind = {p: crossings(p) for p in pts}
    # Neighbouring crossing pixels are one node.
    node, nodes = {}, []
    for p in sorted(pts):
        if kind[p] >= 3 and p not in node:
            k, todo = len(nodes), [p]
            node[p] = k
            members = [p]
            while todo:
                for q in near(todo.pop()):
                    if kind[q] >= 3 and q not in node:
                        node[q] = k
                        members.append(q)
                        todo.append(q)
            nodes.append(members)
    for p in sorted(pts):
        if kind[p] <= 1 and p not in node:
            node[p] = len(nodes)
            nodes.append([p])
    edges, used = [], set()
    for k, members in enumerate(nodes):
        for p in members:
            for q in near(p):
                if q in node or q in used:
                    if q in node and node[q] != k and (min(p, q), max(p, q)) not in used:
                        used.add((min(p, q), max(p, q)))
                        edges.append([k, node[q], [p, q]])
                    continue
                path, last, here = [p, q], p, q
                used.add(q)
                while True:
                    ends = [r for r in near(here) if r in node and r != p and not (node[r] == k and len(path) < 4)]
                    if ends:
                        path.append(ends[0])
                        edges.append([k, node[ends[0]], path])
                        break
                    more = [r for r in near(here) if r not in used and r not in node]
                    if not more:
                        edges.append([k, -1, path])
                        break
                    here = more[0]
                    used.add(here)
                    path.append(here)
    left = pts - used - set(node)
    while left:  # a ring without any end
        start = min(left, key=lambda p: (p[0], -p[1]))
        path, here = [start], start
        left.discard(start)
        while True:
            more = [r for r in near(here) if r in left]
            if not more:
                break
            here = min(more, key=lambda r: r[1]) if len(path) == 1 else more[0]
            left.discard(here)
            path.append(here)
        if len(path) > 8:
            path.append(start)
            edges.append([-1, -1, path])
    return nodes, edges


def length(path):
    return sum(math.dist(a, b) for a, b in zip(path, path[1:]))


def prune(nodes, edges, short):
    degree = {}
    for a, b, _ in edges:
        for n in (a, b):
            degree[n] = degree.get(n, 0) + 1
    ends = lambda n: n < 0 or len(nodes[n]) == 1 and degree.get(n) == 1
    keep = [e for e in edges if not (length(e[2]) < short and (ends(e[0]) != ends(e[1])))]
    return keep if keep else edges


def heading(path, back=False):
    p = path[::-1] if back else path
    a, b = p[0], p[min(len(p) - 1, 22)]
    return math.atan2(b[0] - a[0], b[1] - a[1])


def strokes(edges):
    todo, out = [e[:] for e in edges], []
    while todo:
        # Begin at the free end that lies furthest up and to the left.
        count = {}
        for a, b, _ in todo:
            for n in (a, b):
                count[n] = count.get(n, 0) + 1
        best = None
        for i, (a, b, path) in enumerate(todo):
            for n, back in ((a, False), (b, True)):
                y, x = (path[-1] if back else path[0])
                free = n < 0 or count[n] == 1
                score = y * 1. + x * .75 + (0 if free else 260)
                if best is None or score < best[0]:
                    best = (score, i, back)
        _, i, back = best
        a, b, path = todo.pop(i)
        path = path[::-1] if back else path
        end = a if back else b
        line = list(path)
        while end >= 0:
            now, pick = heading(line[-24:]), None
            for j, (c, d, q) in enumerate(todo):
                for n, turn in ((c, False), (d, True)):
                    if n != end:
                        continue
                    bend = abs((heading(q, turn) - now + math.pi) % (2 * math.pi) - math.pi)
                    if pick is None or bend < pick[0]:
                        pick = (bend, j, turn)
            if pick is None or pick[0] > 1.9:
                break
            _, j, turn = pick
            c, d, q = todo.pop(j)
            q = q[::-1] if turn else q
            end = c if turn else d
            line += q
        out.append(line)
    # First what is long, then the dots and bars, each from left to right.
    big = max(length(s) for s in out)
    return sorted(out, key=lambda s: (length(s) < .3 * big, ))


def thin(path, off=1.6):
    if len(path) < 3:
        return path
    a, b = np.array(path[0], float), np.array(path[-1], float)
    d = b - a
    n = np.hypot(*d) or 1
    q = np.array(path, float) - a
    far = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n > 1 else np.hypot(q[:, 0], q[:, 1])
    i = int(np.argmax(far))
    return thin(path[:i + 1], off)[:-1] + thin(path[i:], off) if far[i] > off else [path[0], path[-1]]


def main():
    face, known = font()
    book, cells = {}, []
    for g in TEXT:
        if ord(g) not in known:
            continue
        im = Image.new('L', (SIZE + 2 * PAD + 300, 900), 0)
        ImageDraw.Draw(im).text((PAD, BASE), g, 255, font=face, anchor='ls')
        ink = np.array(im) > 110
        sk = skeletonize(ink)
        wide = ink.sum() / max(1, sk.sum())
        nodes, edges = graph(sk)
        edges = prune(nodes, edges, wide * 1.15)
        if not edges:
            y, x = np.argwhere(ink).mean(0)
            lines = [[(y, x - 4), (y + 3, x + 5)]]
        else:
            lines = strokes(edges)
            if g in 'aNQ':  # these begin at their other end
                lines[0] = lines[0][::-1]
        soft = []
        for s in lines:
            p = np.array(s, float)
            for _ in range(6):
                if len(p) > 4:
                    p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
            soft.append(thin([tuple(v) for v in p]))
        book[g] = {'s': [[round(v) for y, x in s for v in ((x - PAD) * 1000 / SIZE, (y - BASE) * 1000 / SIZE)] for s in soft]}
        cells.append((g, ink, soft))
    out = os.path.join(ROOT, 'src/ending/world/hand.json')
    with open(out, 'w') as f:
        f.write('{\n' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ':' + json.dumps(v, separators=(',', ':')) for k, v in book.items()) + '\n}\n')
    print(len(book), 'signs', os.path.getsize(out), 'bytes')
    if len(sys.argv) > 1:
        n, w, h = 14, 170, 190
        sheet = Image.new('RGB', (n * w, math.ceil(len(cells) / n) * h), '#ffffff')
        d = ImageDraw.Draw(sheet)
        colors = ['#d02020', '#1060d0', '#109040', '#c07000', '#8020c0', '#008080']
        for i, (g, ink, soft) in enumerate(cells):
            ox, oy, k = i % n * w + 14, i // n * h - 20, .28
            grey = Image.fromarray((~ink * 60 + 195).astype('uint8')).resize((int(ink.shape[1] * k), int(ink.shape[0] * k)))
            sheet.paste(grey.crop((40, 60, 40 + w - 14, 60 + h - 6)), (ox, oy + 26))
            for j, s in enumerate(soft):
                q = [(ox + x * k - 40, oy + 26 + y * k - 60) for y, x in s]
                d.line(q, fill=colors[j % 6], width=3)
                d.ellipse([q[0][0] - 5, q[0][1] - 5, q[0][0] + 5, q[0][1] + 5], fill=colors[j % 6])
                d.text((q[0][0] + 6, q[0][1] - 12), str(j + 1), fill='#000')
        sheet.save(sys.argv[1])


main()
