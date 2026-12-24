# The stand-in of the plan as a plain figure of clay. In the Blender file it wears a
# face, a scarf and stripes; Skunky is only ever shown as he is painted, so those pieces
# are left out here and what remains is one grey. Run once after plan.py:
#   python3 art/ending/pool/plain.py FROM.bin public/ending/pool/plan.bin
import array, json, struct, sys

data = open(sys.argv[1], 'rb').read()
size = struct.unpack('<I', data[:4])[0]
head = json.loads(data[4:4 + size])
points = 6 * sum(sum(t['lines']) for t in head['tubes'])
at, count, unit = 4 + size + points, head['figure']['verts'], 1 / head['unit']
verts = array.array('h', data[at:at + 6 * count])
faces = array.array('H', data[at + 6 * count:])

# Pieces are what hangs together.
up = list(range(count))
def top(a):
    while up[a] != a:
        up[a] = up[up[a]]
        a = up[a]
    return a
for i in range(0, len(faces), 3):
    a, b, c = faces[i:i + 3]
    up[top(a)] = top(b)
    up[top(b)] = top(c)
pieces, kinds, n = {}, {}, 0
for kind, triangles in head['figure']['parts']:
    for i in range(n, n + 3 * triangles, 3):
        t = top(faces[i])
        kinds[t] = kind
        pieces.setdefault(t, []).append(faces[i:i + 3])
    n += 3 * triangles

def box(t):
    ids = {v for f in pieces[t] for v in f}
    axes = [[verts[3 * v + a] * unit for v in ids] for a in range(3)]
    return [(min(x) + max(x)) / 2 for x in axes], [max(x) - min(x) for x in axes]
body, tail = [], []
for t in pieces:
    (x, y, z), (w, h, d) = box(t)
    if kinds[t] != 4:
        continue  # everything white or red: mask, muzzle, belly, stripes, scarf
    if y > .29 and h < .1:
        continue  # ears and eyes
    if y > .25 and h < .03:
        continue  # nose
    (tail if x > .06 and h > .06 and w > .05 and abs(z) < .03 else body).append(t)
assert (len(body), len(tail)) == (24, 10), (len(body), len(tail))

out, corners, new = array.array('h'), array.array('H'), {}
def put(some):
    for t in some:
        for f in pieces[t]:
            for v in f:
                if v not in new:
                    new[v] = len(out) // 3
                    out.extend(verts[3 * v:3 * v + 3])
                corners.append(new[v])
put(body)
head['figure']['tail'] = len(out) // 3
put(tail)
head['figure'].update(verts=len(out) // 3, parts=[[4, len(corners) // 3]])
head['colors'][4] = [.21, .205, .20]
head['colors'] = head['colors'][:5]
text = json.dumps(head, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(sys.argv[2], 'wb') as file:
    file.write(struct.pack('<I', len(text)) + text + data[4 + size:at] + out.tobytes() + corners.tobytes())
print('verts', len(out) // 3, 'faces', len(corners) // 3, 'tail from', head['figure']['tail'], 'bytes', 4 + len(text) + points + 2 * (len(out) + len(corners)))
