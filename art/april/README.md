# AATF’s 2026 AI Year in Review · April

Open the [standalone player](../../AATF-2026-April.html) and select **Play April** for the 69-second chapter. **Play from the beginning** runs 3 minutes 58 seconds. **Sources** pauses on the current story. Select any dated timestamp to jump back into the film. The April panel has five scenes and 25 more reports. **Windmill game** opens March’s puzzle when the film ends.

## Watch the five scenes

| April time | Film time | Picture and sound |
| --- | --- | --- |
| 0:00–0:04 | 2:49–2:53 | The camera pans from March’s windmill to a butterfly perched on a brass key. The clarinet answers the piano. |
| 0:04–0:28 | 2:53–3:17 | The butterfly lifts off and turns. Two lights appear on its wings for Opus. When Mythos repeats the test, 181 lights sweep across the glass. The wings fold as the butterfly lands back on the key. |
| 0:28–0:38 | 3:17–3:27 | The camera moves down the desk to a sheet of paper. Skunky writes 6, 10 and 15. Each pair shares a factor. Each factor adds a pitch to the chord. The triangle opens onto the skyline. |
| 0:38–0:47 | 3:27–3:36 | January’s hundred paper planes return. Two more groups of a hundred bank in from opposite sides. The date, model version and agent count roll forward as the woodwinds and horn join the strings. The planes glide on after the count reaches 300. |
| 0:47–0:58 | 3:36–3:47 | The Firefox headline appears over the workroom. The music continues while the gears wait a second. The press prints one line for each of Mozilla’s 271 fixes. Skunky leans over the sheet, turns his left wrist and brings the stamp down at 0:56.10. |
| 0:58–1:09 | 3:47–3:58 | Ace drives the second return toward us. Skunky catches the ball and turns his paw to show it. The April 2025 scorecard turns to the December and March wins beside the April 2026 publication date. |

## Editorial choices

- On **April 7**, [Anthropic announced Project Glasswing](https://www.anthropic.com/glasswing) and limited access to Claude Mythos Preview. Each light represents one successful attempt in [Anthropic’s Firefox 147 lab test](https://www.anthropic.com/research/mythos-preview). A single flaw could account for several successes. Mozilla counted fixes in a separate Firefox release.
- **April 13.** Liam Price posted the proof. In the [authors’ account of the work](https://arxiv.org/html/2605.00301v1), the initial proof of Theorem 1.1 came from an autonomous GPT-5.4 Pro run. The authors wrote and reviewed the paper’s final proofs. Skunky’s three numbers illustrate the definition of a primitive set. The bound on the sum is explained in Sources.
- **April 20.** [Kimi K2.5](https://www.kimi.com/en/blog/kimi-k2-5) supported up to 100 parallel subagents. [Kimi K2.6](https://www.kimi.com/en/blog/kimi-k2-6) raised that limit to 300. Each plane represents one possible slot in the swarm.
- **April 21.** [Mozilla’s Firefox 150 report](https://www.firefox.com/en-US/blog/ai-security-zero-day-vulnerabilities/) dates the 271 fixes. The earlier Glasswing announcement appears separately. The speed of the press is an illustration.
- **April 22.** [The original study](https://www.nature.com/articles/s41586-026-10338-5#Fig3) records matches from April 2025. [Sony’s follow-up](https://ai.sony/archive/sony-ai-announces-breakthrough-research-in-real-world-artificial-intelligence-and-robotics) records a win over one pro in December and wins over three more in March. The second card counts distinct opponents Ace beat at least once. AATF choreographed the rally. The journal clipping is a prop.
- Keep the scorecard and journal for June. The later match records make the publication date worth revisiting.

## Art and sound

A six-second Seedance 2.5 study on Higgsfield guided the butterfly’s side profile and turn. The [flight path](../../src/april/glassMotion.ts) gives it three wingbeats on the ascent and two on the way back to the key. At 0:07 it’s already climbing toward the viewer. The [camera](../../src/april/glass.ts) holds still through both tests, with the gold inlay on the butterfly’s [chest](../../src/april/enamel.ts) facing us. The butterfly banks right and lowers its chest toward the table. The camera moves in on the shaft of the key. As the [near wing](../../src/april/butterfly.ts) folds over the shoulder, a single [glint](../../src/april/brass.ts) marks touchdown at 0:24.87.

The early compositions show [Glasswing](glasswing.webp), [paper](factors.webp), [flight](flock.webp), [the rally](rally.webp) and [the scorecard](journal.webp). For the press, use [the frame at contact](press-frame.webp) from the browser. The left fingers curl over the front of the handle. The thumb stays behind it. His head passes in front of the press. The elbow stays low through the swing. The [pose](../../src/april/pressPose.ts) drives the [drawing](../../src/april/stamp.ts) and the compression of the paper. A five-second Seedance 2.5 study on Higgsfield guided the lean and the wrist turn. All motion in the player runs in the browser.

The [receipts](usage.json) list 26 Nano Banana 3 jobs through OpenRouter, including the superseded press, grip and arm studies. The browser uses the packaged plates in [public/april](../../public/april/), animated geometry, and Skunky’s existing facial animation. The live text, numbers and dates come from code.

The arm that writes the numbers has the proportions Skunky has in the closing: a big paw, a short forearm and an elbow that points out to the left. The approved paw kept its place on the sheet and [a silhouette](arm-guide.webp) marked where the new arm should lie. The [first painting](../briefs/april-bent.json) filled it in, the [second](../briefs/april-bent-plain.json) cleared the elbow of circuit traces, and the [third](../briefs/april-writing-bent.json) rounded it. Eight more studies for this arm, USD 0.62 together, went unused and have no receipt here. [arm.mjs](arm.mjs) cuts the finished drawing for the browser. In [the scene](../../src/april/proof.ts) his arm hangs from a shoulder below the page. The pencil's tip stays on the ink, the wrist makes the small strokes, and the elbow [opens to reach the 6 and folds](../../src/april/nib.ts) for the numbers below it. The taller the screen, the closer to him the page lies at first. The camera then follows him down.

The [music notes](music.md) list the contact times. The film uses a continuous 238-second score. Only the new combined score adds the April pickup under the end of March.

The [workroom fades](../../src/april/timing.ts) carry the pictures and headlines together through dark blue. After Skunky lifts the stamp, the room fades out over 0.54 seconds. The court takes 0.32 seconds to reach full brightness, leaving 0.30 seconds before the first forehand.

## Build and verify locally

The ordinary build uses the prepared art and audio. It makes no model calls. Run from the repository root. The player embeds all media and text. Only opening an external source article requires internet access.

```sh
npm run outline
npm run april
npm test
uv run --offline --with playwright python tests/april.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/april.py
```

The browser checks mute their own audio output. They cover touch, keyboard, chapter jumps, the source panel, seeking, reduced motion, frame transitions and the windmill game. In development, open `/april.html#t=176.72` for takeoff, `#t=187.3` for the lit wings, `#t=206.35` for the paper opening, `#t=211.2` for the rolling count, `#t=216.42` for the idle press, `#t=224.81` for the upswing, `#t=225.10` for the stamp, `#t=231.04` for the catch or `#t=235.41` for the publication date.

Repack the local art masters with `node tools/april-art.mjs` only when the plates change. To rebuild the soundtrack, run `uv run --offline tools/april-score.py` with the March master in place. Rebuild the standalone player after either step.

The [catch study](catch.webp) sets the colors for Skunky’s paw. A five-second Seedance 2.5 reference on Higgsfield guided the motion. The [hand](../../src/april/grip.ts) closes around the ball with the palm facing Ace, then turns toward the viewer. The [renderer](../../src/april/glove.ts) checks depth at the fingers, thumb and ball as they turn. The reference footage stays out of the player.

## Video exports

The 11-second [Ace clip](../../AATF-2026-April-Ace.mp4) and [portrait version](../../AATF-2026-April-Ace-Portrait.mp4) start at the first exchange. The final return leaves the red paddle at 3.58 seconds. Skunky catches it at 4.04.

The [April video](../../AATF-2026-April-Only.mp4) and [portrait video](../../AATF-2026-April-Only-Portrait.mp4) run at 1080p and 30 fps. All previews include the stereo score. Watch Glasswing at 60 fps in [landscape](../../AATF-2026-April-Glasswing.mp4) or [portrait](../../AATF-2026-April-Glasswing-Portrait.mp4). For a 60 fps look at the movement from the formation through the scorecard, use the [widescreen detail](../../AATF-2026-April-Rally.mp4) or the [portrait detail](../../AATF-2026-April-Rally-Portrait.mp4). The [full widescreen film](../../AATF-2026-April.mp4) and [full portrait film](../../AATF-2026-April-Portrait.mp4) include the opening through April.

```sh
uv run --offline --with playwright python tools/overture-render.py --april --chapter --threads 4
python3 tools/overture-assemble.py April
uv run --offline --with playwright python tools/overture-render.py --april --glasswing --threads 4
uv run --offline --with playwright python tools/overture-render.py --april --rally --threads 4
uv run --offline --with playwright python tools/overture-render.py --april --ace --threads 4
```

Repeat these commands with `--portrait` for vertical video. Assembly verifies both video streams, all 7,140 frame timestamps and the full audio track against the inputs. It uses the March video and the April chapter without re-encoding. For a clean render of all chapters, run `uv run --offline --with playwright python tools/overture-render.py --april --threads 4`.
