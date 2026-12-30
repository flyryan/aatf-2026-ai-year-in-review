# AATF’s 2026 AI Year in Review · May

[Watch May online](https://2026.aatf.ai/#t=270), or run `npm run may` from the project root to build the local player, `AATF-2026-May.html`. **Play May** runs 2:16. **Play from the beginning** runs 6:14. Sound starts with playback.

The player isn’t kept in Git, and no video is kept. The commands [below](#build-and-verify-locally) make them.

## Watch the twelve scenes

| May time | Film time | Picture and sound |
| --- | --- | --- |
| 0:00–0:09 | 3:58–4:07 | The camera leaves April’s scorecard. A paper slides onto the same desk. Five notes trace a chain of divisors, from 60 down to 1. |
| 0:09–0:19 | 4:07–4:17 | Both arms stand on the workbench as it comes into view. They wait a beat, then lift two corners and fold the towel. |
| 0:19–0:27 | 4:17–4:25 | Four waves of light cross Colossus 1 at dusk. Both strips of roof lights come on. |
| 0:27–0:38 | 4:25–4:36 | The printer advances one sheet in two bursts. Google’s zero-day report comes first. Daybreak follows. |
| 0:38–0:49 | 4:36–4:47 | A glasswing leads the camera across the same desk. Three of ten lamps light up at a model power plant. |
| 0:49–1:00 | 4:47–4:58 | The number of agents on the screen grows from five to 93. Their work reveals the windmill. |
| 1:00–1:11 | 4:58–5:09 | Skunky types “Make it snow.” The sails keep turning as the field turns white. |
| 1:11–1:36 | 5:09–5:34 | Seven pairs of pins become nine at 30°. The camera pulls back to trace 16 points at the same distance from the center. |
| 1:36–1:46 | 5:34–5:44 | Nine of 353 stars light up for the Erdős results. The sequence results get a separate set of 44 lights. |
| 1:46–1:56 | 5:44–5:54 | April’s butterfly flies down the aisle as banks of lights come on. |
| 1:56–2:03 | 5:54–6:01 | The business page compares Anthropic’s February and May valuations. A paper plane lifts from the corner. |
| 2:03–2:16 | 6:01–6:14 | Planes leave the teal Zig book and unfold into pages for the red Rust volume. Both titles stay in view. |

## Try the pins

At [5:18](https://2026.aatf.ai/#t=318), choose **Pause to tilt the pins**. Drag the upper brass rail to the right, use the slider or press End with the slider focused. At 30°, the two diagonals measure one unit each. Home resets the board. Play resumes at the same film time. The [board](../../src/may/pins.ts) calculates all 15 distances between the six pins. The video exports show the same move automatically.

## What the pictures mean

- **May 1.** The [paper](https://arxiv.org/abs/2605.00301) includes April’s result and two further results, one for a revised version of the Banks–Martin conjecture. The paper on the desk illustrates [one path through the divisors](https://terrytao.wordpress.com/2026/05/03/primitive-sets-and-von-mangoldt-chains-erdos-problem-1196-and-beyond/). A primitive set can contain at most one number on that path.
- **May 5.** [Ai2 released MolmoAct 2](https://allenai.org/blog/molmoact2) and 700 hours of demonstrations across many tasks. The towel fold illustrates what the robot learned after further training. Episode 31662 of [Ai2’s two-arm dataset](https://huggingface.co/datasets/allenai/MolmoAct2-BimanualYAM-Dataset) guided the motion of the grippers and the cloth.
- **May 6.** [Anthropic booked the computing capacity](https://www.anthropic.com/news/higher-limits-spacex) at Colossus 1. The aerial view illustrates its scale. The rows of lights follow the music.
- **May 11.** [Google’s threat analysts](https://cloud.google.com/blog/topics/threat-intelligence/ai-vulnerability-exploitation-initial-access) suspected a criminal group used AI to develop a zero-day exploit. [OpenAI announced Daybreak](https://x.com/OpenAI/status/2053939702110269822) the same day. The two reports describe separate events.
- **May 13.** The [UK AI Security Institute](https://www.aisi.gov.uk/blog/how-fast-is-autonomous-ai-cyber-capability-advancing) tested models in a simulation. The researchers provided initial access and ran the tests without active defenders.
- **May 19.** In [Google’s operating system demo](https://antigravity.google/blog/google-antigravity-built-an-os/), 93 subagents made 15,314 model calls. The AATF animation uses its own windmill as the example on the screen.
- **May 19.** AATF animated its own windmill to illustrate [Google’s video editing announcement](https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates/). The example uses the same camera, sails and coastline before and after the change.
- **May 20.** The pins introduce the unit distance question. The expanding lattice shows the benchmark Erdős expected to be close to optimal. [OpenAI’s construction](https://openai.com/index/model-disproves-discrete-geometry-conjecture/) covers arbitrarily large sets. [Nine mathematicians](https://arxiv.org/abs/2605.20695) checked the argument. [Will Sawin](https://arxiv.org/abs/2605.20579) gave the explicit exponent cited in Sources. The exact maximum remains open.
- **May 21.** [AlphaProof Nexus](https://arxiv.org/html/2605.22763v1#S3.T1) reports nine formal statements across seven Erdős problem numbers. The star positions are illustrative. The October Science paper covers these same results.
- **May 22.** [Glasswing’s first update](https://www.anthropic.com/news/glasswing-initial-update) counted high or critical findings. Patches and distribution took additional work. April’s wing lights counted successful attempts in a lab test. The May cabinet lights represent the scale of the discoveries. Four trails carry light from the wings to the two levels on each side. Each rack lights where the sparks reach it, then the light spreads to the edges. The nearest banks light first.
- **May 28.** [The funding announcement](https://www.anthropic.com/news/series-h) gives the post-investment valuation. The newspaper compares like figures from February and May.
- **May 28.** [Claude Code’s dynamic workflows](https://claude.com/blog/introducing-dynamic-workflows-in-claude-code) entered research preview. [Jarred Sumner](https://bun.com/blog/bun-in-rust) had early access. The Bun team [merged the change on May 14](https://github.com/oven-sh/bun/pull/30412). The book uses short examples written for the film. The team still had work to finish before shipping the port.

The [May outline](../../research/outline/05.json) orders the twelve scenes. **Sources** also includes 23 shorter reports, including the [May 4 investigation in Kenya](https://www.lighthousereports.com/methodology/how-we-investigated-kenyas-ai-means-testing-system/).

## Artwork and music

The [production record](usage.json) covers 42 Nano Banana 3 images generated through AATF’s OpenRouter account. It includes 17 studies, ten sets, five animated parts, one seat extension, one repair and eight retired images. The new desk continues below the original framing in both the compass and book shots. A blank machine lets the paper, ink and perforations feed together. The repair is the printer's [bare roller](press-bare.webp). The browser draws the one sheet that comes up behind the front bar and rolls over it.

[Divisors](paper.webp) · [Towel fold](fold.webp) · [Colossus 1](colossus.webp) · [Winter](winter.webp) · [Typing](typing.webp) · [Paws and keys](keys.webp) · [Compass](compass.webp) · [Pins](hinge.webp) · [Glasswing](return.webp) · [Business page](funding.webp) · [Bun](workflows.webp) · [Separate volumes](editions.webp) · [Newswire](wire.webp) · [Simulation](range.webp) · [Operating system](parallel.webp) · [Proofs](atlas.webp)

The typing shot keeps the composition of the [original drawing](typing.webp). The camera stays still on phones and desktops. The [extended painting](../../public/may/typing-room.webp) fills the space above and below the desk. A five-second Seedance 2.5 study of the same drawing guided the [glance at the keys and the smile after Enter](../../src/may/typingFace.ts). The browser draws both [paws](../../src/may/paws.ts) and depresses the [keys](../../src/may/keyboard.ts) in time with the score. The player contains no reference footage.

The [score and cue sheet](music.md) explains where the piano enters under April’s closing chord. The browser uses a continuous stereo track. The earlier masters and the public April audio remain unchanged.

## Build and verify locally

The versioned art and soundtrack are sufficient to build the offline player. The art and score tools use local production masters only when regenerating those assets.

```sh
npm run may
npm test
uv run --offline --with playwright python tests/may.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/may.py
```

The video render uses `working/may/score.wav`. To make that file from the April WAV, run `uv run --offline tools/may-score.py`. This also replaces `public/may/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/may/score.m4a` brings it back. The assembly step joins the chapter to the film through April in the same orientation, which isn’t kept. Make that [first](../april/README.md#video-exports). It checks all 11,220 frame timestamps and compares both picture streams and the score against their inputs.

```sh
uv run --offline --with playwright python tools/overture-render.py --may --chapter --threads 4
python3 tools/overture-assemble.py May
uv run --offline --with playwright python tools/overture-render.py --may --chapter --threads 4 --portrait
python3 tools/overture-assemble.py May --portrait
```

To inspect the paw movements at 60 fps, render the typing shot with one second of the neighboring scenes at either end.

```sh
uv run --offline --with playwright python tools/overture-render.py --may --typing --threads 4
uv run --offline --with playwright python tools/overture-render.py --may --typing --threads 4 --portrait
```
