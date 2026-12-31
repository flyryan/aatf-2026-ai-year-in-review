# AATF’s 2026 AI Year in Review

An animated film about AI in 2026, drawn live in your browser. It runs 39:32, and code in this repository draws every scene while you watch.

**[Watch the film at 2026.aatf.ai](https://2026.aatf.ai/)** · [Take it apart](https://flyryan.github.io/aatf-2026-ai-year-in-review/) · [How it was made](#how-it-was-made) · [Run it](#run-it) · [Read the code](#read-the-code)

[![Skunky, a skunk with a red scarf, stands on the golden prow of an airship. Across the water a city climbs to a white tower, with gold rings turning around its top and the sun behind it.](docs/pictures/city.webp)](https://2026.aatf.ai/#t=1482.6)

Skunky takes you through the year one month at a time. He starts in January with five Claude Code sessions in a terminal and ends on New Year’s morning, asleep at his desk. The stories come from [AI News Daily](https://news.aatf.ai/), which AATF, the AI Acceleration Task Force at TrendAI, publishes every day. Open **Sources** at any moment to read the story on screen and the reporting behind it.

Each picture on this page is a frame of the film. Click one to go to that second.

<table>
<tr>
<td width="50%" valign="top"><a href="https://2026.aatf.ai/#t=117.6"><img src="docs/pictures/mars.webp" alt="A white rover follows a dashed line across red dunes. The headline reads: Claude helped plan 456 meters of driving on Mars."></a><br><b>1:57, January.</b> Perseverance drives a route that Claude helped plan.</td>
<td width="50%" valign="top"><a href="https://2026.aatf.ai/#t=770.9"><img src="docs/pictures/navier-stokes.webp" alt="A blue and green whirlpool seen from above, with a gold light at its center."></a><br><b>12:50, September.</b> The way down into the Navier–Stokes whirlpool.</td>
</tr>
<tr>
<td valign="top"><a href="https://2026.aatf.ai/#t=941.1"><img src="docs/pictures/library.webp" alt="Hundreds of sheets of paper swirl through a round library under a glass dome."></a><br><b>15:41, October.</b> OpenAI released 722 math papers by one AI model. There is a sheet for each.</td>
<td valign="top"><a href="https://2026.aatf.ai/#t=1423"><img src="docs/pictures/lean.webp" alt="A cathedral made of small blue lights around a glowing rose window. The text reads: Claude used Lean to check its work. The published proof spanned over 17 million lines. One light for each of the 175,187 files."></a><br><b>23:43, November.</b> The Lean proof of the Riemann hypothesis, with one light for each file.</td>
</tr>
<tr>
<td valign="top"><a href="https://2026.aatf.ai/#t=1691.4"><img src="docs/pictures/whale.webp" alt="A blue whale flies over snowy roofs at night with a lit castle on its back."></a><br><b>28:11, December.</b> “The City That Answered”. GPT-6.3 Astra had six hours to make it on its own.</td>
<td valign="top"><a href="https://2026.aatf.ai/#t=1824.6"><img src="docs/pictures/snow.webp" alt="Snow falls on a small town folded from handwritten paper while Skunky looks on, chin on his paw. The text reads: Now snow. And let the snow take all its time."></a><br><b>30:24, December.</b> “Fourteen Lines”. Claude Opus 5.6 had six hours to make it on its own.</td>
</tr>
</table>

## Watch a picture being drawn

Pause anywhere and press **D**, or choose **Watch it being drawn**. The player repeats every call that made the picture, in order, and you can drag through them.

<a href="https://2026.aatf.ai/#t=535"><img src="docs/pictures/drawn.webp" alt="The player draws a frame step by step: a city at sunset, the rails, a signal, a teal steam engine named Fable 5, its carriage and last the headline. A counter runs to 1,030 of 1,030 steps."></a>

This is [8:55](https://2026.aatf.ai/#t=535): 1,030 steps and three painted pieces. Under the picture, the player says how many milliseconds the film needs for it on your device.

## How it was made

The film took fifteen days, from the first message on December 16 to the finished cut on December 30. One person directed. AI painted, coded and composed.

| Who or what | Did what |
| --- | --- |
| **Ryan Duff** | The idea, the choice of stories, the direction and the final word |
| **GPT-6.3 Astra**, OpenAI | Film, code, animation and score, from the opening to December’s first full cut |
| **Claude Opus 5.6**, Anthropic | From December 22: June’s railway yard, nine December stories, the New Year’s Eve scene and the credits |
| **Nano Banana 3**, Google | The paintings. June’s railway yard is by **GPT Image 2.5**, OpenAI |
| **Seedance 2.5 and 2.6**, ByteDance | Short motion studies, watched for timing and movement. The making-of shows single frames of them |
| **Blender** | Camera plans, the windmill’s mechanism and the mesh of the whale |
| **GPT-6.3 Astra with OpenAI Sound** | Sound design, Foley and the remastering of the score |

No scene is generated video. The paintings are cut into layers, which code moves, lights and combines. The whale, the paper town and the hall of the making-of are built in 3D. The one piece of footage is a clip from Numberphile’s interview with Terence Tao, at [22:19](https://2026.aatf.ai/#t=1339).

The film tells this story itself, with the first attempts and the notes that changed them, from [33:33](https://2026.aatf.ai/#t=2013.6).

### How Skunky learned to type

<table>
<tr>
<td width="50%" valign="top"><a href="https://2026.aatf.ai/#t=338"><img src="docs/pictures/typing.webp" alt="Skunky types at a wooden desk under a brass lamp. On the monitor snow falls around a windmill above the words: Make it snow."></a><br><b>5:38.</b> The finished shot.</td>
<td width="50%" valign="top"><a href="https://2026.aatf.ai/#t=2057"><img src="docs/pictures/bones.webp" alt="The same desk in a dark hall. Skunky’s arms and face are painted, and the rest of him is still a gold outline."></a><br><b>34:17.</b> The making-of: fur grows over the drawing.</td>
</tr>
</table>

Skunky types “Make it snow.” As he presses Enter, his eyes turn to the screen a fraction of a second before his head follows.

In the first version, his arms disappeared below the frame, and the paws at the keyboard looked like they belonged to someone else. We pulled the camera back until both arms were visible from shoulder to fingertip. The camera stays there for the whole shot.

- **Drawing.** Nano Banana 3 painted the [desk and character studies](art/may/README.md). A [taller painting](public/may/typing-room.webp) gives phones more room above the lamp and below the desk.
- **Motion.** A five-second Seedance study helped us time the glance at the keys and the smile after Enter. The [face animation](src/may/typingFace.ts) follows that timing.
- **Keystrokes.** The [keyboard map](src/may/keyboard.ts) assigns each letter to a finger. The browser draws [both paws](src/may/paws.ts) and presses the keys in time with the sound.

The shot was in the film 90 minutes after the note about the first paws.

### The windmill

[![A wooden box with nine brass gears over painted water, two bells and a windmill. A red marble sits on a gear, and a cursor points at the next one.](docs/pictures/windmill.webp)](https://2026.aatf.ai/#t=731.5)

The film explains ARC-AGI-3 with a puzzle of its own. At [3:10](https://2026.aatf.ai/#t=190) a marble leaves its cup. The puzzle returns in April, [July](https://2026.aatf.ai/#t=601), [August](https://2026.aatf.ai/#t=670) and [September](https://2026.aatf.ai/#t=725), always where the marble last stopped. In [November](https://2026.aatf.ai/#t=1293) the marble crosses the bridge on its 24th move, and the sails turn. To play it yourself, choose **Windmill game** on the last screen of the film and ring both bells to open the bridge. The [windmill notes](research/windmill.md) have the rules, the shortest solution and what an ARC-AGI-3 score measures.

### Three more to look for

- **Five notes.** In the [opening](https://2026.aatf.ai/#t=38) five terminal windows light up, each with its own note. A harp and a piano play the same notes as [July’s train](https://2026.aatf.ai/#t=530) leaves the station. Read the [lead sheet](art/july/July.abc) and the [cue sheet](art/july/music.md).
- **The greeting.** At [10:44](https://2026.aatf.ai/#t=644) a woman signs “Nice to meet you” in ASL. The phone translates, then Skunky waves. The [notes](art/august/README.md#the-greeting-at-1012) and the [tests](tests/august.mjs) cover palm direction, fingertip contact and the pause before he answers.
- **The observatory.** At [12:52](https://2026.aatf.ai/#t=772) the camera rises out of a pool and swings around Skunky. Compare the [Blender study](tools/navier-blender.py) with the [animation in the browser](src/september/witness.ts). The [flow notes](art/september/flow.md) show how the lights follow the velocity field of the Navier–Stokes paper, and where the picture takes liberties.

## Run it

You need Node.js 24 and npm. The shallow clone below is about half a gigabyte, and the full history a little over one gigabyte.

```sh
git clone --depth 1 https://github.com/flyryan/aatf-2026-ai-year-in-review.git
cd aatf-2026-ai-year-in-review
npm ci
npm run dev
```

Open <http://127.0.0.1:5173/december.html> for the film, or a single month such as `/august.html`. These pages start at Skunky’s desk, so a scene comes 32 seconds earlier than on the site.

The film is set in Gotham, which we can’t give away. A build from this repository uses Montserrat in its place unless you put your own `Gotham-Bold.otf` and `Gotham-Black.otf` in `public/fonts/`.

To get the whole film as one file that plays offline, install Google Chrome and FFmpeg as well, then build and check it:

```sh
npm run review:site
node tools/check-film.mjs
```

The result is `AATF-2026-Film.html`, about 240 MB with the artwork and the score inside.

## Read the code

TypeScript, Canvas 2D and WebGL 2, with [three.js](https://threejs.org/) for the 3D scenes. There is no animation library. Every scene is a function of the time in the film, so the player can jump to any second and draw it.

Good places to start:

- [src/overture/player.ts](src/overture/player.ts): the player, with its clock, sound, seeking and captions
- [src/december/reel.ts](src/december/reel.ts): December’s scenes in order, after the eleven months before them
- [src/overture/drawing/tape.ts](src/overture/drawing/tape.ts): recording every canvas and WebGL call of a frame to play it back
- [src/overture/vortex.ts](src/overture/vortex.ts): the window lights that spiral out of the city in the opening
- [src/windmill/puzzle.ts](src/windmill/puzzle.ts): the rules of the windmill
- [src/september/streamlines.ts](src/september/streamlines.ts): streamlines of the Navier–Stokes paper’s reference field
- [src/riemann/lightfield.ts](src/riemann/lightfield.ts): the cathedral’s 175,187 lights
- [src/astra/body.ts](src/astra/body.ts): the whale, from Blender’s rings to a moving body
- [src/opus/paper.ts](src/opus/paper.ts): the shaders of the handwritten paper town
- [src/ending/station.ts](src/ending/station.ts): the contract between the making-of hall and its rooms
- [worker/film.mjs](worker/film.mjs): the Cloudflare Worker that serves the film

Each month has a folder in `src/`, with its working notes, scores and image prompts in `art/` and the files it loads in `public/`. `art/briefs/` holds 430 image prompts. `tools/` has the scripts that paint, mix, measure and build. See the [guide to the notes](docs/README.md) for more.

## Tests

```sh
npm run check
npm test
```

The first command runs the TypeScript compiler. The second tests the scenes, timing, captions, player and Worker, in about four minutes on a fast PC. The [workflow](.github/workflows/film.yml) runs them for every pull request and plays the built film in Chrome. [Publishing the film](docs/releases.md) describes a release.

## Where the news comes from

In the film, **Sources** (key **S**) lists every story with links to the original reporting. The research behind it is in [research/](research/README.md): the [catalog](research/2026-catalog.json) of candidate stories, the [outline](research/outline) for each month, and the [checks](research/checks) that say why a story was chosen and what its claim rests on.

## How the repository grew

It starts with [three pitches](https://flyryan.github.io/aatf-2026-ai-year-in-review/pitches.html), and fourteen tags mark the way from the first sketches to September. The [production history](docs/history.md) shows how to build an old cut and how the early commits were put together.

## Credits and license

The film names every recording, work and typeface under **Sources**, and [THIRD-PARTY.md](THIRD-PARTY.md) lists them with their terms. Among them:

- Orchestra and solo violin: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), CC0. Drums: [Karoryfer Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums), CC0.
- Choir: [VocalSet: A Singing Voice Dataset](https://doi.org/10.5281/zenodo.1442513) by Wilkins, Seetharaman, Wahl and Pardo (2018), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via [Epic Choir](https://github.com/thepok/epic-choir) by thepok, CC BY 4.0. Modified: retuned, layered, sequenced and mixed for this film.
- Whale calls: NOAA PMEL and the National Park Service. Field recordings: 86 from Freesound and BigSoundBank, all CC0.
- 3D: [three.js](https://github.com/mrdoob/three.js), MIT.

The code is under the [MIT License](LICENSE). The artwork, Skunky, the film, the score and the texts belong to the AATF, all rights reserved. Third-party material keeps its own terms, and the Trend logo and TrendAI’s marks belong to Trend Micro. [NOTICE.md](NOTICE.md) has the details.
