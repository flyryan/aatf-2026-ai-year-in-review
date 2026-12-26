# Skunky's moves in the closing scene

He slides from the keyboard to the page, pulls the lamp's lever and turns to the window, and comes back to the keys. These scripts make the seven files the film loads for that, in `public/ending/landing/`:

| Files | Seconds | What he does |
| --- | --- | --- |
| `slides.webp`, `slides.bin` | 0 to 7.98 | He taps with the pencil, takes hold of the desk's edge and rolls along to the page |
| `pulls.webp`, `pulls-2.webp`, `pulls.bin` | 20.20 to 27.88 | He looks up from the page, pulls the lever down, and turns to the window in the dark |
| `returns.webp`, `returns.bin` | 38.40 to 40.98 | He comes round from the window, and his paws land on the keys |

The `.webp` files hold the paint of fourteen drawings, taken apart. The `.bin` files hold the nets that bend it, 60 pictures a second. Two drawings never show through each other: a piece has the paint of the one up to a certain picture and that of the next from there on, and only its colours go over slowly.

## From the movement to the film

1. **The movement is computed.** `../stage-4` moves a grey figure in a room built to scale, with weight, springs and the times of `../landing/cues.json`. Seedance 2.6 made two motion studies for it, of the reach to the lamp and of the slide. Only their timing and the way of the arm were read off; no picture of them is in the film.
2. **The drawings are painted.** Google's Nano Banana 3 painted him at moments far enough apart to look different, with a layout for the pose and finished pictures of him beside it. `drawings.json` names the 28 paintings, what each one gave, its brief in `../landing/briefs` and its checksum. They were cut into layers by hand-set outlines: head, ears, scarf, trunk, arms, legs, tail.
3. **Two drawings are matched.** `twin.py` finds for every layer which point of one drawing is which point of the next. It starts from marks set by hand (`twins/*.json`) and lets outline and colours pull the rest into place. The tail and one arm need more help: `tailnet.py` and `slidenets.py`.
4. **He is painted between them.** `paint.py` hangs the nets on the grey figure and says for every second where each layer lies, how it is bent, what covers it, when his eyes close, and when the paint changes (`twins/swap.json`).
5. **That is written down.** `record.py` runs `paint.py` and records every piece instead of painting it, for the wide and the upright film, by lamp and by night. `whole.py` adds two finished pictures of his head, for the moment when the lamp goes out.
6. **It is packed.** `pack.py` puts the paint on sheets, only as fine as it is ever seen, leaves out the net corners nobody misses, and keeps a few shapes and some numbers per picture. `joined.py` belongs to it: it leads him into the still painting at the end of `returns`, and adds the first five seconds, in which only the paw with the pencil taps.

`src/ending/landing/nets.ts` and `him.ts` draw the result in WebGL and give him the light of the room.

## The files

| File | What it does |
| --- | --- |
| `drawings.json` | The paintings, their briefs and checksums |
| `twins/A-B.json` | Marks by hand for the drawings A and B, and how the net between them is made |
| `twins/A-B.npz`, `twins/slide.npz` | The nets themselves, as the film has them |
| `twins/noses.json`, `twins/swap.json` | The outline of the nose in each drawing. When each layer changes its paint |
| `twin.py`, `tailnet.py`, `slidenets.py` | Make the nets between the drawings |
| `times.py` | Two older times, with which the files were made |
| `square.py` | How the figure's size and place relate to the 2048 pixel square of the drawings |
| `paint.py` | The painted figure on the movement; called by itself it makes a film of him on plain ground |
| `record.py`, `whole.py` | What `paint.py` does, written down |
| `joined.py`, `pack.py` | The film's files |
| `seat.py` | Where the stool is, for `../landing/seat.json` |
| `limbs.py` | His arms, head and chest as simple bodies that keep the lamp's light off the desk |
| `limbs-slides.json`, `limbs-pulls.json` | What `limbs.py` gives for 4.00 to 7.98 and 20.00 to 22.60 s; `../landing/bodies.py` makes `bodies.json` of them |

A drawing named by a number, such as `23.40`, belongs to that second. `press` is him at the lever, `k-tap`, `k-over` and `k-keys` at the keyboard, `sit-page` at the page.

## Running it

The scripts were run with Python 3.12, numpy, scipy, OpenCV and Pillow. Apart from `seat.py` and `limbs.py` they need the cut drawings, which lie outside the repository; `LANDING_KEYS` is their folder. `REC` and `OUT` are folders of your own. One recording takes up to 32 GB of memory. Not every drawing has every layer, so OpenCV warns about files it cannot open; that is harmless.

```sh
cd art/ending/turns
export LANDING_KEYS=... THEN=1 OPENBLAS_NUM_THREADS=2
for s in wide tall; do
  python3 record.py REC/slides-$s-day.pkl 5.0 7.98334 $s day
  python3 record.py REC/pulls-$s-day.pkl 20.2 22.5 $s day
  python3 record.py REC/pulls-$s-dark.pkl 22.06667 27.88334 $s dark
  python3 record.py REC/returns-$s-dark.pkl 38.4 40.98334 $s dark
done
python3 whole.py REC/whole.pkl

python3 pack.py OUT/slides REC/slides-*.pkl
python3 pack.py OUT/pulls REC/pulls-*-day.pkl REC/pulls-*-dark.pkl
python3 pack.py OUT/returns REC/returns-*.pkl
```

`THEN` gives the scripts two times that `cues.json` had when the files were made: the camera's flight down to the page began at 27.0 s, now at 25.4, and the second burst at the window came at 26.4 s, now at 28.0. Without it his head at the window turns a little differently from 24.4 s on, because he looks for that burst. With another number of threads the last digits in the `.bin` files change.

The nets are kept because they can't be made again exactly. They grew in several rounds, some layers on their own and some before a drawing got its last correction. These commands work out a scarf, a tail and the slide's nets anew. The last two give the same numbers as the kept files, the scarf differs by less than a ten-thousandth of a pixel.

```sh
python3 twin.py 23.22 23.40 scarf
python3 tailnet.py 23.40 k-keys
python3 slidenets.py
```

## What lies outside

| What | Size |
| --- | --- |
| The 28 paintings | 353 MB |
| The drawings cut from them, 2048 pixels square, one file for each layer, and their joints (`points.json`) | 106 MB |
| The eight recordings and `whole.pkl` | 2.3 GB |
| The finished moves as films, painted by `paint.py` over the room, by which they were judged | 126 MB |

## What comes out the same

The commands above were run once more from this folder on Linux, and the results held against the film's files.

| Step | Made again |
| --- | --- |
| Packing the kept recordings | All seven files, byte for byte |
| Recording and packing anew | Six files byte for byte. `pulls.bin` differs by rounding: some corners lie up to a four-thousandth of a drawing's pixel elsewhere |
| `seat.py`, `limbs.py` | `seat.json` and `limbs-slides.json` byte for byte. `limbs-pulls.json` differs by .1 mm at most; the kept one gives the film's `bodies.json` |
| The nets | Not as a whole, so they are kept |
| Marks and outlines set by hand, the drawings cut into layers | No |
| The 28 paintings and the two motion studies | No, a model paints something new every time. `drawings.json` has the checksums of the ones used |
