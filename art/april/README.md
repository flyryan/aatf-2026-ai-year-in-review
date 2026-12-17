# AATF’s 2026 AI Year in Review · April

Open the [standalone player](../../AATF-2026-April.html) and select **Play April** for the 63-second chapter. **Play from the beginning** runs 3 minutes 52 seconds. **Sources** pauses on the current story. Select any dated timestamp to jump back into the film. The April panel has five scenes and 25 more reports. **Windmill game** opens March’s puzzle when the film ends.

## Watch the five scenes

| April time | Film time | Picture and sound |
| --- | --- | --- |
| 0:00–0:24 | 2:49–3:13 | The camera pans from March’s windmill to a butterfly perched on a brass key. It lifts off and turns. Two lights appear on its wings for Opus. When Mythos repeats the test, 181 lights sweep across the glass. The wings fold as the butterfly lands back on the key. |
| 0:24–0:34 | 3:13–3:23 | The camera moves down the desk to a sheet of paper. Skunky writes 6, 10 and 15. Each pair shares a factor. Each factor adds a pitch to the chord. The triangle opens onto the skyline. |
| 0:34–0:42 | 3:23–3:31 | January’s hundred paper planes return. Two more groups of a hundred bank in from opposite sides. The date, model version and agent count roll forward as the woodwinds and horn join the strings. |
| 0:42–0:52 | 3:31–3:41 | Look for the glasswing beside the counter. The press prints one line for each of Mozilla’s 271 fixes. Skunky leans over the sheet, turns his left wrist and brings the stamp down at 0:50.10. |
| 0:52–1:03 | 3:41–3:52 | Ace returns the first shot and misses the second. Skunky catches the ball. The April 2025 scorecard turns to the December and March wins beside the April 2026 publication date. |

## Editorial choices

- On **April 7**, [Anthropic announced Project Glasswing](https://www.anthropic.com/glasswing) and limited access to Claude Mythos Preview. Each light represents one successful attempt in [Anthropic’s Firefox 147 lab test](https://www.anthropic.com/research/mythos-preview). A single flaw could account for several successes. Mozilla counted fixes in a separate Firefox release.
- **April 13.** Liam Price posted the proof. In the [authors’ account of the work](https://arxiv.org/html/2605.00301v1), the initial proof of Theorem 1.1 came from an autonomous GPT-5.4 Pro run. The authors wrote and reviewed the paper’s final proofs. Skunky’s three numbers illustrate the definition of a primitive set. The bound on the sum is explained in Sources.
- **April 20.** [Kimi K2.5](https://www.kimi.com/en/blog/kimi-k2-5) supported up to 100 parallel subagents. [Kimi K2.6](https://www.kimi.com/en/blog/kimi-k2-6) raised that limit to 300. Each plane represents one possible slot in the swarm.
- **April 21.** [Mozilla’s Firefox 150 report](https://www.firefox.com/en-US/blog/ai-security-zero-day-vulnerabilities/) dates the 271 fixes. The earlier Glasswing announcement appears separately. The speed of the press is an illustration.
- **April 22.** [The original study](https://www.nature.com/articles/s41586-026-10338-5#Fig3) records matches from April 2025. [Sony’s follow-up](https://ai.sony/archive/sony-ai-announces-breakthrough-research-in-real-world-artificial-intelligence-and-robotics) records a win over one pro in December and wins over three more in March. The second card counts distinct opponents Ace beat at least once. AATF choreographed the rally. The journal clipping is a prop.
- Keep the scorecard and journal for June. The later match records make the publication date worth revisiting.

## Art and sound

A six-second Seedance 2.5 study on Higgsfield guided the butterfly’s side profile and turn. The [flight path](../../src/april/glassMotion.ts) gives it three wingbeats on the ascent and two on the way back to the key. The [drawing](../../src/april/butterfly.ts) puts the near wing in front of the shoulder and tips the head down when the feet touch brass.

The early compositions show [Glasswing](glasswing.webp), [paper](factors.webp), [flight](flock.webp), [the rally](rally.webp) and [the scorecard](journal.webp). For the press, use [the frame at contact](press-frame.webp) from the browser. The left fingers curl over the front of the handle. The thumb stays behind it. His head passes in front of the press. The elbow stays low through the swing. The [pose](../../src/april/pressPose.ts) drives the [drawing](../../src/april/stamp.ts) and the compression of the paper. A five-second Seedance 2.5 study on Higgsfield guided the lean and the wrist turn. All motion in the player runs in the browser.

The [receipts](usage.json) include all 21 Nano Banana 3 jobs through OpenRouter, including four superseded press and grip studies. The browser uses the packaged plates in [public/april](../../public/april/), animated geometry, and Skunky’s existing facial animation. The live text, numbers and dates come from code.

The [music notes](music.md) list the contact times. The film uses a continuous 232-second score. Only the new combined score adds the April pickup under the end of March.

## Build and verify locally

The ordinary build uses the prepared art and audio. It makes no model calls. Run from the repository root. The player embeds all media and text. Only opening an external source article requires internet access.

```sh
npm run outline
npm run april
npm test
uv run --offline --with playwright python tests/april.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/april.py
```

The browser checks mute their own audio output. They cover touch, keyboard, chapter jumps, the source panel, seeking, reduced motion, frame transitions and the windmill game. In development, open `/april.html#t=172.72` for takeoff, `#t=183.3` for the lit wings, `#t=202.35` for the paper opening, `#t=207.2` for the rolling count, `#t=218.81` for the upswing, `#t=219.10` for the stamp, `#t=225.04` for the catch or `#t=229.41` for the publication date.

Repack the local art masters with `node tools/april-art.mjs` only when the plates change. To rebuild the soundtrack, run `uv run --offline tools/april-score.py` with the March master in place. Rebuild the standalone player after either step.

## Video exports

The [April video](../../AATF-2026-April-Only.mp4), [portrait video](../../AATF-2026-April-Only-Portrait.mp4) and [silent copy](../../AATF-2026-April-Silent.mp4) run at 1080p and 30 fps. Watch Glasswing at 60 fps in [landscape](../../AATF-2026-April-Glasswing.mp4) or [portrait](../../AATF-2026-April-Glasswing-Portrait.mp4). For a 60 fps look at the movement from the formation through the scorecard, use the [widescreen detail](../../AATF-2026-April-Rally.mp4) or the [portrait detail](../../AATF-2026-April-Rally-Portrait.mp4). The [full widescreen film](../../AATF-2026-April.mp4) and [full portrait film](../../AATF-2026-April-Portrait.mp4) include the opening through April.

```sh
uv run --offline --with playwright python tools/overture-render.py --april --chapter --threads 4
python3 tools/overture-assemble.py April
uv run --offline --with playwright python tools/overture-render.py --april --glasswing --threads 4
uv run --offline --with playwright python tools/overture-render.py --april --rally --threads 4
```

Repeat these commands with `--portrait` for vertical video. Assembly verifies both video streams, all 6,960 frame timestamps and the full audio track against the inputs. It uses the March video and the April chapter without re-encoding. For a clean render of all chapters, run `uv run --offline --with playwright python tools/overture-render.py --april --threads 4`.

```sh
ffmpeg -nostdin -v error -y -i AATF-2026-April-Only.mp4 -map 0:v:0 -an -c:v copy -movflags +faststart -metadata 'title=AATF’s 2026 AI Year in Review · April · Silent preview' AATF-2026-April-Silent.mp4
```
