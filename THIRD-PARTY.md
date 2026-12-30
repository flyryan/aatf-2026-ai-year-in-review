# Third-party material

The code is under the [MIT License](LICENSE). The film, its artwork, Skunky, the score and the texts belong to the AATF, as [NOTICE.md](NOTICE.md) says. This file lists what came from others, with its source, its license and where it is used. The film names the same people in its credits and under **Sources**, from [src/ending/after/sources.ts](src/ending/after/sources.ts). Keep the two in step.

## Typefaces

| Typeface | Files | Notice | License |
| --- | --- | --- | --- |
| Gotham Black, Gotham Bold | Not in this repository. The film at 2026.aatf.ai is set in it. If you have a license, put your own `Gotham-Black.otf` and `Gotham-Bold.otf` in `public/fonts`. | Copyright © 2000, 2007 Hoefler & Frere-Jones. Gotham is a trademark of Hoefler & Frere-Jones. | Commercial. The [foundry’s terms](https://www.typography.com/) apply. Anyone who uses it elsewhere needs a license of their own. |
| Montserrat, narrowed | [tools/stand-in](tools/stand-in). It stands in for Gotham, also in `AATF-2026-Editorial-Outline.html` and `art/august/ink.json`. | Copyright 2024 The Montserrat.Git Project Authors (https://github.com/JulietaUla/Montserrat.git) | [SIL OFL 1.1](tools/stand-in/OFL.txt) |
| Work Sans | [work.woff2](public/fonts/work.woff2) | Copyright 2019 The Work Sans Project Authors (https://github.com/weiweihuanghuang/Work-Sans) | [SIL OFL 1.1](public/fonts/work.txt) |
| JetBrains Mono | [jetbrains.woff2](public/fonts/jetbrains.woff2) | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | [SIL OFL 1.1](public/fonts/jetbrains.txt) |
| Newsreader | [newsreader.woff2](public/fonts/newsreader.woff2) | Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader) | [SIL OFL 1.1](public/fonts/newsreader.txt) |
| Caveat | [caveat.woff2](public/fonts/caveat.woff2) | Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat) | [SIL OFL 1.1](public/fonts/caveat.txt) |
| Anton | [anton.woff2](public/fonts/anton.woff2) | Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git) | [SIL OFL 1.1](public/fonts/anton.txt) |
| Barlow Condensed | [title.woff2](public/fonts/title.woff2), and embedded in `2026-creative-directions.html` | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) | [SIL OFL 1.1](public/fonts/barlowcondensed.txt) |
| DM Sans | Embedded in `2026-creative-directions.html` | Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts) | [SIL OFL 1.1](docs/licenses/dm-sans.txt) |

The paper town of “Fourteen Lines” is written in 51 handwriting typefaces. The repository holds pictures of the writing, not the font files. [Their list](art/opus/writing-sources.txt) gives the copyright, license and source of each. 50 are under the SIL OFL 1.1 and Homemade Apple is under the Apache License 2.0. The same list names the authors, works and sources of the 152 quoted lines.

## Music, voices and instruments

| Source | Used for | License |
| --- | --- | --- |
| [Versilian Studios Chamber Orchestra 2, Community Edition](https://github.com/sgossner/VSCO-2-CE), commit `440300901dfe9275fd84e0b7763af1f8443ae62e` | The orchestra from June on, and the solo violin of the ending | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Karoryfer Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) | Drums | CC0 1.0 |
| [VocalSet: A Singing Voice Dataset](https://doi.org/10.5281/zenodo.1442513) by Julia Wilkins, Prem Seetharaman, Alison Wahl and Bryan Pardo (2018), via [Epic Choir](https://github.com/thepok/epic-choir) by thepok | The choir in November, “The City That Answered”, “Fourteen Lines” and the ending | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modified: retuned, layered, sequenced and mixed. |
| Humpback whales: [NOAA Pacific Marine Environmental Laboratory](https://www.pmel.noaa.gov/acoustics/multimedia.html), American Samoa, and the [National Park Service](https://www.nps.gov/glba/learn/nature/soundclips.htm), Glacier Bay | The whale in [“The City That Answered”](art/astra/voice.md) | Recordings by US federal agencies, published without a copyright notice. Retimed and layered. |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | The fox’s line in [October](art/october/foley/README.md). The model isn’t in the repository. | Apache License 2.0 |
| [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | The printer’s voice in [October](art/october/foley/README.md). The program isn’t in the repository. | GPL 3.0 or later |

## Interview and notification

| Source | Used for |
| --- | --- |
| [Numberphile’s interview with Terence Tao](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s), October 15, 2026, 17:25.68–17:34.64 | The nine seconds on the television in November. `public/riemann/numberphile.mp4`, `.avif` and `.webp`. The separate sound file isn’t in this repository. Copyright remains with its makers. |
| [Twitter Notifications](https://www.youtube.com/watch?v=b8HbliNN3Gw), uploaded by Sound Wala, 0.416–0.940 s | The chirp before the post in November. The separate sound file isn’t in this repository. Copyright remains with its makers. |

## Field recordings

86 recordings from [Freesound](https://freesound.org/) and [BigSoundBank](https://bigsoundbank.com/), all released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The linked notes say which seconds were used and how they were changed.

| Recording | By | Used in |
| --- | --- | --- |
| [putt](https://freesound.org/people/170129/sounds/408260/) | 170129 | [November](art/november/foley/README.md) |
| [Footsteps Dress Shoes Wood Floor](https://freesound.org/people/allrealsound/sounds/161756/) | allrealsound | [December](art/december/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [paper folding 01](https://freesound.org/people/Anthousai/sounds/398896/) | Anthousai | [December](art/december/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Antique Pocket Watch Ticking and Winding](https://freesound.org/people/apintofmild/sounds/847217/) | apintofmild | [November](art/november/foley/README.md) |
| [Steam Whistle](https://freesound.org/people/Bidone/sounds/71778/) | Bidone | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Water drop (splash)](https://freesound.org/people/bolkmar/sounds/451126/) | bolkmar | [The City That Answered](art/astra/foley.json) |
| [Steam train leaving the station](https://freesound.org/people/cauby43/sounds/473904/) | cauby43 | [June](art/june/music.md) |
| [Trash can lid, openclose](https://freesound.org/people/cfedorek16/sounds/660566/) | cfedorek16 | [Fourteen Lines](art/opus/credit.txt), [September](art/september/foley/README.md) |
| [Jet Plane 6](https://freesound.org/people/clif_creates/sounds/251962/) | clif_creates | [November](art/november/foley/README.md) |
| [Underwater](https://freesound.org/people/colorsCrimsonTears/sounds/547522/) | colorsCrimsonTears | [September](art/september/foley/README.md) |
| [G47-16-Steam Train In Stop](https://freesound.org/people/craigsmith/sounds/438765/) | Craig Smith | [June](art/june/music.md) |
| [Football Crowd, Reaction to Goal](https://freesound.org/people/D.jones/sounds/528799/) | D.jones | [July](art/july/foley/README.md) |
| [Coin in cup #1](https://bigsoundbank.com/coin-in-cup-1-s0339.html) | DavidGreck | [September](art/september/foley/README.md) |
| [Water_drop_5](https://freesound.org/people/deleted_user_2104797/sounds/166321/) | deleted_user_2104797 | [The City That Answered](art/astra/foley.json) |
| [Beach, Small Waves](https://bigsoundbank.com/beach-small-waves-s0265.html) | DenisChardonnet | [September](art/september/foley/README.md) |
| [whoosh_long_low](https://freesound.org/people/DJT4NN3R/sounds/449990/) | DJT4NN3R | [The City That Answered](art/astra/foley.json) |
| [Mechanical timetable flapping](https://freesound.org/people/dominik.sigrist/sounds/541396/) | dominik.sigrist | [July](art/july/foley/README.md) |
| [Vinyl Needle Drop](https://freesound.org/people/eclectic-kitty/sounds/757639/) | eclectic-kitty | [November](art/november/foley/README.md) |
| [Hard Glass Break 2](https://freesound.org/people/ElevatorFan2020/sounds/861043/) | ElevatorFan2020 | [July](art/july/foley/README.md) |
| [Water drop](https://freesound.org/people/Elfman-Rox/sounds/156907/) | Elfman-Rox | [The City That Answered](art/astra/foley.json) |
| [Clang rake single](https://freesound.org/people/Fionnsty/sounds/273968/) | Fionnsty | [September](art/september/foley/README.md) |
| [Key Steel Vault Lock Turn](https://freesound.org/people/fractionalist/sounds/643500/) | fractionalist | [July](art/july/foley/README.md) |
| [Steel Spring Bear Trap](https://freesound.org/people/fractionalist/sounds/644245/) | fractionalist | [September](art/september/foley/README.md) |
| [Plastic Ball Rolling on a Wooden Floor](https://freesound.org/people/Hashdemboii/sounds/493244/) | Hashdemboii | [July](art/july/foley/README.md) |
| [freight_on_bridge](https://freesound.org/people/Heigh-hoo/sounds/69005/) | Heigh-hoo | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Fabric Flapping](https://freesound.org/people/IENBA/sounds/701647/) | IENBA | [October](art/october/foley/README.md) |
| [golf_putting](https://freesound.org/people/inbeeld/sounds/21878/) | inbeeld | [November](art/november/foley/README.md) |
| [Signing_Pen](https://freesound.org/people/Jaime1989/sounds/439265/) | Jaime1989 | [July](art/july/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Ball Kicked](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Chimes “Dream” #1](https://bigsoundbank.com/chimes-dream-1-s2079.html) | Joseph Sardin | [September](art/september/foley/README.md) |
| [Electric Switch](https://bigsoundbank.com/electric-switch-s0026.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Fireworks #1](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin | [Ending](art/ending/foley/README.md) |
| [Glass Burst](https://bigsoundbank.com/glass-burst-s0148.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Large spring](https://bigsoundbank.com/large-spring-s0206.html) | Joseph Sardin | [September](art/september/foley/README.md) |
| [Lock and Big Key](https://bigsoundbank.com/lock-and-big-key-s0378.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Servomotor 1, 180° #2](https://bigsoundbank.com/servomotor-1-180-2-s2912.html) | Joseph Sardin | [September](art/september/foley/README.md) |
| [Servomotor 2, 90° #1](https://bigsoundbank.com/servomotor-2-90-1-s2919.html) | Joseph Sardin | [September](art/september/foley/README.md) |
| [Short Welds](https://bigsoundbank.com/short-welds-s0952.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Splash, Big #1](https://bigsoundbank.com/splash-big-1-s1519.html) | Joseph Sardin | [September](art/september/foley/README.md) |
| [Steam locomotive, stop](https://bigsoundbank.com/steam-locomotive-stop-s3015.html) | Joseph Sardin | [June](art/june/music.md) |
| [Whoosh #8](https://bigsoundbank.com/whoosh-8-s1801.html) | Joseph Sardin | [July](art/july/foley/README.md) |
| [Pencil #4](https://bigsoundbank.com/pencil-4-s3235.html) | Joseph Sardin and Axeline T. | [July](art/july/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Beads Falling Onto Wood](https://freesound.org/people/juliansmart/sounds/345511/) | juliansmart | [Fourteen Lines](art/opus/credit.txt), [September](art/september/foley/README.md) |
| [Thar'she blows](https://freesound.org/people/kaekhor/sounds/533985/) | kaekhor | [The City That Answered](art/astra/foley.json) |
| [Coffee Machine_Espresso](https://freesound.org/people/KaleidacousticsAudio/sounds/627650/) | KaleidacousticsAudio | [December](art/december/foley/README.md) |
| [Marbles Bouncing on Wooden Floor 2](https://freesound.org/people/KaleidacousticsAudio/sounds/628995/) | KaleidacousticsAudio | [July](art/july/foley/README.md) |
| [Church Bell](https://freesound.org/people/Kalomina/sounds/611469/) | Kalomina | [The City That Answered](art/astra/foley.json) |
| [steam-train-leaving-moor-st-station](https://freesound.org/people/keithpeter/sounds/125211/) | keithpeter | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [breeze](https://freesound.org/people/keweldog/sounds/181801/) | keweldog | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Pigeon, Flies Away, Flapping Wings](https://freesound.org/people/Kinoton/sounds/689998/) | Kinoton | [November, Riemann](art/riemann/foley/README.md) |
| [Water Through Rocks](https://freesound.org/people/Kinoton/sounds/635918/) | Kinoton | [The City That Answered](art/astra/foley.json) |
| [take book2](https://freesound.org/people/Kneeling/sounds/643867/) | Kneeling | [October](art/october/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Water Droplets](https://freesound.org/people/Legnalegna55/sounds/543649/) | Legnalegna55 | [November](art/november/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Pint Glass Hits 2](https://freesound.org/people/lolamadeus/sounds/179354/) | lolamadeus | [The City That Answered](art/astra/foley.json) |
| [Ticker Tape Machine FF651](https://freesound.org/people/martinimeniscus/sounds/199483/) | martinimeniscus | [November](art/november/foley/README.md) |
| [Mechanical keyboard typing](https://freesound.org/people/mccreery/sounds/509171/) | mccreery | [July](art/july/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [drops in a glass](https://freesound.org/people/Millavsb/sounds/197871/) | Millavsb | [The City That Answered](art/astra/foley.json) |
| [Paper Shuffle and Stack](https://freesound.org/people/moose13088/sounds/182889/) | moose13088 | [Fourteen Lines](art/opus/credit.txt), [September](art/september/foley/README.md) |
| [coming out of water- woosh](https://freesound.org/people/morganveilleux/sounds/389987/) | morganveilleux | [The City That Answered](art/astra/foley.json) |
| [Telephone Pick Up And Hang Up](https://freesound.org/people/Mr.Epic777/sounds/699159/) | Mr.Epic777 | [November](art/november/foley/README.md) |
| [Room Tone Office 13](https://freesound.org/people/mzui/sounds/203306/) | mzui | [November](art/november/foley/README.md) |
| [Split Flap Display](https://freesound.org/people/ngruber/sounds/261244/) | ngruber | [October](art/october/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Cluster Chimes #1](https://bigsoundbank.com/cluster-chimes-1-s2687.html) | Pierre Sibanarco | [July](art/july/foley/README.md) |
| [Bank Vault Combination Lock Sound V5](https://freesound.org/people/Pixeliota/sounds/678253/) | Pixeliota | [July](art/july/foley/README.md) |
| [FXSaSc Berlin Train Passing Close Bridge Rattle 1](https://freesound.org/people/Profispiesser/sounds/517390/) | Profispiesser | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Punching Dough](https://freesound.org/people/qubodup/sounds/172489/) | qubodup | [November](art/november/foley/README.md) |
| [Footsteps Running On Concrete Floor Fast Pace](https://freesound.org/people/ralph.whitehead/sounds/565708/) | ralph.whitehead | [August](art/august/music.md) |
| [Very Busy Bar](https://freesound.org/people/richwise/sounds/497421/) | richwise | [November, Riemann](art/riemann/foley/README.md) |
| [Large Splash](https://freesound.org/people/roboroo/sounds/436792/) | roboroo | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Pizzabox hit Multi-take Raw-MS](https://freesound.org/people/Sadiquecat/sounds/789631/) | Sadiquecat | [November](art/november/foley/README.md) |
| [Filing Cabinet Drawer Open/Close](https://freesound.org/people/SamsterBirdies/sounds/581404/) | SamsterBirdies | [Fourteen Lines](art/opus/credit.txt), [September](art/september/foley/README.md) |
| [Paper Pages Shuffling](https://freesound.org/people/SecureSubset/sounds/783784/) | SecureSubset | [July](art/july/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Electric Car approaches and moves past](https://freesound.org/people/Sheyvan/sounds/540241/) | Sheyvan | [December](art/december/foley/README.md) |
| [Ship Bell Single Ring](https://freesound.org/people/Sojan/sounds/353233/) | Sojan | [November](art/november/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Film Projector - Long Run with Finish](https://freesound.org/people/Stefan021/sounds/412145/) | Stefan021 | [The City That Answered](art/astra/foley.json) |
| [Page Turn, Big Book](https://freesound.org/people/supaluci/sounds/726518/) | supaluci | [Fourteen Lines](art/opus/credit.txt), [Opening](art/overture/foley/README.md) |
| [063015 Hydrophone water bubbles 5](https://freesound.org/people/thaighaudio/sounds/349884/) | thaighaudio | [The City That Answered](art/astra/foley.json) |
| [Hydrophone water bubbles 4](https://freesound.org/people/thaighaudio/sounds/349885/) | thaighaudio | [September](art/september/foley/README.md) |
| [Phone Hangup](https://freesound.org/people/ThunderQuads/sounds/467200/) | ThunderQuads | [November](art/november/foley/README.md) |
| [Tapping Pencil on Desk - Foley](https://freesound.org/people/tothrec2/sounds/596550/) | tothrec2 | [The City That Answered](art/astra/foley.json), [Fourteen Lines](art/opus/credit.txt) |
| [Pencil stroke slow soft](https://freesound.org/people/Trtle.T/sounds/809937/) | Trtle.T | [Fourteen Lines](art/opus/credit.txt), [Opening](art/overture/foley/README.md) |
| [Rolling Ball Wood Floor](https://freesound.org/people/twinpix/sounds/533476/) | twinpix | [July](art/july/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Book dropped on table](https://freesound.org/people/Valerie-Vivegnis/sounds/836521/) | Valerie-Vivegnis | [October](art/october/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Cloth - Ribbon rustle](https://freesound.org/people/Vrymaa/sounds/734619/) | Vrymaa | [October](art/october/foley/README.md), [Fourteen Lines](art/opus/credit.txt) |
| [Gentle Rain from Window](https://freesound.org/people/YostPeter/sounds/523405/) | YostPeter | [November](art/november/foley/README.md), [Fourteen Lines](art/opus/credit.txt), [November, Riemann](art/riemann/foley/README.md) |
| [WATRWave-EXT_WATER-Large Splash Into Concave Coral Reef With A Follow Up Of Water Splash Onto the Coral_YMLT_NONE_85888632](https://freesound.org/people/YouMightLikeThis/sounds/789889/) | YouMightLikeThis | [The City That Answered](art/astra/foley.json) |

## Pictures and data

| Source | Used for | License |
| --- | --- | --- |
| Charles Melville Scammon, [*The Marine Mammals of the North-western Coast of North America*, plate VII](https://commons.wikimedia.org/wiki/File%3AThe_marine_mammals_of_the_north-western_coast_of_North_America_%28Plate_VII%29_BHL16226136.jpg), 1874 | The whale plate in [“The City That Answered”](art/astra/film.md) | Public domain. Scan by the Biodiversity Heritage Library, via Wikimedia Commons. |
| [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) | June’s globe, [land.json](src/june/land.json) | Public domain |
| [Levent Alpöge’s remark on his proof](https://alpo.ge/remark.pdf) | The printed outlines of one quoted sentence in November, [remark.json](art/riemann/remark.json) | Quoted, with his name in the film |

The daily covers in `public/days` come from [AI News Daily](https://news.aatf.ai/), which is AATF’s own.

## Image and video models

| Model | Used for |
| --- | --- |
| Nano Banana 3 by Google | The paintings |
| GPT Image 2.5 by OpenAI | June’s railway yard, a worktop in October and December’s Waymo car |
| Seedance 2.5 and 2.6 by ByteDance | Motion studies for the animation |

The prompts are in [art/briefs](art/briefs), the receipts in the `usage.json` files beside the art.

## Code

| Package | Used for | Notice |
| --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) 0.182.0 | 3D drawing in the film | Copyright © 2010–2025 three.js authors. MIT License. |
| [fflate](https://github.com/101arrowz/fflate), as part of three.js | Unpacking one file in the ending | Copyright © Arjun Barrett. MIT License. |
| [jose](https://github.com/panva/jose) 6.3.1 | Checking the publisher’s identity in the [Worker](worker/publish.mjs) | Copyright © 2018 Filip Skokan. MIT License. |

The film is built and tested with Vite, TypeScript, Playwright, sharp and the Fontsource packages. [package-lock.json](package-lock.json) names their versions and licenses. None of their code is in the repository.

The MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Names and marks

The Trend logo and TrendAI’s marks (`public/brand/trendai.svg`, `public/ending/names/trendai.svg`) belong to Trend Micro. The AATF crest (`public/brand/aatf.webp`, `icon.png`, `favicon.png`) belongs to the AATF, and the name TrendAI in it to Trend Micro. The OpenAI and Anthropic wordmarks (`public/ending/names/openai.svg`, `anthropic.svg`) and the Claude logo (`src/march/claude-slate.json`, from [Anthropic’s press kit](https://www.anthropic.com/press-kit)) belong to their companies. They name the makers of the models. Other companies’ names and products appear in the film because the news is about them.
