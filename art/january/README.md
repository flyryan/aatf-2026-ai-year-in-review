# AATF’s 2026 AI Year in Review · January

Run `npm run january` from the project root to build the offline player, `AATF-2026-January.html`. It isn’t kept in Git. **Play January** runs the 40-second chapter. **From the beginning** includes the approved 52-second opening. Sources pauses the film and opens the report for the current shot. Each date jumps back to the start of its scene.

The four composition studies and six painting elements came from Nano Banana 3 through OpenRouter. The [receipts](usage.json) record the model, original dimensions, hash and cost. Briefs are in `art/briefs/january-*.json`. The film uses the opening’s Skunky rig, fonts and brand marks. It draws the scene text, paper planes, smoke, windmill and rover in the browser.

| Film time | Study | Motion and sound |
| --- | --- | --- |
| 0:52–1:03 | [Proof](proof.webp) | The page turns twice. Skunky underlines the factorial in the published proof. Leave the book open through takeoff. |
| 1:03–1:12 | [Kimi](flight.webp) | One hundred folded planes bank along individual paths. Two touch down at 1:09.10 and 1:09.50. The smoke clears to reveal the map and windmill sketch. |
| 1:12–1:22 | [Project Genie](mill.webp) | The sketch comes from the first frame of the coastal scene. Color spreads from the windmill and the camera follows the path automatically. Reuse that opening view when the windmill returns. |
| 1:22–1:32 | [Perseverance](mars.webp) | Skunky moves the waypoint and the rover follows the corrected path. The caption separates the drive dates from the announcement. |

The [music cues](music.md) use the full film clock. The browser follows the audio clock and the export renders the animation at fixed frame times against the same score.

## Local review

Run from the project root. The offline build embeds its artwork, fonts, soundtrack and reports. The January build leaves the Cloudflare opening package alone.

```sh
npm run january
npm test
uv run --offline --with playwright python tests/january.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/january.py
```

For development, run `npm run dev` and open `/january.html`. Append `#t=69.5` for the second landing or `#t=77` for the coast. Regenerate the production notes with `npm run outline` after editing `research/outline/01.json`. The four January sections and 21 additional stories come from that outline and `research/2026-catalog.json` via `tools/january-reader.mjs`.

## Video exports

When the music changes, run `uv run --offline tools/january-score.py` before rebuilding the player. This also replaces `public/january/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/january/score.m4a` brings it back. The video command needs the uncompressed score in `working/january/score.wav`, Chrome and FFmpeg.

```sh
uv run --offline --with playwright python tools/overture-render.py --january
uv run --offline --with playwright python tools/overture-render.py --january --portrait
uv run --offline --with playwright python tools/overture-render.py --flight
```

Use `--chapter` in place of `--january` for the 40-second excerpt. The 60 fps flight clip runs from 1:00 through 1:17.
