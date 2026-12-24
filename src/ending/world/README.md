# The hall: what a station can use

Everything is in metres. Floor at y=0, x right, y up. A station has its own space: the visitor arrives at the origin and looks along -z. Pillars stand at x = ±9.4, so keep pictures within ±7.

A station is a folder with an `index.ts` that exports `make: Make` (`../station.ts` has the whole contract with comments). It is picked up by itself. If it is missing or throws, a stand-in with its name stands there and the error is in the console.

```ts
import type {Make} from '../station.ts'
import {pane} from '../world/pane.ts'
export const make:Make=kit=>{ … return {group,says,prepare,view,update,dispose} }
```

## Commands

```sh
# play it (local only): http://127.0.0.1:5173/ending.html?only=snow
npx vite --host 127.0.0.1
# pictures, on a graphics card. Station clock; negative times are the approach
python3 working/opus/far.py . --as LANE --gpu --bring working/ending/build/LANE -- node tools/ending/shoot.mjs --only snow --at 0:32:2 --size 1280x720 --out working/ending/build/LANE/wide
python3 working/opus/far.py . --as LANE --gpu --bring working/ending/build/LANE -- node tools/ending/shoot.mjs --only snow --at 0:32:2 --size 590x1280 --out working/ending/build/LANE/phone
# with the neighbours, on the clock of the credits
python3 working/opus/far.py . --as LANE --gpu --bring working/ending/build/LANE -- node tools/ending/shoot.mjs --credits --at 44:52:.4 --size 1280x720 --out working/ending/build/LANE/over
```

`--low` shows the version for reduced motion, `--sheet` writes only the contact sheet, `--columns` and `--cell` shape it. More at the top of `tools/ending/shoot.mjs`. `--take PATH` in far.py for files that Git ignores.

## Builders

All are called in `make` or in a step of `prepare()`; they return an object with `root` (put it in your group and place it), `set(...)` for every frame, and `dispose()`.

| Builder | Call | Every frame |
| --- | --- | --- |
| Pane | `pane(kit,{picture,w=3.2,h?,depth=.05,clear?,raw?,stand:'rods'\|'none',height=1.55})` | `set({lit,edge,gold,show,painted})`, `picture(other)` |
| Red line | `line(kit,{points:[x,y,z][],width=.017,unrest=1,sharp?,seed?})` | `set(to,from=0,gold=0,glow=1)` in metres, `length`, `at(metres)` |
| Note | `note(kit,{text,width,size=.2,rows?,align?})` | `set(u,gone=0,gold=0)` u 0..1 stroke by stroke, `tip(u)` gives `{at,down}` |
| Label | `label(kit,{text,size,font='600 Jet',color,second,align,leading})` | `set(show,bright=1)`. `{…}` in the text uses the second colour (gold) |
| Clock, counter | `clock(kit,{size,font,color,align})` | `set('12:43 AM',show)`; digits, `: , . + ×`, AM, PM |

- `picture`: image, canvas or texture. Textures: `const map=yield* kit.texture('ending/snow/first.webp')` in `prepare()` (path under `public/`), you dispose of them.
- `clear:true`: a cut-out with alpha on clear glass. Back to front needs `renderOrder`, or a slightly different z.
- Living pictures: `const map=kit.film(seconds,w,h)` in `update` (live player's clock, one call a frame, no larger than it appears), then `pane(...,{picture:map,raw:true})`.
- `lit` is the light behind a picture (0 to 1, a little more is a flash), `edge` the light inside the green cut edge, `painted` 0..1 paints it on from the left.
- Every lit pane lights the floor, the haze, the dust and the brass with its own colours. For anything else: `kit.lights.spark([x,y,z],[r,g,b],size)` in `update`, a small lamp for that frame, in world space (`group.localToWorld`), four at most. A panel of your own: `kit.lights.add({object,w,h,power,picture})`.

## Colour, lens, mirror

- The scene target is linear light, half float, 4× MSAA. Pictures arrive linear by themselves. Shaders that think in display values: `import {tone} from '../world/glsl.ts'` and `gl_FragColor=vec4(light(c),a)`. Above 1 it blooms.
- `lit` in the same file gives `lightAt(p,n,wrap)` and `seen(p,reflected,rough,-1)` (what a polished thing mirrors); uniforms: `lighting(kit.lights,kit.air)` from `air.ts`.
- `kit.air.now` is the running time for noise and drift. Never use the wall clock.
- Depth of field, bloom, haze, grain and the soft shoulder are done for everyone. `view()` says `focus` (metres) and `blur` (0..1). Blur reads the depth buffer: what should be sharp by its own distance has to write depth.
- Layers: 0 is seen and mirrored, `o.layers.set(1)` is seen only, `o.layers.set(2)` is in the mirror only.
- `hall(f)` 1..0 hides floor, pillars, haze and mirror for a place of your own.

## Between stations

The camera goes over in 1.6 s before and after each boundary, so `view()` must be sensible from -1.6 to lasts+1.6. `early` and `late` let a station be seen longer. `red:{enter,until,leave,from}` joins the line. `../path.ts` holds the places; tell hall if yours needs more room. `stills` are the pictures for reduced motion.
