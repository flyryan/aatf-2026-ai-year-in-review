# The lamp and the pressed word

One segment of the credits shows how two small things in the closing scene were made: the way Skunky puts out the lamp, and the word “faster.” that is pressed into the new page and only shows in low light. These scripts make its pictures in `public/ending/lamp/`. The code is in `src/ending/lamp/`.

## The four leaves of glass

All four show the same movement at the same second of the closing.

| Leaf | Files | Where it comes from |
| --- | --- | --- |
| Study clip | `study.avif` | Eight pictures of a motion study by Seedance 2.6, `c1.mp4`. It only gave the timing and the way of the arm. No picture of it is in the closing |
| 3D figure | `figure.avif` | The grey figure of `../stage-4`, rendered in Blender, `press-and-spin.mp4` |
| Painting | `push-*.avif`, `hook.avif`, `hook-near.avif` | Skunky as Nano Banana 3 painted him, moved as `../turns/README.md` describes. First he pushes the lever away from him, `lever-wide-close.mp4`. Then he pulls it down, `hook-wide.mp4`. `clean.py` takes away a loose piece of the lamp's foot under the lever and gives the ring a soft shadow |
| In the film | `film.avif`, `lever.avif` | The closing itself, drawn by its own code |

The files called `moves` say how far each part of a picture travels to the next one. With them the film has a picture for every sixtieth of a second.

When only the page on his monitor has changed, `node art/ending/lamp/closing.mjs` cuts the leaf "In the film" again. It needs only the repository and a graphics card. `closing.json` says which page it shows.

`film.sh` takes the film's own pictures, then `cut.py` cuts all of them. The clips are too large for the repository. They belong in `working/ending/lamp/clips/`:

| Clip | SHA-256 |
| --- | --- |
| `c1.mp4` | `721784887a233015b22aa34d31e94ea1e2cfccd82dd380cee0287a6870f163e9` |
| `press-and-spin.mp4` | `ea5955ade84897755f54578a51cc66ddff354299fa8ef0c2aa504b8678f07a74` |
| `lever-wide-close.mp4` | `942c192186a9f3c92281db95f416bf1860b02c37f0df3bbc84a8f8b50a18d0e6` |
| `hook-wide.mp4` | `7bd079900fc60258cdccc90fed20a32c6f4cb5a588632b26f41f763be79823af` |

## The nine pages

The nine tries on the floor have no pictures. `src/ending/lamp/fields.ts` presses the word nine times with the closing's own code, in the order of the sheet Ryan chose from on December 25.

## The light study

`light.py` lays the film's page in Blender, with the paper and the dents of .06 mm from `../stage-4/imprint`, and lets a lamp sink from the height of Skunky's lamp to that of the firework: 60° to 12°, upright 61° to 12°. That makes 18 pictures of the light alone. `light.sh` runs all steps. `sheet.mjs` draws the page, `small.py` keeps what Blender's light has beside an even one, and `pack.py` puts three pictures into the colours of each part of `light-wide.avif` and `light-phone.avif`. `place.json` says where the word lies and where the lamp stands.

## The window

`window-wide.avif` and `window-phone.avif` are 20 pictures of the closing, from 36.36 seconds on: he looks out at the fireworks.
