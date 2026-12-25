# The closing scene's room to scale

The desk, the lamp, the window and a grey stand-in for Skunky, built in metres. The paintings, the camera, the shadows and the movement of the closing scene are measured here, so that they agree with each other. Nothing in this folder loads in the film.

## The figure's movement

| File | What it does |
| --- | --- |
| `moves.py` | The turn from the lamp to the window, 22.96 to 27.90 s, and the way into all movements: `move(t, shape)` gives a pose while something moves and nothing otherwise, `body(p)` turns a pose into solids |
| `press.py` | He looks up from the page to the lamp, reaches over, hooks his finger behind the lever and pulls it down, and the arm comes home, 20.00 to 22.96 s. `lever(t, hook)` is how far the lever leans |
| `slide.py` | From the keyboard to the page, along the desk's edge on the stool, 4.00 to 8.00 s |
| `back.py` | From the window back to the keyboard: the right paw takes the desk's edge and draws him in, 38.40 to 41.00 s |
| `study.json` | The way of body, right paw, finger and elbow at the lamp, read off a motion study 24 times a second. `press.py` gives it its times; at the lever the paw follows a curve of its own |

`shape` is `wide` or `tall`; the calendar page lies differently in the two. Tail, legs and trunk are chains of springs, worked out once from the start of a movement, so every second can be asked for on its own. The first call does that work and takes about half a second.

`poses.py` puts the whole scene together. `act(t, shape)` is what he does at a second of the film: a movement where there is one, and `base(t, shape)`, the held poses, everywhere else. The movements ask `base()` where they begin and end. The times come from `../landing/cues.json`.

```sh
cd art/ending/stage-4
python3 -c "import moves, poses; print(moves.body(poses.act(22.08))['paw right fingertip'][1][:3, 3])"
```

This needs numpy and prints where the grey figure's fingertip is at the click, in metres. For pictures of the movement, 640 x 360, ten a second:

```sh
blender -b --factory-startup -P art/ending/stage-4/animate.py -- OUT w 640x360 4:8:.1,20:25.6:.1
```

## The pressed word

Last year he pressed so hard that "faster." went through to the next sheet. `imprint/` builds that sheet in Blender: the film's own pencil lines as dents of .06 mm, in paper with its own tooth and waves, under the lamp, the night sky, a burst and the tube. The dents are the same in every picture. ![The same page in four lights](imprint/lights.jpg)

The film uses the one rule that came out of it. The light on a dent, compared with the light on flat paper, changes by the slope towards the light, times the cotangent of the light's height. So low light brings the word out, and the lamp from above nearly hides it. `rule.py` holds this against the renders. The depth is an estimate for a hard pencil through one sheet; nobody measured a real page.

```sh
node art/ending/stage-4/imprint/field.mjs FIELD
python3 art/ending/stage-4/imprint/paper.py FIELD HEIGHTS
blender -b --factory-startup -P art/ending/stage-4/imprint/page.py -- HEIGHTS RAW wide .06 0
python3 art/ending/stage-4/imprint/look.py RAW FIELD lights.jpg wide
python3 art/ending/stage-4/imprint/rule.py RAW FIELD wide
```

`FIELD`, `HEIGHTS` and `RAW` are folders of your own; make `HEIGHTS` first. `field.mjs` needs `@napi-rs/canvas`, the others numpy, scipy, OpenCV and Pillow. In `lights.jpg` the lamp was rendered with a quarter of the samples that the script takes now, so its grain is coarser.

## The other files

| File | What it does |
| --- | --- |
| `room.json`, `room.py` | Measures and solids of the room, the page and the first camera |
| `figure.py`, `poses.py` | The stand-in and what he does |
| `path.py` | The camera, second by second, for every shape of screen |
| `blend.py` | Room and figure in Blender, used by the scripts below |
| `animate.py`, `strip.py` | The grey film with its lights, and its pictures on one sheet |
| `guides.py`, `marks.py`, `plan.py` | Clay pictures and line drawings for the painters, and the plan from above |
| `light.py`, `shadows.py` | What the light of the fireworks reaches |
| `lamp.py`, `lit.py` | The lamp's light and what he takes away from it |
| `floor.py` | The shadow of the stool and of him on the floor, seen from above |
| `export.py` | Camera, arms and solids as numbers for the film |
| `imprint/` | The word he pressed through to the new page, in every light of the room |

The film's floor shadow is made from eleven of these pictures, all in one folder:

```sh
blender -b --factory-startup -P art/ending/stage-4/floor.py -- PICTURES night 22.6 23.4 24.5 38.4 39.3 40
blender -b --factory-startup -P art/ending/stage-4/floor.py -- PICTURES lamp .5 5.95 6.8 20 22
python3 art/ending/landing/floor.py PICTURES OUT
```

The scripts were run with Blender 5.2. How to call each of them stands at its top.
