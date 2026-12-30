# August in AATF’s 2026 AI Year in Review

The chapter runs from 9:40 to 11:13. Its fourteen stories follow [the August outline](../../research/outline/08.json). The last two captions belong to the same report. The first describes what surgeons could see. The patient gets the last word.

## Picture

[The art log](usage.json) records 31 Nano Banana 3 images made through OpenRouter. [The packaging script](../../tools/august-art.mjs) records the source dimensions and verifies the model, background settings and original SHA-256 digests. Twelve compositions and a pose study stay here for review. The player loads the other 18 layers as needed.

- The moving train and both sets of sails share the coordinates of [the viaduct](../../src/august/causeway.ts). [Skunky’s gaze](../../src/august/traveller.ts) starts in the same pose as the end of July. The window disappears with the storm when the next scene opens.
- [The constellation](../../src/august/triangles.ts) illustrates the two-color case of [Erdős problem 183](https://mathweb.ucsd.edu/~erdosproblems/erdos/newproblems/MulticolorR3.html). The first five stars have a gold loop and a blue loop. No three stars form a triangle in one color. Add a sixth and at least two single-color triangles appear. [Astra’s result](https://openai.com/index/ten-advances-in-mathematics/) concerns the growth of the limit as the number of colors increases.
- [The calendar](../../src/august/almanac.ts) projects the outlines of the letters directly onto the moving page. Run `uv run tools/august-ink.py` after changing the printed words or the typefaces.
- [The camera](../../src/august/passage.ts) moves through the editor’s screen until the city fills the picture. At 30.88 seconds, the window and the screen show the same portion of the skyline. The spire keeps drifting as the camera pulls back. Leave the sky clear until the phone enters the frame. The Pixel headline waits until the signer’s face has passed.
- The last of the 183 public levels stays lit before the camera pushes through a tile and finds the marble at the top of the [windmill puzzle](../../research/windmill.md). Two turns and one roll ring the first bell. The bridge stays closed.
- [The view over the Thames](../../src/august/vision.ts) opens inside the surgeon’s monitor. The [foreground pose](../../src/august/lookout.ts) follows the paper plane with the eyes first and the head a fraction later.

## The greeting at 10:12

The signer says “Nice to meet you.” The movement follows [HandSpeak’s full demonstration](https://www.handspeak.com/translate/30/). ASL University shows the hand positions for [NICE](https://www.lifeprint.com/asl101/pages-signs/n/nice.htm) and [MEET](https://www.lifeprint.com/asl101/pages-signs/m/meet.htm).

The right palm brushes across the upturned left palm once. Both index fingers stand upright as the hands come together. The right index then points toward the viewer as the left hand drops. A short Seedance motion study through Higgsfield helped with the transitions. The study turned the lower hand over, so the animation keeps the palm orientation from the instructor. The performer and fingers are drawn in the browser. The reference videos stay out of the film.

[The hand poses](../../src/august/gesture.ts) drive a [shared depth buffer](../../src/august/hand-ink.ts) so the fingers pass in front of each other in the right order. [The timing cues](cues.json) set the animation to 2.5 times the speed of the first draft. The phone reveals “Nice”, “to meet” and “you.” in sequence. Each appears 420 ms after its gesture. That delay is a choice for the film, independent of device performance. Skunky looks down to read the last word, looks back up and waves.

| Event | Seconds into August |
| --- | ---: |
| Palm brushes | 33.216 |
| Hands meet | 33.620 |
| Right index points | 33.964 |
| Final word appears | 34.384 |
| Final word fully visible | 34.516 |
| Paw begins to rise | 34.749 |

[The tests](../../tests/august.mjs) check contact, orientation, finger lengths and the order of the response. The visual check used the published lesson. A fluent ASL signer has yet to review this animation.

## Local review

```sh
npm run check
npm test
npm run august:site
```

The last command builds `AATF-2026-August.html`, the self-contained version, and the staged site in `working/august/site`. Neither is kept in Git. The site uses the same scene code with streamed sound and artwork. Playback begins on a viewer action. In the player, the August link starts at 9:40. See [the score notes](music.md) for the audio build.
