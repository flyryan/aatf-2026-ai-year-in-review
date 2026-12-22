# The whale’s voice

The whale’s three calls come from two hydrophones.

* [NOAA Pacific Marine Environmental Laboratory, Acoustics Program](https://www.pmel.noaa.gov/acoustics/multimedia.html) recorded humpbacks with snapping shrimp at the National Park of American Samoa. We used two phrases from the [noise reference station recording](https://www.pmel.noaa.gov/acoustics/multimedia/HB-ship-AMSNP.wav), near 0.2 and 6.2 seconds.
* [Glacier Bay National Park and Preserve, National Park Service](https://www.nps.gov/glba/learn/nature/soundclips.htm) recorded the [feeding call](https://www.nps.gov/media/video/view.htm?id=BE11D958-C96F-40FF-9C46-F01030748CA1) in Alaska in July 2000. We used an excerpt near 2.5 seconds.

The recordings are credited to the federal agencies, with no separate copyright notices. See [NOAA Library’s reuse guidance](https://library.noaa.gov/blogs/news-research-highlights/question-of-the-quarter-noaacopyright) and the usage information on the NPS audio page.

At the breach the first call plays an octave down, retaining its upward bend. The second sounds from further away. At 44.8 seconds the whale sings the melody back at half the speed of the five taps on the glass. The first three notes fit inside a single call. Two more calls carry it up to the octave. Varying the speed of the field recordings follows the played pitches without resetting the waveform between notes.

Run `uv run --python 3.10 tools/astra/voice.py` from the repo root. It verifies the original takes, caches them under `working/december/astra/samples` and writes a 48 kHz stereo stem to `working/december/astra/audio/Singer.wav`. Use `uv run --python 3.10 tools/astra/check_voice.py` to measure the pitches and check the cues.

The same script measures the singer’s loudness and spectral centroid 20 times per second and writes [two light cues](voice.json). The glow on the throat follows the measured level. A sound with more high frequencies shifts the reflected light from turquoise toward amber. Both envelopes fall to zero in the gap between the calls. The file also keeps this relationship intact on a silent seek.
