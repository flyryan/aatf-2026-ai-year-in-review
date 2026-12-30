# The windmill puzzle

This is AATF’s original game for the year in review. This prototype reuses March’s wooden harbor and red glass marble, plus January’s windmill and limewash texture. The new gears, tracks, bells and latches are drawn in code.

## Play

From the repository root, run `npm run dev` and open `/prototypes/windmill/` on that server. For a portable copy, run `node prototypes/windmill/preview.mjs` and open [Windmill.html](../../working/qa/windmill/Windmill.html). The preview includes the images, type and game in one local file.

Release the marble from the cup. Its weight engages the wheel underneath it. Tap the marble to turn its wheel clockwise. Each immediate neighbor turns a quarter turn in the opposite direction. Only the occupied wheel transmits the turn.

Tap a lit socket to roll across two rails that meet. A ring marks each available socket. The two blue wheels beside the bells each release half of the barrier. Ring both in either order, then line up the upper right wheel with the bridge and tap the mill. There is no time limit.

- **Keyboard** — Tab to the board, press Space or Enter to release or turn, and use the arrow keys to roll in the board’s directions. U undoes the last action.
- **Hint** — Ask for one move from your current position. The solver also works after a detour.
- **Reset** — Start again. Undo immediately afterward restores the previous run.
- **Watch solution** — The replay opens paused. Next shows where to tap, plays one move and stops. Previous returns to the preceding move. Use the menu to jump to a named stop, scrub in either direction, or play through. Back to game or Escape restores your own position.
- **Sound** — The speaker button mutes the game. Audio starts only on user action. Leaving the tab stops audio and pauses a running replay. The system’s reduced-motion preference turns movement into discrete changes.

## Why the route takes planning

The center wheel has three exits and four neighbors. One turn there can prepare a future connection and close the route behind the marble. On the first visit to the center, the upper track opens after one turn. Taking that opening immediately costs a detour. A second turn keeps that exit open while changing the orientation of the next wheel.

Every ordinary roll can be reversed, and three more turns undo one turn. Once a bell rings it stays lit, so reversing a route keeps its benefit. Any in-play position can return to the first wheel and complete the puzzle. The player can also undo a bell strike or the final crossing.

An independent breadth-first search of the rules finds **3,430,088 reachable positions** between release and arrival. The count distinguishes the marble’s wheel, all nine orientations and both bell latches. Exactly one shortest solution takes **24 actions**, including release and the final crossing. Either bell can come first. These are properties of AATF’s game. Human difficulty has yet to be measured.

## Reuse in the film

[replay.ts](../../src/windmill/replay.ts) constructs every step through the same legal moves as the player. [board.ts](../../src/windmill/board.ts) exports a silent canvas renderer. The standalone interface, solver and audio live in separate modules. The sampler has no dependency on session history, wall time or earlier draws.

```ts
const frame = segment(8, 11, elapsed / shotDuration, reducedMotion)
render(context, camera, {board, plaster}, frame)
```

The example plays from the upper track to the first bell. Each segment holds its first and last frames for one tenth of its duration. Sampling adjacent segments at their shared stop returns identical frames. For an exact still, use `replay(timeOf(1))`. Keep the camera fixed across a matched cut. The new tower position and scale are in [geometry.ts](../../src/windmill/geometry.ts).

For a handoff, `render(context, camera, art, frame, false, {surface, hideMill: true})` calls the supplied surface painter under the board transform and leaves the tower to the caller. `marbleLens(frame)` returns the visible glass center and radius in board coordinates. Each roll turns the inner strands through one full revolution.

| Action | Stop | Board state |
| ---: | --- | --- |
| 0 | Start | Marble in its cup |
| 1 | Launch | First wheel loaded, both bells dark |
| 5 | Junction | First visit to the center |
| 8 | Upper track | One wheel from the first bell |
| 11 | First bell | Upper left latch released |
| 14 | Return | Second visit to the center |
| 17 | Second bell | Both lights on, bridge open |
| 23 | Bridge | Third visit to the center complete, marble ready to cross |
| 24 | Windmill | Marble seated at the mill and sails turning |

The stops are editorial choices. No benchmark score determines an action count. Use the published evidence in the chapter captions. Preserve the frozen launch position in the handoff to April.

### Showing a tap

[guide.ts](../../src/windmill/guide.ts) adds a separate 39.35-second clock for Watch solution. The original 17.75-second clock in [replay.ts](../../src/windmill/replay.ts) still drives the unannotated motion. The guided version holds the board still and places March’s pointer on the marble for release and turns, or on the destination socket for a roll. The pause before a tap lasts 0.88 seconds, with 1.12 seconds for the launch and final crossing. The sound for each move starts after its cue.

To share the pointer with a film shot, render the board at the desired pre-action position, then call `tapHighlight(context, camera, sequence[moveNumber - 1], phase, reducedMotion)`. Use the same canvas transform as the call to `render`. The caller sets the duration. Phases 0 and 1 leave the board clear. The pointer touches down at 0.8. Reduced motion holds a stationary cue. `tapPoint(step)` returns the target in board coordinates.

[sound.ts](../../src/windmill/sound.ts) plays the same 24 contacts as the five film scenes in take C. [windmill_bank.py](../../tools/sound-options/windmill_bank.py) prints the selected recordings at game speed and verifies the sources, filters, gain and room against the five cues. Free play reuses the corresponding contact for a turn, roll or first visit to a bell. Each `sequence` entry has a start time, travel duration and settling time. Bell contact happens at `begin + duration`. The gear clicks follow the rotation curve. For a segment from stop A to stop B, an event at replay time t lands at `0.1 + 0.8 * (t - timeOf(A)) / (timeOf(B) - timeOf(A))` of the shot. The last D and the first movement of the sails follow the final crossing.

## Verification

Run from the repository root with project dependencies installed. The browser suite opens only the offline output. It disconnects Web Audio from the speakers before page code runs. Chrome is also muted. Set `PLAYWRIGHT_BROWSERS_PATH` to the existing browser cache for the WebKit run.

```sh
node_modules/.bin/tsc --noEmit --target es2022 --lib es2023,dom,dom.iterable --module esnext --moduleResolution Bundler --strict --allowImportingTsExtensions --skipLibCheck --types vite/client prototypes/windmill/*.ts
node --experimental-strip-types --test prototypes/windmill/puzzle.test.mjs
node prototypes/windmill/preview.mjs
node --experimental-strip-types prototypes/windmill/browser.mjs
PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" ENGINE=webkit node --experimental-strip-types prototypes/windmill/browser.mjs
```

The browser suite checks touch and keyboard solves, 12 viewport sizes, undo and reset, hints, individual steps and named stops, the visible tap before motion, frame equality after seeking, reduced motion, sound scheduling and cancellation. It also runs the project’s local axe audit in Chrome when available. The generated proof and browser captures stay under `working/qa/windmill/`.
