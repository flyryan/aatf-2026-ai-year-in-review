# AATF’s 2026 AI Year in Review

The [desktop](wide.webp), [phone](phone.webp) and [city](field.webp) mockups set the composition for the first 52 seconds. The [image receipts](usage.json) record the cost and hash of each original generated through OpenRouter. Briefs live in `art/briefs/overture-*.json`. The player draws its own lettering and uses the supplied brand marks.

[Skunky’s grip](grip-study.webp), [resting paws](page-paws.webp) and [pencil from above](pencil-pov.webp) are pose references. All three came from Nano Banana 3 through the AATF OpenRouter account. The player animates the outlines of the near arm and its paw directly. The unused reach study remains in the receipts.

His far arm is a painted puppet. The [poses](arm-poses.webp) set how it rests, rises, opens and points, and the [parts](arm-parts.webp) are the straight pieces it is made of. `uv run tools/overture-arm.py` gives the parts their thickness and packs them into `public/overture/arm.webp`. In every frame `src/overture/far-arm.ts` bends them along the bones of the arm and its four digits, on the way from one pose to the next. He points at the terminals with it here, and at the red plane in January. It rests on the workshop table in February.

Run `npm run opening` from the project root to build the offline player, `AATF-2026-Opening.html`, which isn’t kept in Git. Or run `npm run dev` and visit `/opening.html`. The earlier full review prototype remains at `/`. The player’s sources panel explains the two stories and distinguishes the illustrated details from the reports.

## Public preview through August

[2026.aatf.ai](https://2026.aatf.ai/) plays the opening and the first eight months in 11:13. The cover has play buttons for [January](https://2026.aatf.ai/#t=52), [February](https://2026.aatf.ai/#t=92), [March](https://2026.aatf.ai/#t=131), [April](https://2026.aatf.ai/#t=169), [May](https://2026.aatf.ai/#t=238), [June](https://2026.aatf.ai/#t=374), [July](https://2026.aatf.ai/#t=498) and [August](https://2026.aatf.ai/#t=580). Direct links open paused. Anyone with the link can watch. The preview requests no indexing.

The Worker `aatf-2026-ai-review` serves the files in `working/overture/site`. The tool `tools/overture-site.mjs --august` builds an allowlist, captures the approved cover for link previews and packages the seekable soundtrack. The HTML uses `no-transform` to preserve the original page under this zone’s analytics settings. The default Vite build in `dist` contains the earlier prototype.

Run from the project root. The last command checks the upload without publishing.

```sh
npm test
npm run review:site
npx --yes wrangler@4.175.0 whoami
npx --yes wrangler@4.175.0 deploy --dry-run --config wrangler.opening.jsonc
```

`node tools/ending/hosted.mjs 4173` serves the built site on this machine with the Worker's own code, the way 2026.aatf.ai does. Publishing is described in [docs/releases.md](../../docs/releases.md). To play the whole live film through its check, wide or upright:

```sh
node tools/check-film.mjs https://2026.aatf.ai/
FILM_SIZE=550x950 node tools/check-film.mjs https://2026.aatf.ai/
```

Keep `npm run opening:site` and `tests/opening-site.py` for the original 52-second proof. That command replaces the staging folder with only the opening. Run `npm run review:site` again to prepare the public film.

## Working on the opening

In `src/overture`, edit `film.ts` for the shot sequence, `captions.ts` for text, `face.ts`, `arms.ts`, `far-arm.ts` and `hands.ts` for Skunky, `tumbler.ts` for the glass, and `vortex*.ts` for the city and current. The five activation times in `terminals.ts` also drive the reflections on the glass. Keep the chimes in `tools/overture-score.py` in sync.

The first five lights in the city line up with the five reflections. Every lifted pane has a fixed address. The spiral illustrates inward motion and axial stretching. The light count represents the reported order of magnitude of the agent group. The underlying mathematics and the contribution of the researchers are described in [OpenAI’s report](https://openai.com/index/navier-stokes-solution/).

Run `npm test` to check the addresses, alignment and direction of travel. Rebuild the self-contained player with `npm run opening`. The browser tests compare frames on either side of the transition into Skunky’s eye in four aspect ratios. Run both from the project root using the local WebKit installation in `working/qa/browsers`.

```sh
uv run --with playwright python tests/opening.py
PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" ENGINE=webkit uv run --with playwright python tests/opening.py
```

## Rendering the two videos

Run these commands from the project root with the npm dependencies, Google Chrome, uv and FFmpeg installed. The first command synthesizes the score and effects. Skip it when the WAV and browser audio are already up to date. It also replaces `public/overture/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/overture/score.m4a` brings it back.

```sh
uv run tools/overture-score.py
npm run opening
uv run --with playwright python tools/overture-render.py
uv run --with playwright python tools/overture-render.py --portrait
```

The player uses `public/overture/score.m4a`. Both MP4 exports use `working/overture/score.wav` and render 1,560 browser frames at 30 fps. Each orientation gets its own framing.

[Listen from 0:34](https://2026.aatf.ai/#t=34) to check the transition. The five window chimes return on piano an octave lower. The fifth note lands at 40.56 seconds as the count changes, and the strings continue into the title. The score script checks both channels of the WAV and decoded AAC in 100 ms intervals from 36 to 45 seconds.
