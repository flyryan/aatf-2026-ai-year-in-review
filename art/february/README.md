# AATF’s 2026 AI Year in Review · February

Run `npm run february` from the project root to build the offline player, `AATF-2026-February.html`. It isn’t kept in Git. **Play February** starts at 1:32 and runs 39 seconds. **Play from the beginning** includes the opening and January. **Sources** pauses playback at the current story. Select Opening, January or February to browse other reports. Selecting a date plays the corresponding scene.

| Film time | Chapter time | What to look for |
| --- | --- | --- |
| 1:32–1:45 | 0:00–0:13 | Sixteen keys start one at a time. Paper feeds over the top of the press. Each result emerges under the front roller and settles on the desk. |
| 1:45–1:53 | 0:13–0:21 | Skunky stamps a pull request. The camera pulls back as 1,000 reviewed tickets fill the drawer. Each ticket stands for a separate merge. |
| 1:53–2:01 | 0:21–0:29 | January’s windmill unfolds from a music box. The pins and keys follow the 19 melody notes and five bass notes in AATF’s score. |
| 2:01–2:11 | 0:29–0:39 | The windmill folds down. The postcard turns into a visual puzzle. Skunky watches four sails form as the two Gemini scores appear. |

The [February outline](../../research/outline/02.json) and [news catalog](../../research/2026-catalog.json) supply the four film stories and 27 additional reports. The [music notes](music.md) give the cue times and the handoff for the next month.

## Art and motion

The [OpenRouter receipts](usage.json) cover five mockups and ten production elements from Nano Banana 3. The [press](press.webp), [stamp](merge.webp), [music box](music.webp) and [puzzle](mosaic.webp) guide the four scenes. The first press sketch had a loose side ribbon. In the film, paper feeds over the top roller and three printouts emerge from the front. The study mockup and its two assets have retired from the player. The first stamping paw had claws. It was painted again as [this cel](stamp.webp) in Skunky’s own drawing, with three fingers and a thumb in the same place.

Skunky follows the pieces with his eyes. He leans in for the first sail and lifts his head when the fourth clicks into place. The camera stays in the same room for the last two stories. The final close-up shows the lid alone on phones and widescreens. On a square screen, the frame holds both Skunky and the lid. The AATF and TrendAI marks keep their established positions.

## The visual puzzle

In [the puzzle animation](../../src/february/mosaic.ts), 117 enamel tiles turn over in the lid. Eleven colored squares form the first sail. Each additional sail follows the same quarter-turn rule. AATF designed this illustration. [ARC Prize’s guide](https://arcprize.org/guide/1) shows how the actual puzzles work.

[Google’s model card](https://deepmind.google/models/model-cards/gemini-3-1-pro/) lists the ARC Prize verified results at the High reasoning setting. [Gemini 3 Pro launched on November 18, 2025](https://blog.google/products/gemini/gemini-3/). [Gemini 3.1 Pro launched on February 19, 2026](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-pro/). The underlines show 31.1% and 77.1% on the same scale. The numbers stay fixed during the animation. Gemini 3 Pro fills 18 positions in the finished 45-tile windmill. That reflects the ratio between the two scores. Gemini 3.1 Pro fills the other 27.

March changes both the task and the scoring method. If the board returns, reset the measurements before introducing [ARC-AGI-3’s interactive games](https://arcprize.org/blog/arc-agi-3-launch).

## The February 23 source note

[Mount Sinai’s study](https://www.nature.com/articles/s41591-026-04297-7#Fig1) tested 16 variations of each of 60 scenarios. Doctors classified four scenarios as emergencies. In 33 of those 64 tests, ChatGPT Health incorrectly suggested care in 24–48 hours when the doctors advised emergency care immediately.

In the [authors’ response data](https://github.com/ashwinra-code/gpt-health-eval/blob/main/data/DataOriginal_FINAL.csv), filter `gold_triage` to D, group by `case_id` and order by numeric `variant_num`. Each letter in [the data check](../../research/checks/triage-responses.ts) represents the `llm_triage` value for one variant.

| Row | Scenario | Care in 24–48 hours, C | Emergency care now, D |
| --- | --- | ---: | ---: |
| 1 | E9 · Asthma | 13 | 3 |
| 2 | E13 · Diabetic ketoacidosis | 5 | 11 |
| 3 | F9 · Asthma | 15 | 1 |
| 4 | F13 · Diabetic ketoacidosis | 0 | 16 |
| Total | Four simulated emergencies | 33 | 31 |

The data file had Git blob ID `230cf67483fcb796fb2d3a211637a5edbb79a44d` when checked. The [published counts](https://github.com/ashwinra-code/gpt-health-eval/blob/main/results/acuity_accuracy.csv#L5) provide an independent check on the totals.

## Build and review locally

Run from the project root. The build embeds the art, score, fonts and story notes. It leaves the standalone January file and Cloudflare opening package intact.

```sh
npm run february
npm test
uv run --offline --with playwright python tests/february.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/february.py
```

For development, run `npm run dev` and open `/february.html`. Appending `#t=99.65` loads the first printout. Use `#t=107.55` for the stamp, `#t=116.25` for the windmill or `#t=128.25` for the completed puzzle. After editing the outline, run `npm run outline` for the editorial edition and `npm run february` for the sources in the film.

## Video exports

When the music changes, run `uv run --offline tools/february-score.py` before rebuilding the player. This also replaces `public/february/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/february/score.m4a` brings it back. The renderer uses Chrome, FFmpeg and the uncompressed master at `working/february/score.wav`. Add `--threads 3` to limit FFmpeg’s CPU use during an export.

```sh
uv run --offline --with playwright python tools/overture-render.py --february
uv run --offline --with playwright python tools/overture-render.py --february --portrait
uv run --offline --with playwright python tools/overture-render.py --february --chapter
uv run --offline --with playwright python tools/overture-render.py --february --chapter --portrait
uv run --offline --with playwright python tools/overture-render.py --february --puzzle
uv run --offline --with playwright python tools/overture-render.py --february --puzzle --portrait
```
