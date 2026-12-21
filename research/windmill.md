# The windmill in ARC-AGI-3

March, April, July, August and September share one [board](../src/windmill/board.ts). The film and the playable puzzle follow the same [legal route](../src/windmill/replay.ts). [Cue times](../art/windmill/cues.json) set the pace of the film and the matching sound effects.

## What the viewer sees

The marble leaves its cup in March. Almost the entire route to the windmill lies ahead of it. Each time the box comes back, start on the exact frame where we left it. Give the viewer a moment to recognize the position. Then take the next steps. The first time the sails turn should feel like the end of a journey.

There are nine brass wheels. The marble’s weight engages one wheel at a time. Give that wheel a quarter turn clockwise and its immediate neighbors turn the other way. The marble can move along two rails that meet. The bells sit at opposite corners. Each keeps its light once struck. The second bell opens the bridge.

The shortest solution takes 24 actions. Both bells have to ring, but either can go first. The [sequence below](../src/windmill/replay.ts) is an AATF illustration. Keep the published results in the captions. A score of 38.3% measures performance across games, including how efficiently the agent played. A percentage of the route would convey a different claim. Never put a percentage scale beside the marble.

| Return | Leave the board here | What the caption measures |
| --- | --- | --- |
| [March 25](https://arcprize.org/blog/arc-agi-3-launch) | Start in the cup. Stop on the first wheel after move 1. Both bells stay dark. Hold the sails still. | Claude Opus 4.6 led at launch with 0.51%. Keep the launch score with its original rules. |
| April 7 | Open on move 1. Pan across the same tabletop to the key and butterfly. | No new score. |
| [July 29](https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores/) | Resume from move 1. Reach the center at 5, then the upper track at 8. Follow the passing train into the city. | GPT-5.6 Sol scored 13.3% and 38.3% on the same public set. Show the change in what the agent could remember. |
| [August 21](https://developer.nvidia.com/blog/nvidia-avo-reaches-100-on-arc-agi-3-demonstrating-a-frontier-level-general-purpose-architecture-for-long-horizon-autonomous-agents) | Keep the 25 boards and the 183-level count. Let one screen fill the frame. Resume at 8, ring the first bell at 11 and reveal the route back through the center. | NVIDIA AVO with Opus 5 cleared all 183 levels across 25 public games. The bell marks the end of that set. |
| [September](https://arcprize.org/blog/astra) | Start with one bell lit. Pass the center again at 14. Reach the second bell at 17. Open the bridge, then follow the last turns to its edge at 23. | Label the semi-private set first. Compare GPT-6 Astra at maximum reasoning in both runs, 62.7% and 98.6%. The test set changed after August. |
| [November 17](https://arcprize.org/results/openai-gpt-6-2-astra) | In [November’s proposed cut](checks/november-story-options.md), resume at 23 with both bells lit. On action 24 the marble crosses the open bridge. Give the sails their first full turn. | GPT-6.2 Astra scored 100% on ARC-AGI-3 with OpenAI’s provider adapter. Keep that condition in the caption. At the same xhigh effort, the standard setup scored 56.5%. |
| [December](https://arcprize.org/blog/arc-prize-2026-results-analysis) | If the interactive competition makes the cut, let the sails keep turning. Leave the marble at the finish. | Tufa Labs won the ARC-AGI-3 competition with 72.56% under different constraints. Give the contest its own caption and keep the ARC-AGI-2 winner on its own sheet. |

February’s static tile pattern belongs to ARC-AGI-2. The windmill photo, the music box, the weather edit and the working mills outside the train can still move independently.

## Sound and playback

- [September’s return](../src/september/bridge.ts) runs from 20 to 30 seconds on the chapter clock, with an extra second at each end for transitions. The 24 beats at 144 BPM carry moves 12–23. The second bell rings at 25 seconds. The striped gate swings clear by 25.61, before the next touch. The marble comes to rest at 29.583 seconds. November starts from that position and has one roll left.
- March gets one short roll and the wooden stop. Bring the other sounds in as the route develops. Give each bell its own note. Resolve the phrase as the sails turn.
- Use the legal moves and named stops in [the replay](../src/windmill/replay.ts). The first and last frames of a segment must agree with its neighbors when played forward, scrubbed or opened by chapter link.
- Keep the full visual state across cuts, including the three visits to the center, rail orientations, lights, gate and angle of the sails. Skip intermediate motion for readers who prefer reduced motion.
- Let readers play on their own time with hints and undo. Keep their position separate from the film. Leave the film’s route intact even if a reader solves the puzzle early.
- Check the final roll, musical cues, controls and transitions on phone, laptop and ultrawide screens.
