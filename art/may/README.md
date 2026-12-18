# AATF’s 2026 AI Year in Review · May

Open the [local player](../../AATF-2026-May.html). **Play May** runs 1:33. **Play from the beginning** runs 5:31. Sound starts with playback. The public site remains on the [April cut](https://2026.aatf.ai/#t=169).

[May in landscape](../../AATF-2026-May-Only.mp4) · [May in portrait](../../AATF-2026-May-Only-Portrait.mp4) · [Full film in landscape](../../AATF-2026-May.mp4) · [Full film in portrait](../../AATF-2026-May-Portrait.mp4)

## Watch the eight scenes

| May time | Film time | Picture and sound |
| --- | --- | --- |
| 0:00–0:09 | 3:58–4:07 | The camera leaves April’s scorecard. A paper slides onto the same desk. Five notes trace a chain of divisors, from 60 down to 1. |
| 0:09–0:19 | 4:07–4:17 | Two robot arms grip the corners of a red towel, lift together and lay the cloth down in a single fold. |
| 0:19–0:27 | 4:17–4:25 | Four waves of light cross Colossus 1 at dusk. Both strips of roof lights come on. |
| 0:27–0:38 | 4:25–4:36 | Skunky smiles and types “Make it snow.” January’s windmill keeps turning as the field turns white. Its melody returns. |
| 0:38–1:03 | 4:36–5:01 | Skunky sets a compass between two pins. Seven pairs become nine as the pins tilt. The camera pulls back to a square lattice and traces 16 points at the same distance from the center. The result stays on screen for seven seconds. |
| 1:03–1:13 | 5:01–5:11 | April’s butterfly flies down an aisle as banks of lights come on. Glass harmonics follow the light across the room. |
| 1:13–1:20 | 5:11–5:18 | The business page compares Anthropic’s February and May valuations. A paper plane lifts from the corner. |
| 1:20–1:33 | 5:18–5:31 | Planes unfold into pages as Skunky watches Bun’s code change from Zig to Rust. The book closes on the last beat. |

## Try the pins

At 4:42, choose **Pause to tilt the pins**. Drag the upper brass rail to the right, use the slider or press End with the slider focused. At 30°, the two diagonals measure one unit each. Home resets the board. Play resumes at the same film time. The [board](../../src/may/pins.ts) calculates all 15 distances between the six pins. The video exports show the same move automatically.

## What the pictures mean

- **May 1.** The [paper](https://arxiv.org/abs/2605.00301) includes April’s result and two further results, one for a revised version of the Banks–Martin conjecture. The paper on the desk illustrates [one path through the divisors](https://terrytao.wordpress.com/2026/05/03/primitive-sets-and-von-mangoldt-chains-erdos-problem-1196-and-beyond/). A primitive set can contain at most one number on that path.
- **May 5.** [Ai2 released MolmoAct 2](https://allenai.org/blog/molmoact2) and 700 hours of demonstrations across many tasks. The towel fold illustrates what the robot learned after further training. Episode 31662 of [Ai2’s two-arm dataset](https://huggingface.co/datasets/allenai/MolmoAct2-BimanualYAM-Dataset) guided the motion of the grippers and the cloth.
- **May 6.** [Anthropic booked the computing capacity](https://www.anthropic.com/news/higher-limits-spacex) at Colossus 1. The aerial view illustrates its scale. The rows of lights follow the music.
- **May 19.** AATF animated its own windmill to illustrate [Google’s video editing announcement](https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates/). The example uses the same camera, sails and coastline before and after the change.
- **May 20.** The pins introduce the unit distance question. The expanding lattice shows the benchmark Erdős expected to be close to optimal. [OpenAI’s construction](https://openai.com/index/model-disproves-discrete-geometry-conjecture/) covers arbitrarily large sets. [Nine mathematicians](https://arxiv.org/abs/2605.20695) checked the argument. [Will Sawin](https://arxiv.org/abs/2605.20579) gave the explicit exponent cited in Sources. The exact maximum remains open.
- **May 22.** [Glasswing’s first update](https://www.anthropic.com/news/glasswing-initial-update) counted high or critical findings. Patches and distribution took additional work. April’s wing lights counted successful attempts in a lab test. The May cabinet lights represent the scale of the discoveries.
- **May 28.** [The funding announcement](https://www.anthropic.com/news/series-h) gives the post-investment valuation. The newspaper compares like figures from February and May.
- **May 28.** [Claude Code’s dynamic workflows](https://claude.com/blog/introducing-dynamic-workflows-in-claude-code) entered research preview. [Jarred Sumner](https://bun.com/blog/bun-in-rust) had early access. The Bun team [merged the change on May 14](https://github.com/oven-sh/bun/pull/30412). The book uses short examples written for the film. The team still had work to finish before shipping the port.

The [May outline](../../research/outline/05.json) orders the eight scenes. **Sources** also includes 26 shorter reports, including the [May 4 investigation in Kenya](https://www.lighthousereports.com/methodology/how-we-investigated-kenyas-ai-means-testing-system/).

## Artwork and music

The [production record](usage.json) covers 30 Nano Banana 3 images generated through AATF’s OpenRouter account. The record includes 12 studies, seven backgrounds, a seat extension, three character or prop layers and seven retired images.

[Divisors](paper.webp) · [Towel fold](fold.webp) · [Colossus 1](colossus.webp) · [Winter](winter.webp) · [Typing](typing.webp) · [Paws and keys](keys.webp) · [Compass](compass.webp) · [Pins](hinge.webp) · [Glasswing](return.webp) · [Business page](funding.webp) · [Bun](workflows.webp)

The [typing shot](../../AATF-2026-May-Typing.mp4) keeps the composition of the [original drawing](typing.webp). The camera stays still on [phones](../../AATF-2026-May-Typing-Portrait.mp4) and desktops. The [extended painting](../../public/may/typing-room.webp) fills the space above and below the desk. A five-second Seedance 2.5 study of the same drawing guided the [glance at the keys and the smile after Enter](../../src/may/typingFace.ts). The browser draws both [paws](../../src/may/paws.ts) and depresses the [keys](../../src/may/keyboard.ts) in time with the score. The player contains no reference footage.

The [score and cue sheet](music.md) explains where the piano enters under April’s closing chord. The browser uses a continuous stereo track. The earlier masters and the public April audio remain unchanged.

## Build and verify locally

The versioned art and soundtrack are sufficient to build the offline player. The art and score tools use local production masters only when regenerating those assets.

```sh
npm run may
npm test
uv run --offline --with playwright python tests/may.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/may.py
```

The video render uses `working/may/score.wav`. To make that file from the April WAV, run `uv run --offline tools/may-score.py`. The assembly step uses the approved April video of the matching orientation. It checks all 9,930 frame timestamps and compares both picture streams and the score against their inputs.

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
