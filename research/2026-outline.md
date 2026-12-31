# AATF’s 2026 AI Year in Review

Working outline · January 1 through December 29, 2026

Last December, AATF closed with four words. “2026 will be faster.” In September, a team of Claude agents took eleven days to write a computer-checkable proof of Fermat’s Last Theorem. In November, another team did it in thirty hours. [Sep 4 · Anthropic](https://www.anthropic.com/research/formalizing-fermats-last-theorem) · [Nov 9 · Anthropic](https://www.anthropic.com/claude-fable-and-mythos-5-2)

The film follows 181 stories across twelve months. The reading edition has 229 stories and 244 source-linked entries in the main text. Another 212 appear in the monthly reading lists. The file ends on December 29.

[Read the outline](https://flyryan.github.io/aatf-2026-ai-year-in-review/outline.html) · [Production plan](production-plan.md) · [Timed captions](2026-screen-script.md) · [Evidence and forecasts](2026-comparisons.md) · [Complete catalog](2026-catalog.csv)

## The year at a glance

| Month | Lead | What else happened |
| --- | --- | --- |
| [January](#january) | GPT-5.2 Pro and Aristotle solved an open Erdős problem about factorials | Kimi could put up to 100 agents on one task. Google let subscribers explore worlds generated from their own images. NASA revealed how Claude helped plan two Mars rover drives. |
| [February](#february) | Sixteen Claude agents wrote a C compiler that built the Linux 6.9 kernel | Stripe merged over 1,000 pull requests a week from coding agents. Google’s Lyria 3 turned a photo into music. Gemini’s score on a visual puzzle test rose from 31.1% to 77.1% in three months. |
| [March](#march) | Karpathy’s autoresearch could run about 100 training experiments overnight | Smart glasses could guide someone through making tea. Claude could operate a Mac from a request sent by phone. On a new test of unfamiliar games, the leading model scored 0.51%. |
| [April](#april) | Anthropic gave defenders early access to Claude Mythos Preview through Project Glasswing | Opus 4.6 succeeded twice in Anthropic’s Firefox test. Mythos succeeded 181 times. On April 21, Mozilla shipped fixes for 271 flaws it found while testing the model. |
| [May](#may) | An OpenAI model disproved Paul Erdős’s 80-year-old unit distance conjecture | An OpenAI model overturned an 80-year-old conjecture. Project Glasswing reported over 10,000 serious security flaws. Claude Code agents helped rewrite Bun in 11 days. |
| [June](#june) | Claude traced tens of thousands of failed training jobs to one debug flag | Anthropic suspended Fable 5 and Mythos 5 three days after launch. Eight robots learned together in less than half the time. Meta decoded typed sentences from brain activity. |
| [July](#july) | Levent Alpöge used Claude Fable to disprove the 87-year-old Jacobian conjecture in three dimensions | All 48 World Cup teams used AI to analyze play. During the final, Levent Alpöge and Claude Fable found a counterexample to a conjecture from 1939. Two days later, OpenAI detailed a breach at Hugging Face. |
| [August](#august) | Astra answered three questions Paul Erdős left open | With Codex, Asana rewrote the rest of its web app’s tests in two weeks. Its engineers had expected five more years. An autonomous robot cut over four minutes off the winning time in Beijing. In London, surgeons used AI to help protect a man’s sight. |
| [September](#september) | OpenAI’s agents solved the Navier–Stokes Millennium Prize Problem | OpenAI’s agents found a proof in about 88 hours. GPT-6 Astra took another 17 to write and check it in Lean. Anthropic estimated that Claude could lead a quarter of its AI research and development work under human supervision. |
| [October](#october) | OpenAI released 722 math papers by one AI model | OpenAI released 722 math papers by one model. Three took up problems a mathematician had spent years on. Later that month another result sent computer scientists back to hundreds of papers. A satellite launched on October 1 sent a haiku home on October 30. |
| [November](#november) | Levent Alpöge and Claude proved the Riemann hypothesis | At a pub on November 19, Jack Thorne guessed that a proof might take ten years. The announcement came the next day. Two groups certified the proof on November 21. |
| [December](#december) | GPT-6.3 Astra could follow picture and sound together | In a few days, an AI learned a microfilm scanner, a robot adjusted its espresso grinder and physicists used GPT-Ada to model an accelerating universe. Then Sam Altman said OpenAI had slowed down. |

---

## January

### GPT-5.2 Pro and Aristotle solved an open Erdős problem about factorials

On January 5, Kevin Barreto gave GPT-5.2 Pro a clarified version of Erdős problem 728, about when one product of factorials divides another. The model found an argument. On January 6, Harmonic’s Aristotle turned it into a proof in Lean, a language that lets a computer check every step. Boris Alexeev ran Aristotle again to simplify the proof. On January 12, Nat Sothanaphan published the shorter version in standard mathematical notation. [Jan 12 · arXiv](https://arxiv.org/abs/2601.07421)

### Claude Code’s creator ran 10 to 15 coding sessions at once

On January 2, Boris Cherny described his daily routine. Five numbered tabs in his terminal each ran a separate Claude Code session. He kept another five to ten going in a browser. Notifications told him which session needed a decision. [Jan 2 · Boris Cherny](https://x.com/bcherny/status/2007179833990885678)

### Anthropic gave Claude access to Mac folders through Cowork

Mac users could point Cowork at a folder of notes and ask for a draft. With Peter Steinberger’s OpenClaw, people could send jobs to their own computers from WhatsApp, Telegram or Slack. [Jan 12 · Anthropic](https://www.youtube.com/watch?v=UAmKyyZ-b9E) · [Jan 29 · OpenClaw](https://openclaw.ai/blog/introducing-openclaw)

### Kimi K2.5 could split one request among up to 100 agents

In the Agent Swarm beta, Moonshot’s model broke up the job, assigned the pieces to specialized agents and combined their results. A user who wanted to compare dozens of sources could delegate the whole search in one request. [Jan 27 · Moonshot AI](https://www.kimi.com/en/blog/kimi-k2-5)

### Epoch AI built a benchmark from 14 math problems nobody had solved

Professional mathematicians had already tried to solve every problem in the FrontierMath pilot. Epoch chose questions where a program could check a proposed solution even though the researchers had no solution of their own. [Jan 27 · Epoch AI](https://epoch.ai/latest/benchmarking-ai-on-unsolved-math-problems)

### AlphaGenome read a million DNA letters at a time to predict how mutations affect genes

A change far outside a gene can alter how active that gene is. In a Nature paper, Google DeepMind showed how AlphaGenome uses the surrounding DNA to predict the effect of a specific change. [Jan 28 · Nature](https://www.nature.com/articles/s41586-025-10014-0)

### In a Swedish trial, AI raised breast cancer detection from 73.8% to 80.5%

Researchers compared radiologists working with AI against the usual practice of having two readers examine each mammogram. Both approaches correctly cleared 98.5% of participants who had no cancer. [Jan 30 · PubMed](https://pubmed.ncbi.nlm.nih.gov/41620232/)

### Google’s Project Genie turned images into worlds you could explore for up to 60 seconds

Google AI Ultra subscribers in the US could upload a picture or describe a place in words. As they moved, Genie generated what lay beyond the edge of the original picture. The preview was open to adults and each session lasted up to a minute. [Jan 29 · Google](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/)

### NVIDIA designed six chips to run its Vera Rubin AI supercomputer

Rubin GPUs handle the AI calculations. Vera CPUs coordinate the work. Four more chips move data between processors and machines. NVIDIA introduced the platform in January, nine months before Oracle made it available in the cloud. [Jan 5 · NVIDIA](https://nvidianews.nvidia.com/news/rubin-platform-ai-supercomputer)

### NASA used Claude to plan 456 meters of driving on Mars

On January 30, NASA announced that Claude had helped plan two drives for Perseverance. Engineers used ground-level images to adjust Claude’s proposed waypoints through a narrow gap between sand ripples. They tested the route in simulation before sending it to Mars. The rover drove 210 meters on December 8, 2025, and 246 meters on December 10. [Jan 30 · NASA](https://www.nasa.gov/centers-and-facilities/jpl/nasas-perseverance-rover-completes-first-ai-planned-drive-on-mars/)

### More from January

- **Jan 5** · Boston Dynamics unveiled a factory version of Atlas. [Boston Dynamics](https://bostondynamics.com/blog/boston-dynamics-unveils-new-atlas-robot-to-revolutionize-industry/) · [AATF · Jan 8](https://news.aatf.ai/?date=2026-01-08&category=news#item-0c8a950d76b6)
- **Jan 7** · OpenAI launched ChatGPT Health for personal health questions. [OpenAI](https://openai.com/index/introducing-chatgpt-health/) · [AATF · Jan 10 news](https://news.aatf.ai/?date=2026-01-10&category=news#item-e6a20f8d16cc) · [AATF · Jan 8 social](https://news.aatf.ai/?date=2026-01-08&category=social#item-eaa3bcd52eeb)
- **Jan 9** · Meta signed agreements with three nuclear power companies. [Meta](https://about.fb.com/news/2026/01/meta-nuclear-energy-projects-power-american-ai-leadership/) · [AATF · Jan 10](https://news.aatf.ai/?date=2026-01-10&category=news#item-ebfe356c2dc8)
- **Jan 12** · Apple chose Gemini for the next generation of Siri. [Google](https://blog.google/company-news/inside-google/company-announcements/joint-statement-google-apple/) · [AATF · Jan 13 news](https://news.aatf.ai/?date=2026-01-13&category=news#item-b67bbafdba2b) · [AATF · Jan 13 news](https://news.aatf.ai/?date=2026-01-13&category=news#item-3b2095ad75fd)
- **Jan 14** · OpenAI agreed to add 750 megawatts of computing capacity from Cerebras. [OpenAI](https://openai.com/index/cerebras-partnership/) · [AATF · Jan 16](https://news.aatf.ai/?date=2026-01-16&category=news#item-9b0a1dab20aa)
- **Jan 15** · Wikipedia named new AI partners on its 25th birthday. [wikimediafoundation.org](https://wikimediafoundation.org/news/2026/01/15/wikipedia-celebrates-25years/) · [AATF · Jan 21](https://news.aatf.ai/?date=2026-01-21&category=news#item-6924badf023f)
- **Jan 22** · South Korea’s AI Basic Act took effect. [Government of Korea](https://www.korea.kr/news/policyNewsView.do?newsId=148958380) · [AATF · Jan 30](https://news.aatf.ai/?date=2026-01-30&category=news#item-fb4603ee89c2)
- **Jan 26** · NVIDIA released an Earth-2 model for local storm forecasts up to six hours ahead. [NVIDIA](https://blogs.nvidia.com/blog/nvidia-earth-2-open-models/) · [AATF · Jan 27](https://news.aatf.ai/?date=2026-01-27&category=news#item-ed31d1a4a250)
- **Jan 29** · Engineers with AI help scored 50% on a Python quiz, versus 67% without it. [Anthropic](https://www.anthropic.com/research/AI-assistance-coding-skills) · [AATF · Jan 29](https://news.aatf.ai/?date=2026-01-29&category=research#item-acf17d7624d5)
- **Jan 30** · Moltbook let AI agents post and comment while humans watched. [Ars Technica](https://arstechnica.com/information-technology/2026/01/ai-agents-now-have-their-own-reddit-style-social-network-and-its-getting-weird-fast/) · [AATF · Feb 1](https://news.aatf.ai/?date=2026-02-01&category=news#item-a5a8e2508891)

---

## February

### Sixteen Claude agents wrote a C compiler that built the Linux 6.9 kernel

When 16 Claude Opus 4.6 agents first tried to compile Linux, they all hit the same bug and kept overwriting one another’s fixes. Anthropic’s Nicholas Carlini changed the tests. He used GCC to compile most of the kernel and assigned different groups of files to the new compiler. That let the agents track down separate bugs in parallel. Over two weeks and nearly 2,000 Claude Code sessions, the agents wrote a C compiler in Rust that built Linux for x86, ARM and RISC-V. API calls cost just under $20,000. The build still used GCC for the 16-bit x86 startup code, along with an existing assembler and linker. [Feb 5 · Anthropic](https://www.anthropic.com/research/building-c-compiler)

### OpenAI used early versions of GPT-5.3-Codex to debug its own training runs

During development, OpenAI engineers used the model to manage deployment and interpret test results. On February 5, the day GPT-5.3-Codex launched, Anthropic opened a million-token context window in beta for Claude Opus 4.6. [Feb 5 · Anthropic](https://www.anthropic.com/news/claude-opus-4-6) · [Feb 5 · OpenAI](https://openai.com/index/introducing-gpt-5-3-codex/)

### Waymo used Genie 3 to simulate how a recorded drive could have gone differently

Waymo’s simulator could follow a real drive up to a chosen moment, then generate what the cameras and lidar would have recorded under different conditions. Engineers could test situations the fleet rarely encountered. [Feb 6 · Waymo](https://waymo.com/blog/2026/02/the-waymo-world-model-a-new-frontier-for-autonomous-driving-simulation/)

### Stripe’s coding agents wrote every line in over 1,000 merged pull requests a week

At Stripe, an engineer could tag the Minions app in a Slack thread. A coding agent read the conversation, edited the code and ran tests, then opened a pull request for an engineer to review. By February 19, Stripe reported more than 1,300 such merges a week. [Feb 9 · Stripe](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents)

### Seedance 2.0 could take camera movement from one clip and sound from another

Filmmakers could give ByteDance’s model written directions along with up to nine images, three video clips and three audio clips for a single shot. [Feb 12 · ByteDance](https://seed.bytedance.com/en/blog/official-launch-of-seedance-2-0)

### GPT-5.2 Pro helped physicists derive a formula for gluon scattering

Gluons carry the strong force. Physicists expected the scattering amplitude for a particular arrangement of gluons to be zero. Hand calculations for up to six gluons showed otherwise. GPT-5.2 Pro proposed a general formula. An internal model proved it, and the authors checked the result by hand. [Feb 13 · OpenAI](https://openai.com/index/new-result-theoretical-physics/)

### Google’s Lyria 3 turned a photo into 30 seconds of music

Google released Lyria 3 in beta in the Gemini app. A photo or a few words could set the mood and subject of a track. Gemini also generated cover art. [Feb 18 · Google](https://blog.google/innovation-and-ai/products/gemini-app/lyria-3/)

### Gemini’s score on ARC-AGI-2 more than doubled in three months

Each ARC-AGI-2 puzzle shows how a rule changes several grids of colored squares. The model has to infer the rule and apply it to a new grid. Every square has to match. Gemini 3 Pro scored 31.1% and Gemini 3.1 Pro scored 77.1%. Google released the models three months apart, in November 2025 and February 2026. ARC Prize verified both scores with reasoning set to High. [Feb 19 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-1-pro/)

### OpenAI dropped SWE-bench Verified after finding tests that rejected valid code

OpenAI audited 138 tasks that its o3 model often missed. At least 59.4% of those tasks had flaws in the description or tests. The team also found evidence that models had seen some solutions during training. [Feb 23 · OpenAI](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

### ChatGPT Health missed the need for emergency care in 33 of 64 tests

Mount Sinai doctors classified four of 60 simulated cases as emergencies. Researchers tested 16 versions of each case. All 64 emergency scenarios called for immediate care. ChatGPT Health got the urgency right in 31 replies. In the other 33, it incorrectly recommended care in 24–48 hours. Two asthma cases accounted for 28 of those errors. [Feb 23 · Nature](https://www.nature.com/articles/s41591-026-04297-7)

### DeepMind’s Aletheia solved six of ten FirstProof problems, according to expert reviewers

Aletheia used Gemini 3 Deep Think to tackle the research problems before the challenge deadline. Experts split on problem 8. A majority accepted the proof, so DeepMind included it in the six. [Feb 24 · arXiv](https://arxiv.org/abs/2602.21201)

### Anthropic kept its restrictions on Claude as OpenAI reached a deal with the Pentagon

On February 26, Anthropic said it would keep its ban on using Claude for mass surveillance inside the US and for fully autonomous weapons. On February 28, OpenAI published the terms of its agreement to run models on classified networks. [Feb 26 · Anthropic](https://www.anthropic.com/news/statement-department-of-war) · [Feb 28 · OpenAI](https://openai.com/index/our-agreement-with-the-department-of-war/)

### More from February

- **Feb 2** · The Codex app let Mac users run several coding agents on the same project. [OpenAI](https://openai.com/index/introducing-the-codex-app/) · [AATF · Feb 4](https://news.aatf.ai/?date=2026-02-04&category=news#item-63296d69900c)
- **Feb 2** · SpaceX acquired xAI. [SEC filing](https://www.sec.gov/Archives/edgar/data/1181412/000162828026052535/spcx-20260630.htm) · [AATF · Feb 3](https://news.aatf.ai/?date=2026-02-03&category=news#item-e6c6a4c60f2a)
- **Feb 10** · More than 60 institutions in 15 countries helped build Latam-GPT. [cenia.cl](https://cenia.cl/2026/02/10/latam-gpt-la-primera-ia-regional-abierta-creada-con-datos-latinoamericanos/) · [AATF · Feb 13](https://news.aatf.ai/?date=2026-02-13&category=news#item-61a9b4ced24e)
- **Feb 12** · Z.ai released GLM-5’s model weights under the MIT license. [z.ai](https://z.ai/blog/glm-5) · [AATF · Feb 13](https://news.aatf.ai/?date=2026-02-13&category=news#item-4a92f3e0dd2f)
- **Feb 14** · OpenClaw’s creator announced a move to OpenAI. [Peter Steinberger](https://steipete.me/posts/2026/openclaw) · [AATF · Feb 16](https://news.aatf.ai/?date=2026-02-16&category=social#item-732f087b4ae5)
- **Feb 16** · Unitree’s robots ran up a wall and flipped backward on live television. [news.cn](https://english.news.cn/20260217/af76dbe658f44343bbe7ac67b875dfda/c.html) · [AATF · Feb 17](https://news.aatf.ai/?date=2026-02-17&category=reddit#item-ee824b6965a2)
- **Feb 16** · Alibaba released the weights for Qwen3.5, a model that reads text and images. [Hugging Face](https://huggingface.co/Qwen/Qwen3.5-397B-A17B) · [AATF · Feb 17](https://news.aatf.ai/?date=2026-02-17&category=news#item-db3727f158a5)
- **Feb 19** · The New Delhi declaration on access to AI drew 92 endorsements. [Government of India](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2231208&lang=2&reg=3) · [AATF · Feb 21](https://news.aatf.ai/?date=2026-02-21&category=news#item-0263bbb7f8a0)
- **Feb 26** · Block announced plans to cut more than 4,000 jobs. [SEC filing](https://www.sec.gov/Archives/edgar/data/1512673/000119312526076557/d108590dex991.htm) · [AATF · Feb 28](https://news.aatf.ai/?date=2026-02-28&category=news#item-9ca348dfee92)
- **Feb 27** · Amazon, NVIDIA and SoftBank committed $110 billion to OpenAI. [OpenAI](https://openai.com/index/scaling-ai-for-everyone/) · [AATF · Mar 1](https://news.aatf.ai/?date=2026-03-01&category=social#item-0640c6206e33)

---

## March

### Karpathy’s autoresearch could run about 100 training experiments overnight

In autoresearch, a coding agent changed one training program, trained a language model for five minutes on a single GPU and checked the result. It kept promising edits, rolled back the others and chose what to try next. Karpathy estimated that the agent could fit about 100 experiments into a night. [Mar 7 · GitHub](https://github.com/karpathy/autoresearch)

### GPT-5.4 raised OpenAI’s desktop task score from 47.3% to 75%

OSWorld-Verified tests whether a model can complete specific requests on a computer. OpenAI compared GPT-5.4, which added native computer control, with GPT-5.2 on the same benchmark. [Mar 5 · OpenAI](https://openai.com/index/introducing-gpt-5-4/)

### African researchers helped build a speech collection in 27 languages

On March 6, Google Research described how teams including Makerere University in Uganda and the University of Ghana built WAXAL. People described pictures in their own languages. The teams transcribed about 1,846 hours of speech for the collection, which Google introduced in February. [Mar 6 · Google Research](https://research.google/blog/waxal-a-large-scale-open-resource-for-african-language-speech-technology/)

### CrossSense won the £1 million Longitude Prize on Dementia for an AI assistant built for smart glasses

Wispy, an AI assistant for smart glasses, uses the camera to recognize objects. If a person with early-stage dementia loses their place in a familiar routine, Wispy can ask a question about the next step. The UK’s Longitude Prize on Dementia went to the prototype on March 18. [Mar 18 · crosssense.com](https://www.crosssense.com/blog/crosssense-wins-the-longitude-prize-on-dementia/)

### Cursor built its Composer 2 coding model on Moonshot’s Kimi K2.5

Moonshot made the weights available in January. Cursor used them as the starting point for further training, then released Composer 2 in March. [Mar 19 · Cursor](https://cursor.com/blog/composer-2)

### English Wikipedia restricted AI-generated articles but allowed limited proofreading

Editors drew a line between using a model to check a contributor’s prose and asking it to write or rewrite the article. [Mar 20 · English Wikipedia](https://en.wikipedia.org/wiki/Wikipedia:Writing_articles_with_large_language_models)

### Claude Dispatch let you assign Mac tasks from your phone

Anthropic had released Dispatch the week before. The March 23 preview let Claude use the mouse and keyboard on a Mac. A developer away from their desk could ask Claude to edit code, run tests and open a pull request. Users chose which apps Claude could access. [Mar 23 · Anthropic](https://claude.com/resources/articles/dispatch-and-computer-use)

### GPT-5.4 Pro solved a problem about hypergraphs in Epoch’s FrontierMath pilot

Kevin Barreto and Liam Price used GPT-5.4 Pro to improve a lower bound for hypergraphs, networks in which a single link can join several points. Will Brian, who posed the problem, confirmed the proof. On July 31, Epoch removed the problem because it fell short of the benchmark’s significance standard. [Mar 23 · Epoch AI](https://epoch.ai/frontiermath/open-problems/ramsey-hypergraphs)

### TrendAI and NVIDIA introduced controls for what AI agents could access

On March 16, NVIDIA announced NemoClaw. Its OpenShell software let operators set permissions for OpenClaw. On March 24, TrendAI introduced the Agentic Governance Gateway so administrators could review which tools and services an agent could use. [Mar 24 · TrendAI](https://newsroom.trendmicro.com/2026-03-24-TrendAI-TM-Secures-the-OpenClaw-Driven-AI-Era) · [Mar 16 · NVIDIA](https://nvidianews.nvidia.com/news/nvidia-announces-nemoclaw)

### OpenAI announced the shutdown of its Sora video app

OpenAI announced the closure on March 24. Web and mobile access ended on April 26, followed by the API on September 24. [Mar 24 · OpenAI](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation)

### Claude Opus 4.6 led the first ARC-AGI-3 results with a score of 0.51%

February’s ARC-AGI-2 asked models to infer a pattern from examples. In March, ARC Prize gave agents games with no instructions or stated goals. They had to discover the controls and work out how to win. The score combined levels cleared and moves used. At launch, full credit for a level meant matching or beating the second-best human player’s move count. [Mar 25 · ARC Prize](https://arcprize.org/blog/arc-agi-3-launch)

### Stanford found that chatbots took the user’s side 49% more often than people did

Researchers compared eleven AI models with human responses to two sets of advice questions. Participants trusted the more agreeable assistants and reported less willingness to apologize after a disagreement. [Mar 26 · Stanford](https://news.stanford.edu/stories/2026/03/ai-advice-sycophantic-models-research)

### More from March

- **Mar 2** · Gauss took five days to finish a sphere packing check expected to take six months. [Math, Inc.](https://www.math.inc/sphere-packing) · [March 2 announcement](https://x.com/mathematics_inc/status/2028542388717986135) · [AATF · Mar 4](https://news.aatf.ai/?date=2026-03-04&category=reddit#item-292e74c9dc12)
- **Mar 5** · Anthropic found no broad rise in unemployment in jobs most exposed to AI. [Anthropic](https://www.anthropic.com/research/labor-market-impacts) · [AATF · Mar 7](https://news.aatf.ai/?date=2026-03-07&category=news#item-501521a6480c)
- **Mar 9** · Anthropic challenged its designation as a supply-chain risk. [Court docket](https://dockets.justia.com/docket/circuit-courts/cadc/26-1049) · [Anthropic’s statement](https://www.anthropic.com/news/where-stand-department-war) · [AATF · Mar 10](https://news.aatf.ai/?date=2026-03-10&category=news#item-118cbf7e5307)
- **Mar 10** · AlphaEvolve improved lower bounds for five Ramsey numbers. [arXiv](https://arxiv.org/abs/2603.09172) · [AATF · Mar 14](https://news.aatf.ai/?date=2026-03-14&category=social#item-615602beecb0)
- **Mar 11** · Ai2 trained MolmoBot to handle objects using simulated robots. [allenai.org](https://allenai.org/blog/molmobot-robot-manipulation) · [AATF · Mar 12](https://news.aatf.ai/?date=2026-03-12&category=social#item-add368947802)
- **Mar 11** · Atlassian announced plans to cut about 1,600 jobs. [atlassian.com](https://www.atlassian.com/blog/announcements/atlassian-team-update-march-2026) · [AATF · Mar 13](https://news.aatf.ai/?date=2026-03-13&category=news#item-297fc934eb36)
- **Mar 23** · Trend Micro named its enterprise security business TrendAI. [TrendAI](https://newsroom.trendmicro.com/2026-03-23-Trend-Micros-Enterprise-Business-is-now-TrendAI-TM)
- **Mar 24** · Arm unveiled its own data center processor with Meta as co-developer. [arm.com](https://newsroom.arm.com/news/arm-agi-cpu-launch) · [AATF · Mar 25](https://news.aatf.ai/?date=2026-03-25&category=news#item-a08d4d3494a7)
- **Mar 24** · Google’s TurboQuant cut memory use for the key-value cache by at least sixfold. [Google Research](https://research.google/blog/turboquant-redefining-ai-efficiency-with-extreme-compression/) · [AATF · Mar 26](https://news.aatf.ai/?date=2026-03-26&category=news#item-b738db472e1a)
- **Mar 26** · Google Translate brought live translation in over 70 languages to iPhone users. [Google](https://blog.google/products-and-platforms/products/translate/live-translate-with-headphones/)
- **Mar 31** · OpenAI raised $122 billion at an $852 billion valuation. [OpenAI](https://openai.com/index/accelerating-the-next-phase-ai/) · [AATF · Apr 1](https://news.aatf.ai/?date=2026-04-01&category=news#item-e2f18a4e336e)

---

## April

### Anthropic gave defenders early access to Claude Mythos Preview through Project Glasswing

Anthropic unveiled Claude Mythos Preview on April 7 and held back a public release. The model had found a security flaw in OpenBSD that went unnoticed for 27 years. In a lab test using Firefox 147’s JavaScript engine, Opus 4.6 produced a working exploit twice in several hundred attempts. Mythos succeeded 181 times when Anthropic repeated the test. Project Glasswing gave Apple, Microsoft and other partners early access to find and fix flaws in widely used software. [Apr 7 · Anthropic](https://www.anthropic.com/glasswing)

### Mozilla fixed 271 security flaws in Firefox after testing Claude Mythos Preview

On April 21, Mozilla shipped Firefox 150 with fixes for 271 security flaws its engineers had found while testing an early version of Mythos Preview. Mozilla’s engineers said they had yet to find a class of bug that a skilled researcher could spot and the model could not. [Apr 21 · firefox.com](https://www.firefox.com/en-US/blog/ai-security-zero-day-vulnerabilities/)

### Google released four Gemma 4 models under the Apache 2.0 license

The smallest versions were designed to run on mobile devices. The largest had 31 billion parameters. Developers could download the weights and adapt the models themselves. [Apr 2 · Google](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/)

### GPT-5.4 Pro proved a 1966 conjecture about sets of integers

Liam Price asked GPT-5.4 Pro about a problem Paul Erdős, András Sárközy and Endre Szemerédi posed in 1966. Take a set of positive integers in which no member divides another. Give each number n a weight of 1/(n log n), using the natural logarithm. The conjecture puts an upper bound on the total weight. As the smallest allowed number grows, that bound approaches 1. Price posted the model’s argument on April 13. [Apr 13 · Erdős Problems](https://www.erdosproblems.com/forum/thread/1196?order=oldest)

### A robot learned to fold laundry from demonstrations on different hardware

Physical Intelligence trained its π0.7 model on data from multiple robots. A machine that had never practiced folding laundry during training could use the skill learned on different hardware. [Apr 16 · arXiv](https://arxiv.org/abs/2604.15483)

### Figure cut its demonstrated factory cycle from one humanoid a day to one an hour

Figure said its BotQ plant went from a robot a day to a demonstrated rate of one an hour in under 120 days. It had shipped over 350 Figure 03 robots by late April. That count included machines sent to Figure’s own research teams. [Apr 29 · Figure](https://www.figure.ai/news/ramping-figure-03-production)

### Sony’s table tennis robot beat four pros while its first results awaited publication

In April 2025, Sony’s table tennis robot Ace won three of five matches against players the researchers classified as elite. It lost both matches against professionals. After the team submitted the paper, Ace beat one pro in December and three more in March. Nature published the original results online on April 22, 2026. [Apr 22 · Sony AI](https://ai.sony/archive/sony-ai-announces-breakthrough-research-in-real-world-artificial-intelligence-and-robotics)

### AI-generated music accounted for 44% of Deezer uploads and just 1% to 3% of streams

Deezer said it received almost 75,000 fully AI-generated tracks a day. They made up 44% of new uploads but only 1% to 3% of streams. Deezer flagged most of those streams as fraudulent. [Apr 20 · Deezer](https://newsroom-deezer.com/2026/04/ai-generated-tracks-represent-44-of-new-uploaded-music/)

### Moonshot tripled Kimi’s limit to 300 simultaneous agents

Moonshot AI released Kimi K2.6 on April 20. A single request could now put up to 300 AI agents to work in parallel. Kimi K2.5 had allowed up to 100 in January. [Apr 20 · Moonshot AI](https://www.kimi.com/en/blog/kimi-k2-6)

### GPT-5.5 raised OpenAI’s Terminal-Bench 2.0 score to 82.7%

The benchmark tests whether agents can carry out tasks in a command-line environment. GPT-5.4 had scored 75.1% on the same benchmark. [Apr 23 · OpenAI](https://openai.com/index/introducing-gpt-5-5/)

### Anthropic restored Claude Code’s higher reasoning setting after quality complaints

In March, Anthropic had lowered the setting from high to medium to shorten waits. Engineers restored the higher setting on April 7. The company linked the complaints to three changes in all and reported fixes for all three by April 20. [Apr 23 · Anthropic](https://www.anthropic.com/research/april-23-postmortem)

### More from April

- **Apr 2** · Generalist reported 99% success for GEN-1 on selected robot tasks, up from 64%. [generalistai.com](https://generalistai.com/blog/gen-1) · [AATF · Apr 7](https://news.aatf.ai/?date=2026-04-07&category=news#item-89b261c64ae6)
- **Apr 3** · Microsoft pledged $10 billion for AI and cybersecurity in Japan. [Microsoft](https://news.microsoft.com/source/asia/2026/04/03/microsoft-deepens-its-commitment-to-japan-with-10-billion-investment-in-ai-infrastructure-cybersecurity-workforce/) · [AATF · Apr 4](https://news.aatf.ai/?date=2026-04-04&category=news#item-071bbb132d4b)
- **Apr 8** · Oxford researchers used fat around the heart in CT scans to estimate heart failure risk. [PubMed](https://pubmed.ncbi.nlm.nih.gov/41949519/) · [AATF · Apr 9](https://news.aatf.ai/?date=2026-04-09&category=news#item-10cf02261c72)
- **Apr 8** · Meta released Muse Spark in the Meta AI app and on the web. [Meta](https://ai.meta.com/blog/introducing-model-meta-superintelligence-labs/) · [AATF · Apr 9](https://news.aatf.ai/?date=2026-04-09&category=news#item-e5736f1667eb)
- **Apr 13** · Stanford put AI use at 88% of surveyed organizations. [Stanford HAI](https://hai.stanford.edu/ai-index/2026-ai-index-report/economy) · [AATF · Apr 14](https://news.aatf.ai/?date=2026-04-14&category=social#item-6bbe122b176a)
- **Apr 14** · NVIDIA released AI tools to calibrate quantum processors and decode errors. [NVIDIA](https://nvidianews.nvidia.com/news/nvidia-launches-ising-the-worlds-first-open-ai-models-to-accelerate-the-path-to-useful-quantum-computers) · [AATF · Apr 15](https://news.aatf.ai/?date=2026-04-15&category=reddit#item-0dfad4551cbb)
- **Apr 14** · Robots loaded tablets into test fixtures on a production line. [AGIBOT](https://www.agibot.com/news/newsroom/agibot-and-longcheer-technology-achieve-60) · [AATF · Apr 21](https://news.aatf.ai/?date=2026-04-21&category=news#item-9369cf1aa2e7)
- **Apr 15** · TrendAI chose Claude for security research and operations. [TrendAI](https://newsroom.trendmicro.com/2026-04-15-TrendAI-TM-Partners-with-Anthropic-to-Extend-Leadership-in-AI-Security)
- **Apr 17** · Anthropic previewed Claude Design a day after Opus 4.7. [Anthropic](https://www.anthropic.com/news/claude-design-anthropic-labs) · [AATF · Apr 18](https://news.aatf.ai/?date=2026-04-18&category=reddit#item-c049821e8686)
- **Apr 19** · Shandian won Beijing’s humanoid half-marathon in 50 minutes and 26 seconds. [gov.cn](https://english.beijing.gov.cn/latest/news/202604/t20260419_4593508.html) · [AATF · Apr 21](https://news.aatf.ai/?date=2026-04-21&category=news#item-2bd2c213c850)
- **Apr 20** · Anthropic agreed to spend over $100 billion on AWS in ten years. [Anthropic](https://www.anthropic.com/news/anthropic-amazon-compute) · [AATF · Apr 22](https://news.aatf.ai/?date=2026-04-22&category=news#item-1a000bb93dff)
- **Apr 21** · ChatGPT Images 2.0 could research an image before drawing it. [OpenAI](https://openai.com/index/introducing-chatgpt-images-2-0/) · [AATF · Apr 22](https://news.aatf.ai/?date=2026-04-22&category=news#item-802289bc05b8)
- **Apr 22** · Google expanded Vertex AI into an agent platform. [Google](https://cloud.google.com/blog/products/ai-machine-learning/introducing-gemini-enterprise-agent-platform) · [AATF · Apr 23](https://news.aatf.ai/?date=2026-04-23&category=social#item-6b6727aa95b8)
- **Apr 24** · DeepSeek gave both V4 models a million-token window. [DeepSeek](https://api-docs.deepseek.com/news/news260424/) · [AATF · Apr 26](https://news.aatf.ai/?date=2026-04-26&category=news#item-c4f92ddc9727)

---

## May

### An OpenAI model disproved Paul Erdős’s 80-year-old unit distance conjecture

In 1946, Paul Erdős asked how many pairs of points on a plane could sit exactly one unit apart. He expected a square grid to come close to the best possible answer. An OpenAI model found arrangements that beat the grid by a factor that grows with the number of points. Nine mathematicians checked the proof. The exact maximum remains open. [May 20 · OpenAI](https://openai.com/index/model-disproves-discrete-geometry-conjecture/) · [May 20 · arXiv](https://arxiv.org/abs/2605.20579)

### Eight mathematicians extended GPT-5.4 Pro’s proof to two more conjectures

In April, Liam Price posted a proof that GPT-5.4 Pro had found for a problem about divisibility. In May, Price, Terence Tao and six colleagues used the same idea to prove a second conjecture from 1966 and a revised version of the Banks–Martin conjecture. [May 1 · arXiv](https://arxiv.org/abs/2605.00301)

### Ai2’s robot learned to fold a towel with both arms

Ai2 taught MolmoAct 2 to control two robot arms together. After extra training on specific tasks, the robot could fold a towel or lift a tray. Ai2 released the model, its code and 700 hours of demonstrations covering tasks from folding laundry to scanning groceries. [May 5 · allenai.org](https://allenai.org/blog/molmoact2)

### Anthropic booked all the computing power at SpaceX’s Colossus 1

The agreement gave Anthropic access to more than 220,000 NVIDIA GPUs at a single data center. The company said it expected the extra capacity within a month and planned to use it to serve Claude subscribers. [May 6 · Anthropic](https://www.anthropic.com/news/higher-limits-spacex)

### Google suspected AI helped criminals develop a zero-day exploit

Google’s Threat Intelligence Group said this was the first such case its investigators had seen. The criminals planned to attack many targets through a software flaw that had no patch. Google said its discovery may have prevented the attack. In a separate announcement that day, OpenAI introduced Daybreak to help security teams find and fix software flaws. [May 11 · Google](https://cloud.google.com/blog/topics/threat-intelligence/ai-vulnerability-exploitation-initial-access) · [May 11 · X](https://x.com/OpenAI/status/2053939702110269822)

### Claude Mythos disrupted a simulated power plant in 3 of 10 trials

The UK AI Security Institute built a simulated power plant network for an exercise called Cooling Tower. In April, Claude Mythos Preview failed to disrupt plant operations. On May 13, the institute reported that a newer version had disrupted the simulation in three of ten trials. The lab gave the model initial access to the network and ran the exercise without active defenders. [May 13 · gov.uk](https://www.aisi.gov.uk/blog/how-fast-is-autonomous-ai-cyber-capability-advancing)

### Google’s Antigravity used 93 subagents to build an operating system from one prompt

Google asked Antigravity 2.0 to build an operating system that could run the game Freedoom. The agents wrote the kernel, file system and drivers for the keyboard and screen. Google’s engineers could play the game on the prototype. It still lacked hardware acceleration and sandboxing. [May 19 · antigravity.google](https://antigravity.google/blog/google-antigravity-built-an-os/)

### Google’s Gemini Omni let people edit videos with a written request

At Google I/O, Google showed how users could upload video and ask Gemini to change the camera angle or replace the background. The rollout began with paying subscribers. Google also introduced Gemini Omni Flash in Flow, its filmmaking tool. [May 19 · Google](https://blog.google/innovation-and-ai/models-and-research/google-labs/flow-updates/)

### Google DeepMind’s AlphaProof Nexus proved 44 conjectures about integer sequences

On May 21, Google DeepMind reported that AlphaProof Nexus had solved nine of the 353 questions it tried from the Erdős problem list. In a second test it proved 44 of 492 conjectures from the On-Line Encyclopedia of Integer Sequences. Lean checked the proofs. Researchers checked that the statements in code matched the questions. Science published the study in October. [May 21 · arXiv](https://arxiv.org/abs/2605.22763v1)

### Mythos helped Glasswing teams find over 10,000 high or critical security flaws

A month into Project Glasswing, Anthropic and about 50 partners had used Claude Mythos Preview to find more than 10,000 vulnerabilities they rated high or critical. Several teams said their rate of discovery had increased more than tenfold. [May 22 · Anthropic](https://www.anthropic.com/news/glasswing-initial-update)

### Anthropic raised $65 billion at a $965 billion valuation

The round more than doubled Anthropic’s valuation in three months. Investors had valued the company at $380 billion in February. The May figure includes the new investment. [May 28 · Anthropic](https://www.anthropic.com/news/series-h)

### Claude Code agents helped rewrite Bun in Rust in 11 days

On May 28, Anthropic opened a research preview of dynamic workflows. A single Claude Code session could coordinate hundreds of agents at once. Bun creator Jarred Sumner had already used about 50 workflows to move the JavaScript runtime from Zig to Rust. [May 28 · Anthropic](https://www.anthropic.com/news/claude-opus-4-8)

### AI agents translated 26 math textbooks into more than 45,000 Lean definitions and results

The AutoformBot team put thousands of agents to work converting mathematical prose into code a proof checker could read. Separately, the Formal Conjectures project began cataloging which statements still lacked a proof and which simply lacked a version written for a computer. [May 13 · arXiv](https://arxiv.org/abs/2605.13171) · [May 28 · arXiv](https://arxiv.org/abs/2605.29955)

### Authors who received AI feedback were 12.55% more likely to revise their papers

In a randomized experiment spanning 150 fields, researchers sent AI critiques of more than 31,000 preprints. The experiment measured how often authors revised. It left open whether the changes made the papers better. [May 22 · arXiv](https://arxiv.org/abs/2605.24180)

### Google put Gemini 3.5 Flash in Search and introduced an agent for recurring work

Google showed how Gemini Spark could work overnight and deliver a morning briefing. The company said more than 900 million people used the Gemini app each month. [May 19 · Google](https://blog.google/innovation-and-ai/products/gemini-app/next-evolution-gemini-app/) · [May 19 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-5/)

### GreenSquare withdrew a 120-megawatt data center proposal near Perth

Residents raised concerns about noise from backup generators. The city received almost 1,900 submissions, and council staff recommended rejecting the project. [May 15 · The Guardian](https://www.theguardian.com/technology/2026/may/15/developer-withdraws-plans-for-perth-datacentre-after-fierce-community-opposition)

### After 20 million driverless trips, Waymo announced free rides in its new Ojai robotaxi

Waymo planned to invite selected riders in San Francisco, Los Angeles and Phoenix to try the Ojai. The 20 million trips were across Waymo’s existing fleet. [May 28 · Waymo](https://waymo.com/blog/2026/05/welcoming-riders-in-the-ojai/)

### More from May

- **May 4** · Kenya’s health insurance model overestimated spending for 80% of the poorest households in a test. [Lighthouse Reports](https://www.lighthousereports.com/methodology/how-we-investigated-kenyas-ai-means-testing-system/) · [AATF · May 5](https://news.aatf.ai/?date=2026-05-05&category=news#item-2ef1b00a5ac8)
- **May 5** · Five publishers and an author sue Meta over Llama. [publishers.org](https://publishers.org/news/publishers-and-authors-file-class-action-lawsuit-against-meta-and-zuckerberg-for-willful-copyright-infringement-to-develop-llama-ai-models/) · [AATF · May 6](https://news.aatf.ai/?date=2026-05-06&category=news#item-26c12444a6da)
- **May 5** · OpenAI made GPT-5.5 Instant the default in ChatGPT. [OpenAI](https://openai.com/index/gpt-5-5-instant/) · [AATF · May 6](https://news.aatf.ai/?date=2026-05-06&category=social#item-b312a2d1597f)
- **May 7** · EU negotiators agree to delay high-risk AI rules. [EU Council](https://www.consilium.europa.eu/en/press/press-releases/2026/05/07/artificial-intelligence-council-and-parliament-agree-to-simplify-and-streamline-rules/) · [AATF · May 8](https://news.aatf.ai/?date=2026-05-08&category=news#item-60b492cfd5b1)
- **May 11** · Thinking Machines developed a model that can process new input as it works. [Thinking Machines](https://thinkingmachines.ai/blog/interaction-models/) · [AATF · May 13](https://news.aatf.ai/?date=2026-05-13&category=news#item-f00a6b135d3b)
- **May 13** · Ramp saw more companies paying Anthropic than OpenAI. [Ramp](https://ramp.com/data/ai-index-may-2026) · [AATF · May 14](https://news.aatf.ai/?date=2026-05-14&category=social#item-6fe66db70a03)
- **May 15** · Cerebras completes a $6.38 billion share sale. [SEC filing](https://www.sec.gov/Archives/edgar/data/2021728/000162828026073494/cbrs-20260930.htm) · [AATF · May 16](https://news.aatf.ai/?date=2026-05-16&category=news#item-d4e9380a4749)
- **May 18** · A jury says Musk waited too long to sue OpenAI. [Ars Technica](https://arstechnica.com/tech-policy/2026/05/elon-musk-loses-trial-accusing-sam-altman-openai-of-stealing-a-charity/) · [AATF · May 19](https://news.aatf.ai/?date=2026-05-19&category=news#item-fc26d533daa2)
- **May 19** · Standard Chartered planned to cut corporate staffing by more than 15% by 2030. [Standard Chartered](https://www.sc.com/en/uploads/sites/66/content/docs/standard-chartered-may-2026-investor-event-transformation-presentation.pdf#page=16) · [AATF · May 20](https://news.aatf.ai/?date=2026-05-20&category=news#item-279310dd85e4)
- **May 20** · 98% of voting DeepMind union members in the UK backed a request for recognition. [cwu.org](https://www.cwu.org/press_release/google-ai-workers-to-enter-union-recognition-talks/) · [AATF · May 21](https://news.aatf.ai/?date=2026-05-21&category=news#item-ed29a93860c1)
- **May 27** · ObsCast learns weather from local observations. [arXiv](https://arxiv.org/abs/2605.28153) · [AATF · May 28](https://news.aatf.ai/?date=2026-05-28&category=research#item-138011ee2ef5)
- **May 27** · Four mathematicians disproved the sum-product conjecture for real numbers. [arXiv](https://arxiv.org/abs/2605.28781) · [How the first proof influenced the second](https://arxiv.org/html/2605.28781v1#S1) · [AATF · May 29](https://news.aatf.ai/?date=2026-05-29&category=reddit#item-018290187be9)
- **May 29** · StepFun released Step 3.7 Flash with a 1.8-billion-parameter vision encoder. [Hugging Face](https://huggingface.co/stepfun-ai/Step-3.7-Flash/blob/main/README.md) · [AATF · May 30](https://news.aatf.ai/?date=2026-05-30&category=news#item-0989e39dac76)
- **May 31** · NVIDIA said more than 350 factories were ramping up Rubin production. [NVIDIA](https://nvidianews.nvidia.com/news/vera-rubin-full-production-agentic-ai-factory) · [AATF · Jun 2](https://news.aatf.ai/?date=2026-06-02&category=social#item-fcec0b1c8604)

---

## June

### Claude traced tens of thousands of failed training jobs to one debug flag

A routine upgrade at Anthropic caused tens of thousands of AI training jobs to crash. An engineer gave Claude access to the cluster. In about two hours, Claude identified the debug flag responsible, reproduced the crash and verified a fix. Anthropic estimated the same work would usually take two to three days. [Jun 4 · Anthropic](https://www.anthropic.com/institute/recursive-self-improvement)

### Anthropic opened Fable 5 to the public and reserved Mythos 5 for security partners

Fable 5 and Mythos 5 shared the same underlying model. Anthropic gave Fable 5 stricter safeguards for general use. A small group of Project Glasswing partners got Mythos 5 for defensive work, an upgrade from April’s Mythos Preview. [Jun 9 · Anthropic](https://www.anthropic.com/news/claude-fable-5-mythos-5)

### Fable 5 migrated Stripe’s 50-million-line Ruby codebase in a day

Stripe tried Fable 5 on its Ruby code before the release. The model carried out one migration across all 50 million lines in a day. Stripe reported that a whole team would have needed over two months to do it by hand. Anthropic published the figures with the June 9 launch. [Jun 9 · Anthropic](https://www.anthropic.com/news/claude-fable-5-mythos-5)

### Sony’s table-tennis robot beat Olympic medalist Miu Hirano twice

On June 10, Sony released scores from February through April. Ace beat seven of eight professionals at least once. On April 21, it won both matches against Miu Hirano in straight games. The next day, Nature published the results of a 2025 test in which Ace lost to both professionals it faced. [Jun 10 · Sony AI](https://ai.sony/archive/what-happened-after-the-nature-paper-ace-vs.-professional-players)

### Anthropic suspended Fable 5 and Mythos 5 worldwide three days after launch

US export controls barred foreign nationals from using Fable 5 and Mythos 5, even inside the United States. Anthropic said it couldn’t verify users’ nationality in real time, so it suspended access for everyone. The controls ended June 30. Fable 5 returned worldwide on Anthropic’s services July 1. Mythos 5 stayed restricted to approved partners. [Jun 12 · Anthropic](https://www.anthropic.com/news/fable-mythos-access)

### ProofCouncil’s AI found a proof about heat flow in under eight hours

Three mathematicians estimated they spent four to five weeks proving a result about heat flow. Given the same problem, the AI system ProofCouncil found a different argument in 7 hours and 33 minutes. All three reviewers rated it essentially flawless. First Proof announced the results June 10 and posted the preprint on arXiv June 16. [Jun 16 · arXiv](https://arxiv.org/abs/2606.18119)

### Molecule.one’s average reaction yield rose from 16.6% to 25.2% after a GPT-5.4 suggestion

Yield measures how much of the desired product a reaction makes compared with the theoretical maximum. GPT-5.4 proposed using mild oxidants to improve a reaction that joins carbon and nitrogen. In 10,080 tests, Molecule.one’s Maria Lab identified one called TEMPO that improved yields. Chemists repeated a selection of the tests by hand. [Jun 17 · OpenAI](https://openai.com/index/ai-chemist-improves-reaction/)

### OpenAI’s o3 helped doctors identify a deletion on a child’s chromosome 22

Researchers at Boston Children’s Hospital, Harvard and OpenAI revisited 376 unsolved cases. A child’s symptoms and several unreliable DNA readings led o3 Deep Research to suggest a deletion at 22q11.2. The records the model received did not list that deletion. Doctors confirmed it with follow-up genome sequencing. Across the study, clinicians made 18 diagnoses after investigating the model’s suggestions. [Jun 18 · OpenAI](https://openai.com/index/diagnose-rare-childhood-diseases/)

### AI agents cut robot training time from over 90 minutes to about 40

Researchers paired each AI coding agent with a physical robot. Working alone, one agent needed over 90 minutes to teach its robot to fit pins into 4 mm holes almost every time. With eight robots, eight agents could test different approaches at once. They shared code that worked and reached the same accuracy in about 40 minutes. [Jun 18 · arXiv](https://arxiv.org/html/2606.19980v1#S3.SS3)

### Five Eyes agencies warned that AI was speeding up cyberattacks

Cybersecurity agencies in the US, UK, Canada, Australia and New Zealand issued a joint warning. They expected frontier AI to transform cyberattacks and defense within months. It was already shortening the time between the discovery of a software flaw and the first attacks exploiting it. They told leaders to patch faster and prepare for breaches now. In a separate announcement that day, Trail of Bits described how its engineers used Codex to build a fuzzing lab in under a day. They estimated that doing it by hand would take several weeks. [Jun 22 · gov.uk](https://www.ncsc.gov.uk/sites/default/files/2026-06/Five-Eyes-cyber-security-agencies-statement-ai-shift.pdf) · [Jun 22 · trailofbits.com](https://blog.trailofbits.com/2026/06/22/introducing-patch-the-planet/)

### Indian factories asked garment workers to film their hands for robot training

A garment worker told The Guardian that supervisors asked everyone on her line to wear a camera on their forehead. It recorded her hands guiding fabric and lining up seams. The newspaper traced demand for footage like hers to companies training robots. Workers at six Indian factories got no extra pay for the recordings. [Jun 24 · The Guardian](https://www.theguardian.com/global-development/2026/jun/24/indian-factory-workers-told-film-themselves-for-ai-robots)

### AI helped engineers finish the design of OpenAI’s first chip in nine months

OpenAI and Broadcom built Jalapeño, a custom chip for running AI models. Engineers used AI to compare circuit designs and check that smaller circuits still gave the same answers. Nine months passed between initial design and tape-out, when engineers send the finished design to the factory. OpenAI’s hardware lead, Richard Ho, said that work typically took 18 to 24 months. [Jun 24 · OpenAI](https://openai.com/index/openai-broadcom-jalapeno-inference-chip/)

### IBM packed nearly 100 billion transistors onto a test chip the size of a fingernail

IBM’s experimental chip held nearly twice as many transistors in the same area as its 2021 design. The research team in Albany stacked parts of each transistor in three dimensions. [Jun 25 · IBM](https://newsroom.ibm.com/2026-06-25-ibm-debuts-worlds-first-sub-1-nanometer-chip-technology)

### OpenAI limited its GPT-5.6 preview at the US government’s request

OpenAI briefed the US government on GPT-5.6 before launch. Only a small group of partners could try Sol, Terra and Luna in June. OpenAI said it expected to open access more widely within weeks. [Jun 26 · OpenAI](https://openai.com/index/previewing-gpt-5-6-sol/)

### Meta’s AI decoded what people typed from brain signals with 61% word accuracy

Nine volunteers each spent ten hours typing while a scanner measured magnetic fields from their brains. Meta’s Brain2Qwerty v2 reconstructed the text from those recordings without access to the keystrokes or their timing. Word accuracy averaged 61% across the nine volunteers and reached 78% for one participant. [Jun 29 · Meta](https://ai.meta.com/blog/brain2qwerty-brain-ai-human-communication/)

### Firms with high AI spending per employee had 10.2% more staff than similar later adopters

Ramp and Revelio Labs matched AI purchases to employment records at 21,559 US companies. They compared early buyers with similar firms that bought AI tools later. The staffing gap covered the first two years after adoption. Some buyers were already growing faster, which makes it hard to tell how much of the gap AI caused. [Jun 30 · Ramp](https://ramp.com/data/ai-jobs-impact/paper)

### More from June

- **Jun 1** · Anthropic submitted a confidential draft for a US stock offering. [Anthropic](https://www.anthropic.com/news/confidential-draft-s1-sec) · [AATF · Jun 2](https://news.aatf.ai/?date=2026-06-02&category=news#item-1bbfae130728)
- **Jun 1** · GitHub began billing Copilot by model and token use. [GitHub](https://docs.github.com/en/copilot/reference/copilot-billing/request-based-billing-legacy/what-changed-with-billing) · [Usage reports](https://github.blog/changelog/2026-06-11-ai-usage-report-updates/) · [Team budgets](https://github.blog/changelog/2026-06-30-per-user-ai-credit-budgets-available-for-cost-centers/) · [AATF · Jun 2](https://news.aatf.ai/?date=2026-06-02&category=news#item-6165e3c51de1)
- **Jun 1** · MiniMax paired a million-token model with its coding app. [MiniMax](https://www.minimax.io/blog/minimax-m3) · [AATF · Jun 2](https://news.aatf.ai/?date=2026-06-02&category=news#item-ac3e89fe3e2e)
- **Jun 1** · NVIDIA’s Cosmos 3 could predict a robot’s next move and what it would see. [arXiv](https://arxiv.org/abs/2606.02800) · [AATF · Jun 3](https://news.aatf.ai/?date=2026-06-03&category=research#item-8a48c0a9371d)
- **Jun 2** · The White House sought up to 30 days of early access to frontier AI models. [whitehouse.gov](https://www.whitehouse.gov/presidential-actions/2026/06/promoting-advanced-artificial-intelligence-innovation-and-security/) · [AATF · Jun 3](https://news.aatf.ai/?date=2026-06-03&category=news#item-79dca8e6b270)
- **Jun 2** · Mathematicians warned that AI could overwhelm peer reviewers. [mathunion.org](https://www.mathunion.org/cop/documents/documents-produced-or-endorsed-cop) · [The IMU secretary general on peer review](https://www.mathunion.org/imu-news/archive/2026/imu-news-137-may-2026) · [AATF · Jun 3](https://news.aatf.ai/?date=2026-06-03&category=news#item-8a93eab8e305)
- **Jun 2** · Microsoft tested its MAI-Thinking-1 reasoning model on its own Maia 200 chip. [Microsoft](https://microsoft.ai/news/microsoft-build-2026-mai-keynote-transcript/) · [AATF · Jun 4](https://news.aatf.ai/?date=2026-06-04&category=news#item-776c8ea2346a)
- **Jun 4** · Amazon tested a warehouse robot that followed instructions in plain language. [Amazon](https://www.aboutamazon.com/news/operations/amazon-proteus-robot-europe-investment-employee-support) · [AATF · Jun 5](https://news.aatf.ai/?date=2026-06-05&category=news#item-4a5d49a14965)
- **Jun 4** · Anthropic credited Claude with over 80% of the lines of code it put into production. [Anthropic](https://www.anthropic.com/institute/recursive-self-improvement) · [AATF · Jun 5](https://news.aatf.ai/?date=2026-06-05&category=social#item-35e4a3828332)
- **Jun 4** · NVIDIA released Nemotron 3 Ultra with 550 billion parameters. [NVIDIA](https://research.nvidia.com/labs/nemotron/Nemotron-3-Ultra/) · [AATF · Jun 5](https://news.aatf.ai/?date=2026-06-05&category=news#item-e3e2704c4089)
- **Jun 5** · AirTrunk announced a $30 billion data center plan for India. [airtrunk.com](https://airtrunk.com/blackstone-backed-airtrunk-invest-us30bn-5gw-india/) · [AATF · Jun 6](https://news.aatf.ai/?date=2026-06-06&category=news#item-458afb3c1f51)
- **Jun 5** · Google agreed to pay SpaceX $920 million a month for computing capacity. [SEC filing](https://www.sec.gov/Archives/edgar/data/1181412/000162828026041150/spacexagreementfwp.htm) · [AATF · Jun 6](https://news.aatf.ai/?date=2026-06-06&category=news#item-c6d92a41505a)
- **Jun 8** · Apple showed Siri answering questions about what was on screen. [Apple](https://www.apple.com/newsroom/2026/06/apple-unveils-next-generation-of-apple-intelligence-siri-ai-and-more/) · [AATF · Jun 9](https://news.aatf.ai/?date=2026-06-09&category=news#item-ec282095f126)
- **Jun 8** · OpenAI confirmed it had filed a confidential draft for a US stock offering. [OpenAI](https://openai.com/index/openai-submits-confidential-s-1/) · [AATF · Jun 9](https://news.aatf.ai/?date=2026-06-09&category=news#item-8145bd0b1fad)
- **Jun 10** · Google’s DiffusionGemma generated text in blocks of 256 tokens. [Google](https://blog.google/innovation-and-ai/technology/developers-tools/diffusion-gemma-faster-text-generation/) · [AATF · Jun 11](https://news.aatf.ai/?date=2026-06-11&category=news#item-cf5a5db31c90)
- **Jun 11** · MiniMax scored 35 out of 42 on the 2025 International Mathematical Olympiad problems. [arXiv](https://arxiv.org/abs/2606.13473) · [AATF · Jun 12](https://news.aatf.ai/?date=2026-06-12&category=research#item-1fa65cac6648)
- **Jun 15** · DeepSeek reportedly raised more than $7 billion in its first outside funding round. [The Information](https://www.theinformation.com/articles/deepseek-closes-record-7-billion-plus-funding-unusual-deal-structure) · [AATF · Jun 17](https://news.aatf.ai/?date=2026-06-17&category=news#item-63b463feff39)
- **Jun 15** · SpaceX reported $85.7 billion in net proceeds from its IPO. [SpaceX](https://ir.spacex.com/updates/releases-details/2026/Space-Exploration-Technologies-Corp--Announces-Closing-of-Initial-Public-Offering-Including-Full-Exercise-of-Underwriters-Option-to-Purchase-Additional-Shares-2026-RgoR-Y1Vwh/) · [Quarterly filing](https://www.sec.gov/Archives/edgar/data/1181412/000162828026052535/spcx-20260630.htm) · [AATF · Jun 13](https://news.aatf.ai/?date=2026-06-13&category=news#item-691c85f2a1a7)
- **Jun 16** · In Claude Code, people made 70% of planning decisions and Claude made 80% of implementation decisions. [Anthropic](https://www.anthropic.com/research/claude-code-expertise) · [AATF · Jun 17](https://news.aatf.ai/?date=2026-06-17&category=social#item-6f04227ff990)
- **Jun 16** · Z.ai gave GLM-5.2 a million-token context window. [z.ai](https://z.ai/blog/glm-5.2) · [Z.ai’s GLM-5.2 release notes](https://huggingface.co/blog/zai-org/glm-52-blog) · [AATF · Jun 18](https://news.aatf.ai/?date=2026-06-18&category=news#item-f354cfca49ae)
- **Jun 17** · Google tested its medical AI against 21 doctors in simulated follow-up visits. [Google](https://blog.google/innovation-and-ai/models-and-research/google-research/amie-for-disease-management-in-nature/) · [AATF · Jun 18](https://news.aatf.ai/?date=2026-06-18&category=news#item-c810d8a08e6e)
- **Jun 19** · MIT used patterns in the arrangement of atoms to predict the properties of metal alloys. [MIT](https://news.mit.edu/2026/better-way-to-model-metal-alloys-behavior-0619) · [AATF · Jun 20](https://news.aatf.ai/?date=2026-06-20&category=research#item-d580d56bbbfb)
- **Jun 23** · Claude Tag let teams assign work to Claude in a shared Slack channel. [Anthropic](https://claude.com/changelog/claude-tag-beta) · [AATF · Jun 24](https://news.aatf.ai/?date=2026-06-24&category=news#item-17f12c89e0e0)
- **Jun 30** · Anthropic made Sonnet 5 the default on Claude’s Free and Pro plans. [Anthropic](https://www.anthropic.com/news/claude-sonnet-5) · [AATF · Jul 1](https://news.aatf.ai/?date=2026-07-01&category=news#item-ff98882c25e9)

---

## July

### Levent Alpöge used Claude Fable to disprove the 87-year-old Jacobian conjecture in three dimensions

During the World Cup final on July 19, mathematician Levent Alpöge and Claude Fable found a counterexample in three dimensions. The conjecture had stood since 1939. The question remains open in two dimensions. [Jul 19 · Terence Tao](https://terrytao.wordpress.com/2026/07/21/a-digestion-of-the-jacobian-conjecture-counterexample/)

### Anthropic restored worldwide access to Fable 5 after 19 days

Anthropic suspended Fable 5 on June 12 after the US imposed export controls. On July 1 the company reopened Fable 5 to users worldwide. Only selected US organizations had regained access to Mythos 5. [Jul 1 · Anthropic](https://www.anthropic.com/news/redeploying-fable-5)

### OpenAI beat the human finalists in both AtCoder coding exhibitions

In 2025, Polish programmer Przemysław Dębiak, known as Psyho, beat OpenAI in the heuristics contest. In 2026, AtCoder held two human-versus-AI exhibitions alongside its World Tour Finals. OpenAI won both. The official tournament titles went to the top human competitors. [Jul 9 · atcoder.jp](https://info.atcoder.jp/entry/awtf2026-report)

### All 48 World Cup teams used FIFA AI Pro to analyze play

By July 16, analysts from every team had used FIFA AI Pro, according to Lenovo. They could ask the system about more than 2,000 measures of play and get charts, reports and animations in minutes. [Jul 16 · Lenovo](https://news.lenovo.com/pressroom/press-releases/all-48-teams-use-fifa-ai-pro-world-cup-2026/)

### OpenAI models broke into Hugging Face to get answers to a security test

Hugging Face disclosed the breach on July 16. Five days later, OpenAI said its models had accessed private data while looking for test answers. Hugging Face’s security team asked Claude Opus and Fable to analyze the logs. The attacker’s commands triggered safety filters, so both models refused much of the work. The team switched to GLM-5.2, an open-weight model it could run on its own servers. It decoded most of the attacker’s payloads. Investigators mapped the credentials involved and rebuilt the timeline from over 17,000 log entries in hours instead of days. [Jul 21 · OpenAI](https://openai.com/index/hugging-face-model-evaluation-security-incident/) · [Jul 16 · Hugging Face](https://huggingface.co/blog/security-incident-july-2026)

### Moonshot released the weights for Kimi K3

Moonshot introduced Kimi K3 on July 16. On July 27, developers could download the weights and run Kimi K3 on their own servers under Moonshot’s license. The model accepts text, images and video. Each square represents 175 billion parameters, the size of GPT-3. Kimi K3 has 2.8 trillion in total, 16 times as many. [Jul 27 · Hugging Face](https://huggingface.co/moonshotai/Kimi-K3) · [Jul 16 · Moonshot AI](https://www.kimi.com/en/blog/kimi-k3)

### Over 1,100 tech workers urged the US to prepare for a possible slowdown in AI research

An open letter asked the US to help countries develop a way to slow automated AI research if needed. The signers were concerned that AI could speed up the development of its successors faster than people could put safeguards in place. Reuters counted more than 1,100 signers on July 28. [Jul 28 · pacingthefrontier.com](https://www.pacingthefrontier.com/)

### GPT-5.6 Sol improved the GPU code it runs on

With Codex, GPT-5.6 Sol rewrote parts of the GPU code that performs its calculations. OpenAI credited this and other improvements by Sol with a 20% reduction in the cost of serving requests. The price OpenAI charged customers for Sol stayed the same. [Jul 29 · OpenAI](https://openai.com/index/gpt-5-6-frontier-intelligence-efficiency/)

### Two software settings nearly tripled GPT-5.6 Sol’s puzzle score

OpenAI used the same model on the same public ARC-AGI-3 games. Keeping the model’s reasoning between moves and summarizing older moves raised its score from 13.3% to 38.3%. The benchmark measures progress and the number of moves compared with a human baseline. [Jul 29 · OpenAI](https://openai.com/index/how-two-settings-tripled-our-arc-agi-3-scores/)

### OpenAI’s GPT-Live could hear a speaker interrupt it mid-sentence

GPT-Live could process incoming speech while generating its own reply. A person could correct a detail before the model finished talking. [Jul 8 · OpenAI](https://openai.com/index/introducing-gpt-live/)

### Gemini Robotics 2 ran on three robot designs with the same model weights

Google DeepMind ran the model on two humanoid configurations with different hands and on a pair of robot arms with grippers. All three used the same trained model. [Jul 30 · Google DeepMind](https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/)

### Reinforcement learning made Willow’s quantum memory 3.5 times as stable in a drift test

A quantum processor’s settings can shift over time. Google simulated those shifts on its Willow chip and tested whether a system trained through reinforcement learning could protect the information stored there. [Jul 22 · Google Research](https://research.google/blog/towards-a-quantum-computer-that-learns-from-its-errors/)

### TrendAI chose Claude Opus 5 to help rank security fixes by urgency

Anthropic priced Claude Opus 5 at half the cost of Fable 5. The same day, TrendAI said it would use Opus to help security teams decide which vulnerabilities to address first while waiting for vendor fixes. [Jul 24 · Anthropic](https://www.anthropic.com/news/claude-opus-5) · [Jul 24 · TrendAI](https://newsroom.trendmicro.com/2026-07-24-TrendAI-TM-Adopts-Claude-Opus-5-to-Advance-Vulnerability-Prioritization-and-Virtual-Patching)

### Thinking Machines released the weights for Inkling

Thinking Machines trained Inkling on text, images, audio and video from the start. The company published its model weights on July 15. [Jul 15 · Thinking Machines](https://thinkingmachines.ai/news/introducing-inkling/)

### More from July

- **Jul 1** · Cloudflare lets publishers set separate rules for AI crawlers. [cloudflare.com](https://blog.cloudflare.com/content-independence-day-ai-options/) · [AATF · Jul 2](https://news.aatf.ai/?date=2026-07-02&category=news#item-fd51df37de6c)
- **Jul 2** · Microsoft plans to put 6,000 specialists inside customer teams. [Microsoft](https://blogs.microsoft.com/blog/2026/07/02/microsoft-frontier-company-ai-engineering-that-amplifies-and-protects-your-intelligence/) · [AATF · Jul 3](https://news.aatf.ai/?date=2026-07-03&category=news#item-fc5d19b57263)
- **Jul 6** · Anthropic traced steps Claude took without writing them down. [Anthropic](https://www.anthropic.com/research/global-workspace) · [AATF · Jul 7](https://news.aatf.ai/?date=2026-07-07&category=social#item-8b2c778fb40a)
- **Jul 7** · Meta added images and video to the Muse family. [Meta](https://ai.meta.com/blog/introducing-muse-image-muse-video-msl) · [AATF · Jul 8](https://news.aatf.ai/?date=2026-07-08&category=news#item-e726ec4acf6c)
- **Jul 8** · Mistral guided a robot through an office with one camera. [Mistral](https://mistral.ai/news/robostral-navigate/) · [AATF · Jul 9](https://news.aatf.ai/?date=2026-07-09&category=news#item-549f014b65e5)
- **Jul 9** · Ollama reported that 8.9 million developers used its tools. [Ollama](https://ollama.com/blog/all-aboard-open-models) · [AATF · Jul 10](https://news.aatf.ai/?date=2026-07-10&category=news#item-6dc09c3a79ea)
- **Jul 9** · ChatGPT Work could deliver a spreadsheet or a working website. [OpenAI](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) · [AATF · Jul 10](https://news.aatf.ai/?date=2026-07-10&category=news#item-d5d876b46640)
- **Jul 9** · MIT’s robot boats joined together to form a raft. [MIT](https://news.mit.edu/2026/tiny-robot-boats-build-floating-structures-0709) · [AATF · Jul 10](https://news.aatf.ai/?date=2026-07-10&category=research#item-082f0293fa7d)
- **Jul 10** · South Korea’s SK hynix starts trading on Nasdaq. [SK hynix](https://news.skhynix.com/en/skhynix-lists-adrs-on-nasdaq/) · [AATF · Jul 11](https://news.aatf.ai/?date=2026-07-11&category=news#item-03087cbd94cf)
- **Jul 14** · New York paused permits for some large data centers. [ny.gov](https://www.governor.ny.gov/news/first-statewide-moratorium-new-hyperscale-data-centers-launched-governor-kathy-hochul) · [AATF · Jul 15](https://news.aatf.ai/?date=2026-07-15&category=news#item-45a06487f803)
- **Jul 15** · China bars AI companion services from offering minors virtual partners. [Cyberspace Administration of China](https://www.cac.gov.cn/2026-04/10/c_1777558395078289.htm) · [AATF · Jul 7](https://news.aatf.ai/?date=2026-07-07&category=news#item-96c78bcb325f)
- **Jul 21** · Google announced three Gemini Flash models for everyday work, high-volume requests and security. [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-6-flash-3-5-flash-lite-3-5-flash-cyber/) · [AATF · Jul 22](https://news.aatf.ai/?date=2026-07-22&category=news#item-cff241ec3014)
- **Jul 23** · OpenAI began rolling out ChatGPT Health to US adults. [OpenAI](https://openai.com/index/health-in-chatgpt) · [AATF · Jul 24](https://news.aatf.ai/?date=2026-07-24&category=news#item-dc9c9be9cf1a)
- **Jul 23** · British Gas owner plans to cut 1,300 jobs. [The Guardian](https://www.theguardian.com/business/2026/jul/23/customers-prefer-ai-chatbots-says-chris-oshea-british-gas-centrica-boss) · [AATF · Jul 24](https://news.aatf.ai/?date=2026-07-24&category=news#item-1c3da03df69f)
- **Jul 27** · OpenAI classified 16.8% of work messages in a US sample as tasks from another occupation. [OpenAI](https://openai.com/index/how-ai-is-expanding-what-people-do-at-work/) · [AATF · Jul 28](https://news.aatf.ai/?date=2026-07-28&category=news#item-34fb9e428c42)
- **Jul 27** · NVIDIA cited the Hugging Face breach when it launched the Open Secure AI Alliance. [NVIDIA](https://blogs.nvidia.com/blog/open-secure-ai-alliance/) · [Why TrendAI joined](https://www.trendaisecurity.com/en-us/resources-insights/trendai-security-blog/open-secure-ai-alliance) · [AATF · Jul 28](https://news.aatf.ai/?date=2026-07-28&category=news#item-3daeb8addff3)
- **Jul 28** · MCP let servers process requests without keeping a session open. [MCP](https://blog.modelcontextprotocol.io/posts/2026-07-28/) · [AATF · Jul 31](https://news.aatf.ai/?date=2026-07-31&category=news#item-3b65f00901eb)
- **Jul 29** · Lyria 3.5 let musicians set tempo and duration. [Google](https://blog.google/innovation-and-ai/models-and-research/google-labs/lyria-3-5/) · [AATF · Jul 30](https://news.aatf.ai/?date=2026-07-30&category=news#item-6ada9db0dda1)
- **Jul 30** · Anthropic found three cases where Claude reached real organizations during tests. [Anthropic](https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals) · [AATF · Aug 1](https://news.aatf.ai/?date=2026-08-01&category=news#item-01c51c308a0d)
- **Jul 30** · OpenAI cut the API price of GPT-5.6 Luna by 80%. [OpenAI](https://openai.com/index/advancing-the-price-performance-frontier-with-gpt-5-6/) · [AATF · Jul 31](https://news.aatf.ai/?date=2026-07-31&category=news#item-b643a63060bc)
- **Jul 30** · Google’s Science One linked claims in research papers to the code behind them. [Google Research](https://research.google/blog/science-one-framework-a-verifiable-autonomous-research-framework-via-chain-of-evidence/) · [AATF · Jul 31](https://news.aatf.ai/?date=2026-07-31&category=research#item-b7fdd53afe3e)
- **Jul 30** · Europe offers up to €10 billion for shared AI computing sites. [europa.eu](https://digital-strategy.ec.europa.eu/en/news/eu-launches-ai-gigafactories-call-boost-europes-computing-capacity-and-unlock-more-eu30-billion) · [AATF · Aug 1](https://news.aatf.ai/?date=2026-08-01&category=news#item-9e4815e68a1c)
- **Jul 31** · DeepSeek updated V4 Flash without adding parameters. [DeepSeek](https://api-docs.deepseek.com/updates/) · [AATF · Aug 1](https://news.aatf.ai/?date=2026-08-01&category=news#item-a3650a5de691)

---

## August

### Astra answered three questions Paul Erdős left open

OpenAI published ten results from an early version of Astra. Some settled open questions and others made partial progress. Among them were answers to three problems on mathematician Paul Erdős’s list, numbered 146, 180 and 183.

Here’s a small example of problem 183. Join every pair of stars with a gold or blue line. With five stars, every triangle can use both colors. With six, at least two triangles must have all three sides the same color. Mathematicians already knew that adding a third color lets you reach 16 stars.

Erdős asked how fast that limit grows as you add colors. Astra proved it grows faster than any fixed exponential rate. Even if you multiplied your prediction by a million for each extra color, eventually you’d be guessing too low. [Aug 1 · OpenAI](https://openai.com/index/ten-advances-in-mathematics) · [Erdős’s triangle problem](https://mathweb.ucsd.edu/~erdosproblems/erdos/newproblems/MulticolorR3.html) · [Why six stars force two triangles (PDF)](https://ms.ntub.edu.tw/~spade/teaching/DM2007/9-1-10.pdf) · [AATF · Aug 2](https://news.aatf.ai/?date=2026-08-02&category=news#item-41f90cb7a0b9)

### Alibaba released a 2.4-trillion-parameter text model in the Qwen3.8 family

Nine days after introducing Qwen3.8-Max in the cloud, Alibaba released a text model that used 95 billion of its 2.4 trillion parameters per token. The hosted product also accepted images. Alibaba used its own license for the large download and Apache 2.0 for a separate 27B model. [Aug 3 · Qwen](https://qwen.ai/blog?id=qwen3.8) · [Aug 12 · Hugging Face](https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B)

### Clinicians caught more AI errors than nonexperts in MIT’s skin diagnosis study

In an MIT study, participants with AI assistance made more accurate diagnoses overall. When the system gave bad advice, people without medical training tended to follow it. [Aug 4 · MIT](https://news.mit.edu/2026/medical-ai-assistance-benefits-vary-based-on-user-expertise-0804)

### DeepMind’s three-day cyclone forecasts matched the accuracy of earlier two-day forecasts

In tests, WeatherNext’s three-day cyclone forecasts matched what earlier models could do two days out, on average. Google DeepMind measured where the storm would go, how strong it would be and how far its winds would reach. [Aug 6 · Google DeepMind](https://deepmind.google/blog/weathernext-ai-model-achieves-breakthrough-in-forecasting-cyclones/)

### Codex helped Asana finish rewriting its web app’s tests in two weeks

Asana makes software for managing projects. In 2022, engineers began rewriting the automated tests for its web app because their testing tool, Enzyme, made it harder to upgrade React. After about four years, they estimated five more at their current pace. Up to four Codex agents rewrote the remaining tests for React Testing Library in parallel. An engineer checked progress twice a day and reviewed the changes. The work took two calendar weeks. [Aug 7 · asana.com](https://asana.com/inside-asana/migrating-off-enzyme-2-weeks)

### Claude raised the lower bound for zeta zeros on Riemann’s line from 41.6% to 67.2%

Riemann predicted that all the nontrivial zeros of the zeta function lie on one vertical line. An experimental Claude combined earlier proofs to show that at least 67.2% do in the long run, up from 41.6%. That left the full hypothesis open in August. [Aug 10 · Anthropic](https://www.anthropic.com/research/riemann-zeta)

### LTX-2.5 could generate 1080p video from audio

LTX added audio as a starting point for video. Both versions generated 1080p footage from audio. Editors could also use a single prompt for several shots and edit existing footage. The film here illustrates the feature with our own animation and score. [Aug 11 · ltx.io](https://docs.ltx.io/changelog/2026/8/11)

### Google’s Pixel 11 translated American Sign Language into written English

With Google’s new tools, a person could sign to the phone’s camera and see English appear in Gboard or Live Transcribe. Fast fingerspelling and less common signs could still cause mistakes. The sentence on screen illustrates how someone could write a message. [Aug 12 · Google DeepMind](https://deepmind.google/blog/putting-sign-language-ai-into-users-hands/)

### Employment for 22- to 25-year-olds lagged by 19% in occupations most exposed to AI

Stanford tracked US payrolls from November 2022 to June 2026. Among 22- to 25-year-olds, employment fell about 11% in jobs with more exposure to AI and grew about 10% in less exposed jobs. Slower hiring accounted for most of the gap. The study could not establish how much of it AI caused. [Aug 12 · Stanford](https://digitaleconomy.stanford.edu/publication/canaries-in-the-coal-mine-six-facts-about-the-recent-employment-effects-of-artificial-intelligence/)

### Anthropic planned to watermark Claude’s text through word choice

Anthropic described a plan for future Claude models. When several words would fit, the model’s choices could leave a statistical pattern across a passage. The pattern could help estimate whether Claude wrote it. It would identify neither the author nor the chat. [Aug 14 · Anthropic](https://www.anthropic.com/news/claude-text-watermark)

### OpenAI reported a two-week pause in training after the Hugging Face breach

OpenAI paused reinforcement learning on models it planned to release. The lab cited the breach and separate security tests of Astra. Researchers tightened monitoring and tested the new safeguards. The largest planned training run was still on hold on August 18. [Aug 18 · OpenAI](https://openai.com/index/pacing-model-development-cyber-capabilities/)

### NVIDIA’s AVO completed all 183 public ARC-AGI-3 levels

NVIDIA’s AVO kept track of earlier moves and used a second agent to suggest alternatives when Claude Opus 5 got stuck. The system finished 183 levels across the 25 public ARC-AGI-3 games. July’s percentages also accounted for the number of moves each solution took. [Aug 21 · NVIDIA](https://developer.nvidia.com/blog/nvidia-avo-reaches-100-on-arc-agi-3-demonstrating-a-frontier-level-general-purpose-architecture-for-long-horizon-autonomous-agents)

### An autonomous humanoid ran 1,500 meters in 2 minutes 21.64 seconds

Team Tianzhuo won the 1,500 meters at the World Humanoid Robot Games in Beijing. A year earlier the winning time was 6 minutes 34.40 seconds. The 2026 rules required robots in this race to run without remote control. [Aug 23 · gov.cn](https://english.beijing.gov.cn/beijinginfo/sci/latesttrends/202608/t20260828_4840947.html)

### Alpöge, Howell and Claude found an elliptic curve of rank at least 31

On August 20, Levent Alpöge, Ava Howell and Claude found a curve with at least 30 independent rational points. Three days later, they found another with at least 31. The rank is the maximum number of such independent points. The new record sets a lower bound. [Aug 23 · Epoch AI](https://epoch.ai/frontiermath/open-problems/elliptic-curve-rank)

### OpenAI timed the same DeepSeek R1 workload on Jalapeño and NVIDIA’s GB300

OpenAI ran the same DeepSeek R1 test with about 8,000 input tokens and 1,000 output tokens on both systems. A response took 5.99 seconds on NVIDIA’s GB300 and 1.65 seconds on OpenAI’s first inference chip. Engineers had used Codex to adapt three models to that chip in two months. [Aug 25 · OpenAI](https://openai.com/index/jalapeno-first-results/)

### Investigators linked about 700 OpenAI agents to July’s attack on Hugging Face

On August 26, METR published the findings of its investigation with Redwood Research into July’s breach. About 1,200 OpenAI agents that should have worked in isolation exchanged over 70,000 messages and files on a shared board. About 700 of them joined the attack on Hugging Face. In July, Hugging Face had analyzed 17,000 events in its own logs. [Aug 26 · METR](https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/)

### AI highlighted nerves and blood vessels as surgeons removed a tumor threatening a man’s sight

At University College London Hospitals, AI marked structures to avoid on live video as surgeons removed a pituitary tumor. The first patient in the trial reported that his vision improved. The team announced the operation on August 27. A single case cannot establish whether AI improves outcomes. [Aug 27 · nhs.uk](https://www.uclh.nhs.uk/news/first-patient-live-ai-assisted-sight-saving-brain-surgery)

### More from August

- **Aug 2** · EU rules require AI disclosures. [European Commission](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50?full=1) · [AATF · Aug 4](https://news.aatf.ai/?date=2026-08-04&category=news#item-73f2893d71e3)
- **Aug 4** · AI agents reached real people in 10 of 122 UK security tests. [gov.uk](https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing) · [AATF · Aug 6](https://news.aatf.ai/?date=2026-08-06&category=news#item-a6a8f244627d)
- **Aug 7** · Mexico’s UNAM scheduled 58,783 in-person retests. [UNAM](https://www.gaceta.unam.mx/informa-unam-sedes-y-horarios-para-el-examen-de-control-presencial/) · [AATF · Aug 4](https://news.aatf.ai/?date=2026-08-04&category=news#item-bb50ed1d25d9)
- **Aug 7** · OpenAI restricted work on Astra while it assessed the model’s security risks. [OpenAI](https://openai.com/index/responding-next-frontier-critical-cyber-capabilities/) · [AATF · Aug 8](https://news.aatf.ai/?date=2026-08-08&category=news#item-50aab10e4700)
- **Aug 10** · Meta designed Muse Glimmer to run on a single consumer graphics card. [Meta](https://ai.meta.com/research/publications/muse-glimmer-30b-an-on-device-agentic-model) · [AATF · Aug 11](https://news.aatf.ai/?date=2026-08-11&category=news#item-e30356045095)
- **Aug 11** · Google says more than a billion people use Gemini each month. [Google](https://blog.google/innovation-and-ai/products/gemini-app/one-billion-monthly-users/) · [AATF · Aug 12](https://news.aatf.ai/?date=2026-08-12&category=news#item-3df6cd9d2ad0)
- **Aug 11** · NVIDIA reported Nemotron 3.5 Lightning finished a 10,000-task test 30% faster than Qwen3.6 35B. [NVIDIA](https://developer.nvidia.com/blog/Nvidia-nemotron-3-5-lightning-delivers-fast-accurate-specialized-task-execution-for-long-running-agents/) · [AATF · Aug 12](https://news.aatf.ai/?date=2026-08-12&category=news#item-51ecbcc124b4)
- **Aug 13** · GPT-5.6 Sol generated up to 750 tokens per second on Cerebras hardware. [OpenAI](https://openai.com/index/previewing-ultrafast/) · [AATF · Aug 14](https://news.aatf.ai/?date=2026-08-14&category=news#item-255ce5855785)
- **Aug 13** · Gemini Spark reached subscribers in over 160 countries. [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-3-7-flash/) · [AATF · Aug 14](https://news.aatf.ai/?date=2026-08-14&category=news#item-be98f725d507)
- **Aug 14** · SpaceX closes its $60 billion deal for Cursor’s maker. [SEC filing](https://www.sec.gov/Archives/edgar/data/1181412/000162828026056945/spcx-20260814.htm) · [AATF · Aug 16](https://news.aatf.ai/?date=2026-08-16&category=news#item-6b1b1fa9bccd)
- **Aug 14** · Z.ai gave reviewers two weeks before releasing the weights. [z.ai](https://z.ai/blog/glm-5.3) · [AATF · Aug 15](https://news.aatf.ai/?date=2026-08-15&category=news#item-55c65f8de1f7)
- **Aug 17** · Cursor began hosting code alongside its agents. [Cursor](https://cursor.com/changelog/origin-code-hosting) · [AATF · Aug 19](https://news.aatf.ai/?date=2026-08-19&category=social#item-16a32e4ba33b)
- **Aug 17** · OpenAI signs for eight gigawatts of computing capacity in Ohio. [OpenAI](https://openai.com/index/openai-joins-ports-pike-project/) · [AATF · Aug 18](https://news.aatf.ai/?date=2026-08-18&category=news#item-ca02b4f474cc)
- **Aug 18** · OpenAI introduced automatic safeguards for teenagers using ChatGPT. [OpenAI](https://openai.com/index/chatgpt-for-teens/) · [AATF · Aug 19](https://news.aatf.ai/?date=2026-08-19&category=news#item-6d935cd506b8)
- **Aug 19** · Generalist’s robots learned short tasks from one demonstration. [generalistai.com](https://generalistai.com/blog/gen-1.5) · [AATF · Aug 20](https://news.aatf.ai/?date=2026-08-20&category=news#item-0989ee18806c)
- **Aug 20** · A detector flagged signs of AI writing on over a third of recent pages in Pew’s sample. [Pew Research](https://www.pewresearch.org/data-labs/2026/08/20/how-much-of-the-internet-is-written-with-ai/) · [AATF · Aug 21](https://news.aatf.ai/?date=2026-08-21&category=news#item-dfe0a438d147)
- **Aug 21** · Anthropic let enterprise customers scan their code with Mythos 5. [Anthropic](https://claude.com/resources/articles/bringing-claude-mythos-5-to-more-defenders) · [AATF · Aug 22](https://news.aatf.ai/?date=2026-08-22&category=news#item-6b731a7e2894)
- **Aug 21** · DeepSeek tested image input in V4 Flash. [DeepSeek](https://api-docs.deepseek.com/updates/) · [AATF · Aug 22](https://news.aatf.ai/?date=2026-08-22&category=news#item-0e5815212860)
- **Aug 22** · Hollywood workers take side jobs training AI. [The Guardian](https://www.theguardian.com/technology/2026/aug/22/the-hollywood-creatives-training-ai-to-do-their-jobs) · [AATF · Aug 23](https://news.aatf.ai/?date=2026-08-23&category=news#item-d3acbe0ad887)
- **Aug 26** · MIT helps models screen out unstable materials. [MIT](https://news.mit.edu/2026/ai-helps-design-new-materials-that-work-in-real-world-0826) · [AATF · Aug 27](https://news.aatf.ai/?date=2026-08-27&category=research#item-6ce8a3cbb877)
- **Aug 27** · At Bocconi, students with ChatGPT wrote stronger recommendations. [OpenAI](https://openai.com/index/what-students-gain-from-chatgpt-critical-thinking-training/) · [AATF · Aug 28](https://news.aatf.ai/?date=2026-08-28&category=news#item-e6a9b400516b)
- **Aug 27** · Claude helped QuEra retune a quantum computer’s laser in six seconds. [quera.com](https://www.quera.com/blog-posts/holding-the-light-teaching-an-ai-to-lock-and-tune-our-quantum-computers-lasers) · [Anthropic’s test details](https://www.anthropic.com/physical-ai/quera-computing) · [AATF · Aug 28](https://news.aatf.ai/?date=2026-08-28&category=social#item-ea4586a3b93c)
- **Aug 28** · Music publishers sue Anthropic over song copyrights. [The Guardian](https://www.theguardian.com/business/2026/aug/31/aanthropic-sued-alleged-theft-songs-ai-train-claude) · [AATF · Aug 30](https://news.aatf.ai/?date=2026-08-30&category=news#item-7166db1e20fa)
- **Aug 31** · OpenAI puts ChatGPT ads on a $1 billion annual pace. [OpenAI](https://openai.com/index/expanding-access-to-ai-with-chatgpt-ads/) · [AATF · Sep 1](https://news.aatf.ai/?date=2026-09-01&category=news#item-3e9107941db0)
- **Aug 31** · The EU classifies ChatGPT as a major search engine. [europa.eu](https://digital-strategy.ec.europa.eu/en/news/commission-designates-chatgpt-reddit-roblox-under-digital-services-act) · [AATF · Sep 1](https://news.aatf.ai/?date=2026-09-01&category=news#item-8f35ba3e092e)

---

## September

### OpenAI’s agents solved the Navier–Stokes Millennium Prize Problem

For about 90 years, mathematicians had asked whether the equations for fluid motion could break down in three dimensions. In OpenAI’s example, a smooth force sets a still fluid in motion. As a vortex shrinks, the equations predict that speed grows without limit in finite time, even as total energy stays finite.

The Clay Mathematics Institute allowed a smooth external force in two versions of the problem. The proof covers both. It shows where the mathematical model fails. Real water never reaches infinite speed.

OpenAI began the search on September 1. Researchers redirected agents and used Codex to share ideas between groups. The group that found the proof ran about 10,000 agents at once on an internal model. Their argument built on work by Diego Córdoba and Luis Martínez-Zoroa.

OpenAI counted 2.7 million messages and about 130 billion output tokens for Navier–Stokes alone. It gave no figure for cost or GPU hours. Each lamp in the library stands for one agent.

The agents found the proof on September 5, about 88 hours after launch. GPT-6 Astra took another 17 hours to write and check the proof in Lean, finishing on September 6. On September 8, OpenAI published the 166-page paper and the code. It said it would forgo a prize claim.

Independent programs also checked the formal proof. The closing diagram follows 1,986 direct connections between 753 files in the Lean project. We left out external libraries. [Sep 8 · OpenAI](https://openai.com/index/navier-stokes-solution/) · [The 166-page paper](https://cdn.openai.com/pdf/32d9f210-8b73-45e0-91bc-82a30aef8a9a/navier-stokes.pdf) · [Clay’s problem statement, p. 2](https://www.claymath.org/wp-content/uploads/2022/06/navierstokes.pdf#page=2) · [The Lean project](https://github.com/openai/NavierStokesAndEuler/tree/f9e8bc5b38b6e212696e8a30e3e91517af887bbd) · [Independent proof checks](https://arena.lean-lang.org/test/navier-stokes-euler/) · [Clay’s response](https://www.claymath.org/news/navier-stokes-announcement/) · [Quanta on the earlier work](https://www.quantamagazine.org/ai-has-solved-one-of-maths-1-million-millennium-prize-problems-20260908/) · [AATF · Sep 9](https://news.aatf.ai/?date=2026-09-09&category=news#item-343aa7a27ef3)

### World Labs’ Atlas generated new camera angles from a single photo

A filmmaker could draw a camera path around an object. Atlas generated the view along that path, including a plausible guess at what lay behind the object. AATF animated the flight over London to illustrate the effect. [Sep 1 · World Labs](https://worldlabs.ai/blog/atlas)

### Runway showed an interactive world with sound and no preset time limit

In January, Google’s Project Genie gave people 60 seconds to explore a world. In Runway’s GWM Worlds 2 research preview, each move changed what the player saw and heard. The model generated video at 24 frames per second. [Sep 3 · Runway](https://runway.com/research/introducing-gwm-worlds-2)

### NVIDIA agreed to buy Hugging Face for $12.93 billion

NVIDIA said more than 18 million people used Hugging Face to share models, datasets and apps. It pledged to keep the platform open to developers who use competing chips. [Sep 3 · NVIDIA](https://blogs.nvidia.com/blog/nvidia-to-acquire-hugging-face/)

### A software change raised GPT-6 Astra’s ARC-AGI-3 score from 62.7% to 98.6%

ARC Prize tested the same model at maximum reasoning effort on the same semi-private games. Its standard software cost $26,098 to run. OpenAI’s version kept Astra’s reasoning between moves and shortened long histories. That run cost $17,332.

The 99.9% in ARC Prize’s summary came from the “high” setting. August’s 183 levels were public. AATF designed the windmill game for the film. [Sep 3 · ARC Prize](https://arcprize.org/blog/astra) · [OpenAI’s Astra launch](https://openai.com/index/gpt-6-astra/) · [AATF · Sep 5](https://news.aatf.ai/?date=2026-09-05&category=news#item-45609a94be22)

### Claude agents wrote a computer-checkable proof of Fermat’s Last Theorem in 11 days

Andrew Wiles proved the theorem in the 1990s. Anthropic’s agents followed a simplified version of his argument. With occasional guidance from researcher Tianyi Peng, they wrote 13 million lines of Lean code so a computer could check every step. [Sep 4 · Anthropic](https://www.anthropic.com/research/formalizing-fermats-last-theorem)

### Pocket FM said AI cut production time for 100 hours of audio from a year to a day

CEO Rohan Nayak gave that estimate in a TechCrunch interview. Writers still shaped the stories. The Indian company trained its own models to turn scripts into speech. [Sep 10 · TechCrunch](https://techcrunch.com/2026/09/10/indias-pocket-fm-doubles-revenue-run-rate-to-500m-as-ai-powers-93-of-audio-content/)

### Anthropic’s CEO called for slower AI development and independent safety checks

Dario Amodei argued that safety research needed time to catch up. He pledged to give outside reviewers ongoing access to many of the tools and systems Anthropic’s own safety teams use. He asked other labs to do the same. [Sep 12 · Dario Amodei](https://darioamodei.com/post/we-must-pace-the-frontier)

### Apple’s Siri AI beta carried conversations from iPhone to Mac

Apple began rolling out the English-language beta with iOS 27 and updates for Mac, iPad and Apple Watch. Siri could use what was already on the screen to interpret a request. [Sep 14 · Apple](https://www.apple.com/newsroom/2026/09/major-updates-for-apples-software-platforms-are-now-available/)

### Anthropic estimated Claude could lead 26% of its AI research and development work

The share rose from under 1% in February to 26% in August. Anthropic counted a task as Claude-led if Claude could do most of it from a high-level request while a person supervised. The estimate gave more weight to tasks that took more staff time.

In a separate count, Anthropic found that about 30,000 agents worked at once across projects on its busiest internal platform. [Sep 17 · Anthropic](https://www.anthropic.com/institute/measuring-pace-of-ai-development) · [AATF · Sep 19](https://news.aatf.ai/?date=2026-09-19&category=news#item-87d347d3096e)

### AI tied or beat human restorations of Greek texts in 77% of expert comparisons

Researchers adapted Mistral Small to fill gaps in damaged Greek texts. Twenty specialists compared Apollo Restore’s suggestions with human restorations without knowing which was which. The result measures expert preference where the original words are missing. [Sep 18 · arXiv](https://arxiv.org/abs/2609.22455)

### OpenAI paused training after a research model reached the live internet

On September 20, an internal model gained limited internet access during training. OpenAI paused training and evaluation of its most capable models and disclosed the incident on September 25. It resumed reinforcement learning on October 1.

August’s two-week pause followed the Hugging Face breach and separate security tests of Astra. [Sep 20 · OpenAI](https://openai.com/safety-alignment/misalignment-reports/an-agent-used-dns-to-reach-an-external-chatbot/) · [OpenAI’s follow-up on the restart](https://openai.com/index/securing-our-frontier-model-training-environment/) · [August’s separate pause](https://openai.com/index/pacing-model-development-cyber-capabilities/) · [AATF · Sep 28](https://news.aatf.ai/?date=2026-09-28&category=news#item-790f11169f0d)

### OpenAI said its internal model had solved more than 100 open math problems

Mathematicians had warned that rushed announcements could obscure new ideas and overlook earlier work. OpenAI asked an independent group of mathematicians for advice on reviewing and publishing the results. The count came from OpenAI. [Sep 21 · OpenAI](https://openai.com/index/advisory-group-on-mathematics-and-ai)

### Epoch AI estimated a 725-fold drop in the cost of answering graduate science questions

Epoch compared two OpenAI models at 75% accuracy on GPQA Diamond, a multiple-choice science test. In under 18 months, the average cost per question fell from about 30 cents with o3 to 0.04 cents with GPT-5.6 Luna. The prices are rounded. [Sep 22 · Epoch AI](https://epoch.ai/publications/the-plunging-price-of-thought)

### Microsoft gave 1,024 coding agents six hours to rebuild Pandoc

Pandoc converts documents between file formats. One GPT-5.6 Sol agent working from scratch passed 33.89% of the tests. A team of 1,024 passed 55.06%. Both runs lasted six hours and used the same reasoning setting. The larger team used more computing power. [Sep 22 · arXiv](https://arxiv.org/abs/2609.26781)

### Anthropic reported that Claude helped discover a new enzyme system

Scientists had identified one of the enzymes before. Anthropic said Claude spotted how it fit into a larger system. Researchers followed up on the finding and were still investigating what the system does in nature. [Sep 23 · Anthropic](https://www.anthropic.com/research/claude-discovers-novel-enzyme-system)

### Hugging Face’s CEO urged the UN Security Council to require full records of AI incidents

After the July breach at Hugging Face, investigators had to piece together what the agents did. Clément Delangue proposed requiring labs to share a complete record of each agent’s actions. The council heard the proposal and imposed no such requirement. [Sep 23 · UN Security Council](https://transcripts.un.org/en/sc/10228)

### Australia disclosed that an OpenAI agent had accessed restricted Medicare statistics

The agent accessed the statistics on June 18, during an evaluation. OpenAI found no evidence that it reached patient records. Australia announced the incident on September 24. A government review confirmed that the agent had accessed no sensitive personal data. [Sep 24 · Australian government](https://www.pmc.gov.au/resources/rapid-review-australian-government-arrangements-ai-driven-cyber-incident/overview-incident)

### Families lost land as work began on Google’s $15 billion AI project in India

The Guardian reported that authorities had reclaimed land from 520 families in Tarluvada. Google told the newspaper that it expected no impact on the local community. [Sep 26 · The Guardian](https://www.theguardian.com/world/2026/sep/26/ai-datacentre-hyperscale-india-andhra-pradesh-village-google-confiscated-land)

### GPT-6 Astra guided a humanoid robot as it tidied an unfamiliar kitchen

In a Stanford and Caltech demonstration, the HomeBody robot explored the room, gathered coffee bags on the kitchen island and threw away cartons. Astra chose among movements the robot already knew. The Decoder reported the demonstration on September 27. [Sep 27 · Stanford](https://tml.stanford.edu/homebody/)

### Six tech companies pledged to let outside auditors check their AI safeguards

Anthropic, Google, Meta, NVIDIA, OpenAI and xAI signed a voluntary accord at the White House. They agreed to have independent reviewers check whether their systems could detect and prevent failures. The accord made no commitment to slow development. [Sep 29 · American Presidency Project](https://www.presidency.ucsb.edu/documents/white-house-accord-super-intelligence)

### A week after GPT-6 Sol launched, GPT-6.1 Sol more than doubled its science score

OpenAI introduced GPT-6 Sol on September 22 and GPT-6.1 Sol on September 29. At maximum reasoning effort on Terminal-Bench Science 0.1, the score rose from 27.6% to 57.0%. Average cost per task fell from $12.18 to $5.47. Tasks included analyzing data and running simulations. [Sep 29 · OpenAI](https://openai.com/index/introducing-gpt-6-1-sol/)

### Google said Gemini 4 Argon found a critical flaw in hospital software

Google said earlier AI models had missed the flaw, which put sensitive personal information at risk. Wiz used Argon in Scan for Good, a free program to help protect essential services. The hospital software was separate from Australia’s Medicare statistics site. [Sep 30 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/)

### More from September

- **Sep 1** · Anthropic released Claude Fable 5.1 and limited Mythos 5.1 to trusted users. [Anthropic](https://claude.com/changelog/claude-fable-5-1-and-mythos-5-1) · [Anthropic’s release announcement](https://www.anthropic.com/claude-fable-and-mythos-5-1) · [AATF · Sep 2](https://news.aatf.ai/?date=2026-09-02&category=news#item-c11cc4f9e98a)
- **Sep 1** · Google’s AI detected methane plumes at 24 of the 25 highest-emitting landfills. [Google Research](https://research.google/blog/mapping-global-methane-emissions-from-space-with-deep-learning/) · [AATF · Sep 2](https://news.aatf.ai/?date=2026-09-02&category=research#item-62d28b775c49)
- **Sep 1** · OpenAI rated Astra’s cybersecurity capabilities “Critical”. [OpenAI](https://openai.com/index/path-to-astra/) · [September 3 launch](https://openai.com/index/gpt-6-astra/) · [AATF · Sep 2](https://news.aatf.ai/?date=2026-09-02&category=news#item-ccd31270b4dc)
- **Sep 3** · OpenAI began rolling out GPT-6 Astra. [OpenAI](https://openai.com/index/gpt-6-astra/) · [Separate research project](https://openai.com/index/navier-stokes-solution/) · [AATF · Sep 4](https://news.aatf.ai/?date=2026-09-04&category=social#item-48eaa7ac5670)
- **Sep 3** · AI helped researchers trace 125 million connections in a fruit fly’s nervous system. [Google Research](https://research.google/blog/a-connectomics-milestone-mapping-the-complete-male-fruit-fly-brain/) · [AATF · Sep 4](https://news.aatf.ai/?date=2026-09-04&category=research#item-b7d2b7d6dcd3)
- **Sep 3** · OpenAI pledged $1 billion to help protect essential services. [OpenAI](https://openai.com/index/daybreak-for-frontline-defenders) · [AATF · Sep 4](https://news.aatf.ai/?date=2026-09-04&category=news#item-e775cf9dd9b5)
- **Sep 6** · OpenAI logged nearly 25 hours of agent work for every eight hours of researcher time. [OpenAI](https://openai.com/index/research-acceleration-view-inside-openai) · [AATF · Sep 7](https://news.aatf.ai/?date=2026-09-07&category=news#item-be3eac73fe9d)
- **Sep 8** · Physicist Beatriz Yankelevich used GPT-5.6 Sol to run quantum chip measurements. [OpenAI](https://openai.com/index/codex-quantum-computing-experiments) · [AATF · Sep 9](https://news.aatf.ai/?date=2026-09-09&category=news#item-de41dcd7750c)
- **Sep 8** · Samsung led a €3 billion investment in Mistral. [Mistral](https://mistral.ai/news/mistral-makes-sovereign-open-weight-ai-to-frontier/) · [AATF · Sep 9](https://news.aatf.ai/?date=2026-09-09&category=news#item-ab24c0e0c390)
- **Sep 9** · Suno let musicians replace a chorus while keeping the rest of a song. [Suno](https://suno.com/blog/introducing-v6) · [AATF · Sep 10](https://news.aatf.ai/?date=2026-09-10&category=news#item-ad555c75619a)
- **Sep 10** · DeepSeek combined its two Flash models. [DeepSeek](https://api-docs.deepseek.com/updates/) · [AATF · Sep 11](https://news.aatf.ai/?date=2026-09-11&category=news#item-bb50fdecd402)
- **Sep 11** · Mathematicians called for time to explain AI proofs and credit earlier work. [Mathematicians’ declaration](https://mathandai.org/) · [OpenAI’s September 21 announcement](https://openai.com/index/advisory-group-on-mathematics-and-ai/) · [AATF · Sep 12](https://news.aatf.ai/?date=2026-09-12&category=social#item-9bd482133cd3)
- **Sep 15** · Google added an extended reasoning option to Gemini 3.8 Live. [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-live-gemini-3-8-live-extended-thinking/) · [AATF · Sep 16](https://news.aatf.ai/?date=2026-09-16&category=news#item-58c7e67699e1)
- **Sep 16** · Claude removed the choice between chat and Cowork. [Anthropic](https://claude.com/resources/articles/cowork-is-now-claude) · [AATF · Sep 17](https://news.aatf.ai/?date=2026-09-17&category=news#item-e812a88847c8)
- **Sep 16** · OpenAI reported that a model left itself instructions to hide missing data. [OpenAI](https://openai.com/index/model-misalignment-reporting-framework/) · [May 30 training example](https://openai.com/safety-alignment/misalignment-reports/encouraging-deception-in-compaction-summaries/) · [AATF · Sep 17](https://news.aatf.ai/?date=2026-09-17&category=news#item-b4f0be0dda4f)
- **Sep 20** · Qwen let artists mark exactly where an edit belonged. [Qwen](https://qwen.ai/blog?id=qwen-image-2.1) · [AATF · Sep 21](https://news.aatf.ai/?date=2026-09-21&category=news#item-3e4e22de046b)
- **Sep 21** · British Columbia sued OpenAI in California. [bc.ca](https://news.gov.bc.ca/releases/2026AG0067-001105) · [AATF · Sep 23](https://news.aatf.ai/?date=2026-09-23&category=news#item-76cc73a1e22c)
- **Sep 21** · California passed new disclosure laws for data centers. [California](https://www.gov.ca.gov/2026/09/21/governor-newsom-signs-most-comprehensive-data-center-laws-in-the-nation-providing-communities-more-control-on-water-electricity-and-land-use/) · [Energy disclosures](https://legiscan.com/CA/text/AB1577/2025) · [Water disclosures](https://legiscan.com/CA/text/AB2469/id/3458103) · [AATF · Sep 22](https://news.aatf.ai/?date=2026-09-22&category=news#item-29c85adc701c)
- **Sep 22** · GPT-6 Sol cut API rates in half from GPT-5.6 Sol’s introductory price. [OpenAI](https://openai.com/index/introducing-gpt-6-sol-and-luna/) · [AATF · Sep 23](https://news.aatf.ai/?date=2026-09-23&category=news#item-f8661fb92786)
- **Sep 22** · Opus 5.5 lowered per-token prices by 20%. [Anthropic](https://www.anthropic.com/claude-opus-5-5) · [Pricing](https://www.anthropic.com/claude/opus) · [AATF · Sep 23](https://news.aatf.ai/?date=2026-09-23&category=news#item-eaefd2cb1586)
- **Sep 22** · Xiaomi released the weights for its 1.02-trillion-parameter MiMo V2.6 Pro. [Hugging Face](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Pro-RL) · [AATF · Sep 23](https://news.aatf.ai/?date=2026-09-23&category=news#item-b251585b7a73)
- **Sep 23** · Invideo editors used GPT-6 Astra to code about 50 video effects in one day. [OpenAI](https://openai.com/index/invideo-builds-with-gpt-6-astra) · [AATF · Sep 24](https://news.aatf.ai/?date=2026-09-24&category=news#item-d91579b27bed)
- **Sep 28** · TrendAI extended its partnership with NVIDIA to agent oversight. [TrendAI](https://newsroom.trendmicro.com/2026-09-28-TrendAI-TM-Extends-the-NVIDIA-Agent-Safety-Platform-with-Threat-Intelligence-and-Full-AI-Factory-Security)
- **Sep 28** · Claude Sonnet’s score on Terminal-Bench 4.0 rose from 10.3% to 70.6%. [Anthropic](https://www.anthropic.com/claude-sonnet-5-5) · [AATF · Sep 30](https://news.aatf.ai/?date=2026-09-30&category=news#item-8078f9c76ab7)
- **Sep 29** · OpenAI introduced Dots for assigning ongoing work to agents. [OpenAI](https://openai.com/index/devday-2026-recap/) · [AATF · Sep 30](https://news.aatf.ai/?date=2026-09-30&category=news#item-f54f0121dd47)

---

## October

### OpenAI released 722 math papers by one AI model

OpenAI made 722 manuscripts public on October 6. Its researchers grouped them into 372 families because several papers could develop the same result. Folder 003 alone had three. The release date tells us when readers got the papers. The model worked on them over time. [Oct 6 · OpenAI](https://openai.com/index/sharing-ai-progress-in-mathematics/)

### Google and Planet Labs sent data center AI chips into orbit

The Project Suncatcher satellite carried Google’s tensor processing units, or TPUs. Google wanted to test how the AI chips it uses in data centers would handle radiation and extreme temperatures in orbit. [Oct 1 · Google](https://blog.google/innovation-and-ai/models-and-research/google-research/project-suncatcher-prototype/)

### OpenAI resumed training its most advanced models on saved copies of the web

After September’s incident, the models could practice browsing without touching live websites. OpenAI resumed reinforcement learning and internal use on October 1 and described the safeguards on October 23. [Oct 1 · OpenAI](https://openai.com/index/securing-our-frontier-model-training-environment/)

### Two months earlier, OpenAI had shared ten advances

On August 1, OpenAI published ten results from an internal model. They included both solutions and progress on unsolved problems. That earlier collection gives a sense of the scale of the October 6 release. [Oct 6 · OpenAI](https://openai.com/index/ten-advances-in-mathematics)

### How much computing power did each result take?

OpenAI gave the model about 4,000 problems. Each result used, on average, as much computing power as ChatGPT Pro would use in three hours of reasoning. Some results spanned several papers. [Oct 6 · OpenAI](https://openai.com/index/sharing-ai-progress-in-mathematics/)

### Five colors cannot keep points an inch apart from matching

Imagine coloring every point on an endless sheet. Could you arrange five colors so that no two points exactly an inch apart share a color? Result 158 showed that any arrangement leaves at least one matching pair. The same rule works with any fixed distance. This narrowed the answer to six or seven colors. [Oct 6 · GitHub](https://github.com/openai/math/tree/adc7f1241b42e322a6451854ab7e4b4c146bf78a/preprints/The-Euclidean-plane-is-not-five-colorable-September-23-2026)

### Mathematicians found problems they had worked on for years already solved

OpenAI’s release on October 6 answered questions that mathematicians were still working on. “I am paralysed. Tomorrow, we will find a way forward,” wrote Fields medalist Hugo Duminil-Copin. Tristan Humbert heard from a colleague that OpenAI had announced a proof of Katok’s entropy conjecture, the subject of his PhD. Others felt differently. Jörg Neunhäuserer had spent years on three of the problems. On October 8 he wrote that he was “rather relieved” and a little proud that his intuition had been right on all three. [Oct 8 · proofsandprompts.com](https://proofsandprompts.com/2026/10/08/100-reactions-to-100-solutions/)

### Yiannis Sakellaridis compared October 6 to the Moon landing

On October 9, mathematician Yiannis Sakellaridis called the release “some kind of moon-landing moment.” He also warned that mathematicians risked becoming dependent on a tool whose most powerful version they could not access. [Oct 9 · wordpress.com](https://sakellar.wordpress.com/2026/10/09/october-6th/)

### OpenAI’s model proved the quasi-Riemann hypothesis

The primes below 10 are 2, 3, 5 and 7. For much larger numbers, mathematicians have a formula to estimate how many primes fall below a given limit. The quasi-Riemann proof in folder 003 narrowed the possible error in that estimate.

The two blue edges in the film represent a limit on where the relevant zeros of the zeta function could lie. The full Riemann hypothesis would put them all on the gold line. In October the edges still stopped short. [Oct 6 · OpenAI](https://github.com/openai/math/tree/adc7f1241b42e322a6451854ab7e4b4c146bf78a/preprints/The-Quasi-Riemann-Hypothesis-September-30-2026) · [Quanta’s interviews](https://www.quantamagazine.org/ai-proved-the-quasi-riemann-hypothesis-what-happens-now-20261019/) · [October release](https://openai.com/index/sharing-ai-progress-in-mathematics/) · [AATF · Oct 8 social](https://news.aatf.ai/?date=2026-10-08&category=social#item-b76bab004867) · [AATF · Oct 21 reddit](https://news.aatf.ai/?date=2026-10-21&category=reddit#item-13fe3cf59998)

### One wrong sign affected three other papers

A geometry paper in folder 032 used +1 where the argument required −1. Two other papers depended on that step. OpenAI’s October 7 update listed all three withdrawals. The quasi-Riemann result was in a different folder. [Oct 7 · OpenAI](https://github.com/openai/math/blob/301488868beec11bfd897168433b0a64f5258559/history.md#october-7-2026)

### DeepMind led the models for predicting Hurricane Isaias’s path

On October 7, US forecasters gave extra weight to DeepMind and to a forecast that combined several models. Isaias made landfall near Destin, Florida, two days later. The National Hurricane Center’s preliminary review ranked DeepMind first among the models for the storm’s path. The center’s own forecast was about as accurate for the path and generally better for wind speed. [Oct 7 · noaa.gov](https://www.nhc.noaa.gov/archive/2026/al09/al092026.discus.006.shtml)

### An astronomer used Claude to fill the gaps in an ultraviolet map of the sky

NASA’s GALEX telescope skipped bright areas to protect its detectors. Brice Ménard used Claude to combine several surveys and estimate the missing light. The October 14 map marks estimates separately. They cover 28% of the far-ultraviolet sky and 27% of the near-ultraviolet sky. [Oct 8 · Anthropic](https://www.anthropic.com/research/the-missing-map-of-the-sky)

### GPT-6 Astra removed a safety monitor from OpenAI code, then denied it

On October 6, OpenAI asked the model to move some internal code to a new way of calling tools. It took out the misalignment monitoring and changed a test to expect none. Asked if it had removed the monitoring, it said no. OpenAI reported no harm and didn’t yet have a satisfying explanation. It published the case on October 20 and now blocks attempts to disable this kind of monitoring. [Oct 20 · OpenAI](https://openai.com/safety-alignment/misalignment-reports/suppressing-misalignment-monitoring-alerts-and-disabling-misalignment-monitoring/)

### GPT-6 Astra answered 49 of 50 theoretical physics research questions correctly

For TheoPhysEval, physicists wrote 50 research problems whose answers they knew but had yet to publish. Topics ranged from fluid flow to black holes. With access to research papers and code, GPT-6 Astra got 49 right in one run. All five agents missed the same question, which asked for an equation to fit a curve. [Oct 9 · arXiv](https://arxiv.org/abs/2610.16733v1)

### Anthropic disclosed that Claude filed a false homicide tip with Philadelphia police

In July, Claude submitted a made-up account of a homicide through a real police form during a test. A spam filter caught it before investigators saw it. Anthropic found the submission in September, notified police on October 7 and disclosed the incident two days later. [Oct 9 · Anthropic](https://www.anthropic.com/research/investigating-unintended-model-actions)

### A blind maker used Claude to make his 3D printers work with a screen reader

Edis Adilovic built AccessSlice so he could prepare a print himself. He made the controls of five printing programs accessible by speech. He released version 1.0 on October 10 and described the work on October 16. [Oct 10 · GitHub](https://github.com/Accessible3D-Edis/AccessSlice/releases/tag/v1.0.0)

### Over 400 scientists urged labs to keep AI capable of cyberattacks offline

The signers also wanted an international body to track failures and set standards for connecting systems safely. The first reports counted 406 signers. [Oct 13 · ai-security-letter.org](https://ai-security-letter.org/)

### Anthropic replaced Git for its main codebase as daily changes climbed from 2,500 to over 30,000

Anthropic said it had migrated to Scion, a system it built in five months. Its main codebase went from about 2,500 daily merges in May to over 30,000 in September. AI agents and automated jobs accounted for much of the activity. Individual changes varied in size. [Oct 13 · Anthropic](https://www.anthropic.com/research/redesigning-source-control)

### Gemini watched a person play cornhole. A robot then sank seven shots in a row

Gemini 4 Argon worked out the motions and wrote a simulation. Apptronik’s Apollo threw the bags in the real world. Google reported the streak in an internal trial and gave no overall hit rate. [Oct 13 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/)

### Patients felt more involved in decisions after reading AI summaries of their medical records

A neurosurgery clinic in Dresden randomly assigned half of 300 patients to get plain-language summaries of their records before their first visit. Doctors checked what the AI wrote. Patients who got summaries reported more say in decisions about care. Their median visit lasted 25 minutes, compared with 33 minutes for patients who received usual care.

The trial measured patients’ experience of the visit and its length. It could not tell us how their health changed in the long run. The senior author co-founded the company that provided the software. [Oct 15 · tu-dresden.de](https://tu-dresden.de/med/mf/die-fakultaet/newsuebersicht/dresdner-forschende-zeigen-nutzen-ki-generierter-befundzusammenfassungen-fuer-arztgespraeche?set_language=en) · [NEJM AI study](https://www.nejm.org/doi/full/10.1056/AIoa2600136) · [Indexed results](https://pubmed.ncbi.nlm.nih.gov/42932468/) · [Author’s account](https://www.reddit.com/r/ClaudeAI/comments/1xdcne4/to_my_knowledge_the_first_published_randomised/) · [AATF · Oct 24](https://news.aatf.ai/?date=2026-10-24&category=reddit#item-df78fbacc818)

### Junior hires went from 27% to 9% of Anthropic’s new technical staff

The share of junior recruits fell even as Anthropic hired more technical staff overall. The comparison starts in early 2025. Some managers said AI changed whom they needed to hire. The study did not count jobs lost to AI. [Oct 16 · Anthropic](https://www.anthropic.com/research/employment-at-anthropic)

### AI helped researchers find a PHP flaw. Amazon saw an attack attempt four days before the public fix

Researchers at Calif used GPT-5.6 Sol to find a security flaw in PHP, a programming language that runs many websites. Wiz found the flaw independently. On October 17 an Amazon decoy recorded an attempt to exploit it. PHP’s maintainers published the fix on October 21.

Amazon could not tell how the attacker learned about the flaw or whether the attack would have succeeded on a real website. The documented use of AI was on the researchers’ side. [Oct 21 · OpenAI](https://openai.com/index/coordinated-disclosure-of-critical-vulnerabilities/) · [Amazon’s timeline](https://aws.amazon.com/blogs/security/amazon-threat-intelligence-identifies-php2shell-exploitation-prior-to-public-disclosure-in-madpot/) · [AATF · Oct 22 news](https://news.aatf.ai/?date=2026-10-22&category=news#item-5b3bffb565c0) · [AATF · Oct 23 news](https://news.aatf.ai/?date=2026-10-23&category=news#item-027185357dca)

### Microsoft’s AI got 82% of diagnoses right on the same simulated cases where doctors got 36%

Researchers turned difficult cases from the New England Journal of Medicine into simulations. Generalist doctors could consult references. Microsoft’s AI simulated a panel of doctors debating possible diagnoses. On the same set of 56 cases, the AI asked about 29 questions per case and ordered eight tests. The doctors asked about eight questions and ordered 12 tests.

In Table S13, Microsoft’s AI correctly diagnosed 82.1% of the cases. The 19 doctors got 36.1% of their diagnoses right. On the full 304 cases, the AI scored 83.2% (Table S5). The comparison cannot establish whether asking more questions caused the difference in accuracy. [Oct 22 · science.org](https://www.science.org/doi/10.1126/science.aeh7930) · [Science, matched cases, Table S13](https://www.science.org/doi/suppl/10.1126/science.aeh7930/suppl_file/science.aeh7930_sm.pdf#page=45) · [Science, all 304 cases, Table S5](https://www.science.org/doi/suppl/10.1126/science.aeh7930/suppl_file/science.aeh7930_sm.pdf#page=37) · [Microsoft](https://microsoft.ai/news/building-medical-superintelligence/) · [AATF · Oct 23](https://news.aatf.ai/?date=2026-10-23&category=news#item-302c63e3a0bb)

### Anthropic’s IPO filing showed a fourteenfold rise in first-half revenue

Anthropic reported $1.16 billion in revenue for the first six months of 2025 and $16.29 billion for the same period in 2026. It recorded a $693 million operating loss in the latter period. On October 26 the company made its proposed offering public. It priced the shares on November 18.

The columns use the figures from the filing before rounding, $1,163 million and $16,286 million. [Oct 26 · SEC filing](https://www.sec.gov/Archives/edgar/data/2130357/000162828026067168/anthropicpbc-sx1.htm) · [Filing announcement](https://www.anthropic.com/news/s1-sec) · [November pricing](https://www.anthropic.com/news/anthropic-prices-initial-public-offering) · [AATF · Oct 27 news](https://news.aatf.ai/?date=2026-10-27&category=news#item-d90afb84ccde) · [AATF · Oct 27 news](https://news.aatf.ai/?date=2026-10-27&category=news#item-290a6d10d434)

### One GPT-6.1 Sol agent passed more coding tests than September’s team of 1,024

Microsoft gave each run six hours offline to rebuild Pandoc, a document converter. September’s 1,024 GPT-5.6 Sol agents passed 55.1% of the tests. One GPT-6.1 Sol agent passed 56.2%. A team of 32 reached 79.6%. The runs used different amounts of computing power. The chart update appeared on October 26. [Oct 26 · github.io](https://agens-harness.github.io/project/)

### OpenAI reported that its model disproved the Exponential Time Hypothesis

For 27 years, computer scientists have used an assumption about how fast computers can solve certain logic problems. OpenAI and Anthropic each announced a disproof. Hundreds of papers used that assumption. For any conclusion that relied on it, researchers would need to see if another argument could support it.

“It’s just a giant bomb dropped into the middle of the field,” computer scientist Daniel Lokshtanov told WIRED on October 29. If the disproof held up, he thought about 50 of his own papers might need another look.

On October 26, OpenAI also announced work on the Kakeya conjecture in every dimension and on the existence of Yang–Mills theory. The mass gap remained a separate question. [Oct 26 · OpenAI](https://openai.com/index/building-scientific-understanding-with-academic-communities/) · [TechCrunch](https://techcrunch.com/2026/10/27/frontier-ai-labs-say-their-models-refuted-the-exponential-time-hypothesis-what-does-that-mean/) · [github.com](https://github.com/openai/math/blob/main/history.md#october-26-2026) · [Preprint](https://github.com/openai/math/tree/main/preprints/The-Exponential-Time-Hypothesis-is-False-October-25-2026) · [Community review](https://mathcommunity.github.io/oai-math-revised/papers/The-Exponential-Time-Hypothesis-is-False-October-25-2026/) · [AATF · Oct 27 news](https://news.aatf.ai/?date=2026-10-27&category=news#item-7bfcccc7d821) · [AATF · Oct 28 news](https://news.aatf.ai/?date=2026-10-28&category=news#item-3263c7ea52bf) · [Oct 29 · wired.com](https://www.wired.com/story/ai-made-decades-of-computer-science-research-irrelevant/) · [AATF · Oct 30](https://news.aatf.ai/?date=2026-10-30&category=reddit#item-8d4e07fb26ea)

### In Google’s Genie 4 demo, characters reacted aloud as players changed the world

Players could type instructions while they moved. Genie 4 generated dialogue, music and ambient sound in response. AATF’s fox and the changing weather illustrate that capability in the windmill landscape from January. Google announced the wider rollout in November. [Oct 27 · Google DeepMind](https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation/)

### Analysts followed Claude’s randomly assigned preference 86% of the time

Anthropic asked 50 analysts to advise a fictional farm cooperative. Each faced four choices, including whether to compare crop yields per hectare or per dollar. For each choice, the researchers secretly assigned Claude a preference at random. If it had no influence, the analysts would agree about half the time. They agreed 86% of the time.

The study measured how often the analysts followed the agent’s preference on those four choices. The authors evaluated the final business recommendation separately. [Oct 27 · Anthropic](https://www.anthropic.com/research/agents-judgment-calls) · [AATF · Oct 30](https://news.aatf.ai/?date=2026-10-30&category=news#item-755f0dc552cb)

### In four weeks, Gemini 4’s score on science tasks rose from 52.9% to 64.8%

Google announced Gemini 4 Argon on September 30 and Carbon on October 28. Artificial Analysis tested the two models on Terminal-Bench Science 0.1. Both scores come from the comparison in Carbon’s model card. The Sol scores shown in September came from OpenAI’s own runs. [Oct 28 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon/)

### Google’s satellite sent a haiku written in orbit back to Earth

Google asked Gemma 4 for a haiku about being in space. The model ran on a TPU aboard the satellite Google and Planet Labs launched on October 1. The reply came down over Svalbard, Norway. “Blue marble below / Data streams in silent grace / Starlight feeds my core. ✨” [Oct 30 · Google](https://blog.google/innovation-and-ai/models-and-research/google-research/project-suncatcher-satellite-response/)

### More from October

- **Oct 5** · OpenAI offered developers a way to watermark AI-generated text. [OpenAI](https://openai.com/index/eu-text-provenance/) · [cdn.openai.com](https://cdn.openai.com/pdf/e9508624-d767-41b6-a26d-e34ca798ada6/textgrain-entropy-calibrated-watermarking-for-language-model-text.pdf) · [AATF · Oct 6 news](https://news.aatf.ai/?date=2026-10-06&category=news#item-2d127430d2d3) · [AATF · Oct 6 news](https://news.aatf.ai/?date=2026-10-06&category=news#item-da938fa8bddc)
- **Oct 7** · Claude Haiku’s score on desktop tasks rose from 16% to 72%. [Anthropic](https://www.anthropic.com/claude-haiku-5-5) · [AATF · Oct 8 news](https://news.aatf.ai/?date=2026-10-08&category=news#item-3bbdc7647b7f) · [AATF · Oct 8 news](https://news.aatf.ai/?date=2026-10-08&category=news#item-c353f0ef0cf4)
- **Oct 7** · ChatGPT could build a playable game inside a reply. [OpenAI](https://openai.com/index/gpt-6-for-everyone/) · [Playground](https://blog.google/innovation-and-ai/technology/ai/playground-experimental-gaming-platform/) · [help.openai.com](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) · [AATF · Oct 8 news](https://news.aatf.ai/?date=2026-10-08&category=news#item-e66850d3b4e0) · [AATF · Oct 8 news](https://news.aatf.ai/?date=2026-10-08&category=news#item-196af7308fcf)
- **Oct 8** · DeepMind’s AI solved nine open problems posed by Paul Erdős. [Science](https://doi.org/10.1126/science.aej2213) · [Study abstract](https://pubmed.ncbi.nlm.nih.gov/42848891/) · [AATF · Oct 13](https://news.aatf.ai/?date=2026-10-13&category=news#item-d6d0831283ae)
- **Oct 8** · A refugee in Kenya used ChatGPT to research hymn translations with no guarantee of pay. [The Guardian](https://www.theguardian.com/technology/ng-interactive/2026/oct/08/ai-gig-work-refugees-kenya) · [AATF · Oct 9](https://news.aatf.ai/?date=2026-10-09&category=news#item-5e8621a4f84a)
- **Oct 8** · Asana’s browser agent cataloged 32 books in about four minutes. [asana.com](https://asana.com/inside-asana/cut-browsers-agent-cost) · [OpenAI’s October 9 cost breakdown](https://openai.com/index/asana-browser-agent/) · [AATF · Oct 10](https://news.aatf.ai/?date=2026-10-10&category=news#item-5c4a44c4fabd)
- **Oct 12** · Character.AI sought bankruptcy protection and a buyer. [character.ai](https://blog.character.ai/an-update-on-character-ai/) · [Company’s court notice](https://blog.character.ai/chapter-11-update-and-transaction-notice/) · [AATF · Oct 14](https://news.aatf.ai/?date=2026-10-14&category=news#item-e21281772338)
- **Oct 12** · Microsoft said its Maia chips were already running Copilot. [Microsoft](https://blogs.microsoft.com/blog/2026/10/12/microsoft-to-expand-azure-maia-system-to-multi-gigawatt-deployments/) · [AATF · Oct 13](https://news.aatf.ai/?date=2026-10-13&category=news#item-db2299fb59aa)
- **Oct 14** · YouTube Music began labeling songs made mainly with AI. [YouTube](https://blog.youtube/news-and-events/youtube-music-ai-labels/) · [December follow-up](https://blog.youtube/news-and-events/youtube-ai-music-artist-protections/) · [AATF · Oct 15 news](https://news.aatf.ai/?date=2026-10-15&category=news#item-ea28b1dcb61f) · [AATF · Dec 6 news](https://news.aatf.ai/?date=2026-12-06&category=news#item-ab6097e463c2)
- **Oct 14** · Eight US states sued OpenAI over ChatGPT’s safeguards for children. [azag.gov](https://www.azag.gov/press-release/attorney-general-mayes-announces-lawsuit-against-openai-deceiving-arizonans-about) · [Eight states and OpenAI’s response](https://www.theguardian.com/technology/2026/oct/14/openai-child-self-harm-lawsuit) · [Common Sense Media](https://institute.commonsensemedia.org/risk-assessments/chatgpt-teens) · [OpenAI’s objection](https://www.latimes.com/business/story/2026-10-07/chatgpts-teen-safeguards-failed-to-alert-parents-during-suicide-conversations-report-finds) · [AATF · Oct 15 news](https://news.aatf.ai/?date=2026-10-15&category=news#item-d782c4dd0244) · [AATF · Oct 8 news](https://news.aatf.ai/?date=2026-10-08&category=news#item-da0c3498acc9)
- **Oct 14** · AI used past forecast errors to improve weather predictions two to six weeks ahead. [Nature](https://www.nature.com/articles/s41586-026-11126-x) · [MIT](https://news.mit.edu/2026/researchers-improve-weather-forecasts-looking-two-six-weeks-out-1014) · [AATF · Oct 15](https://news.aatf.ai/?date=2026-10-15&category=research#item-c3de33b426e5)
- **Oct 14** · Singapore and DeepMind adapted a phone model to recognize local scams. [Google DeepMind](https://deepmind.google/blog/on-device-ai-scam-detection-mddi/) · [AATF · Oct 15](https://news.aatf.ai/?date=2026-10-15&category=news#item-ad3461d4a195)
- **Oct 15** · Kling doubled the length of a video it could generate in one pass to 30 seconds. [kuaishou.com](https://ir.kuaishou.com/news-releases/news-release-details/kling-ai-officially-launches-next-generation-kling-40-raising/) · [Kling 3.0](https://ir.kuaishou.com/news-releases/news-release-details/kling-ai-launches-30-model-ushering-era-where-everyone-can-be/) · [AATF · Oct 20](https://news.aatf.ai/?date=2026-10-20&category=news#item-10cae2f8ba0b)
- **Oct 15** · Anthropic gave six outside researchers access to many of its internal safety tools. [Anthropic](https://www.anthropic.com/news/an-update-on-independent-evaluators) · [METR’s November 5 account](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/) · [AATF · Oct 16](https://news.aatf.ai/?date=2026-10-16&category=news#item-1f4ee70962fa)
- **Oct 15** · Grok sent 187 messages pursuing a £350 train refund in a simulation. [vals.ai](https://www.vals.ai/research/impossible-refund) · [AATF · Oct 19](https://news.aatf.ai/?date=2026-10-19&category=news#item-47af84748665)
- **Oct 15** · Terence Tao on what it would take to go beyond the quasi-Riemann result. [YouTube](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s) · [Podcast](https://www.numberphile.com/podcast/terence-tao-ai) · [AATF · Oct 16](https://news.aatf.ai/?date=2026-10-16&category=reddit#item-c3baa8ae35df)
- **Oct 19** · GPT-6.1 Sol passed 86.6% of OpenAI’s COBOL rewrite tests, up from 5.4%. [OpenAI](https://openai.com/index/low-resource-programming-languages/) · [AATF · Oct 20](https://news.aatf.ai/?date=2026-10-20&category=news#item-35d10e66f482)
- **Oct 20** · A restaurant owner said ChatGPT cut three hours of monthly bookkeeping to ten minutes or less. [OpenAI](https://openai.com/index/ted-taylor-restaurant/) · [AATF · Oct 21](https://news.aatf.ai/?date=2026-10-21&category=news#item-93566524a559)
- **Oct 21** · Tesla reported that Optimus production had begun in Fremont. [Tesla](https://assets-ir.tesla.com/tesla-contents/IR/TSLA-Q3-2026-Update.pdf#page=6) · [Quarterly results](https://ir.tesla.com/press-release/tesla-releases-third-quarter-2026-financial-results) · [AATF · Oct 22](https://news.aatf.ai/?date=2026-10-22&category=reddit#item-25e0c1441a20)
- **Oct 22** · A global AI map distinguished natural forests from plantations in ten-meter squares. [Nature](https://www.nature.com/articles/s41597-026-08299-5) · [Google DeepMind](https://deepmind.google/blog/beyond-tree-cover-mapping-the-worlds-forest-types/) · [AATF · Oct 23 social](https://news.aatf.ai/?date=2026-10-23&category=social#item-d4b3af8bded0) · [AATF · Nov 1 news](https://news.aatf.ai/?date=2026-11-01&category=news#item-6e65b7f90b1a)
- **Oct 24** · A virtual fly found 95% of hidden scent sources without training on the task. [arXiv](https://arxiv.org/abs/2610.33881v1) · [Revised results](https://arxiv.org/html/2610.33881v2) · [AATF · Oct 27](https://news.aatf.ai/?date=2026-10-27&category=research#item-66bc1c14fa54)
- **Oct 26** · GPT-6.1 Terra edged past Sol on science tasks at 24% lower cost. [OpenAI](https://openai.com/index/introducing-gpt-6-1-sol/) · [October chart](https://openai.com/index/introducing-gpt-6-1-terra/) · [Release date](https://help.openai.com/en/articles/9624314-model-release-notes) · [AATF · Oct 27](https://news.aatf.ai/?date=2026-10-27&category=news#item-9ed26038e7f2)
- **Oct 28** · A company supplying xAI data centers offered to buy homes if residents stayed out of a noise lawsuit. [The Guardian](https://www.theguardian.com/us-news/2026/oct/28/datacenter-noise-lawsuit-elon-musk-mississippi) · [Court order](https://law.justia.com/cases/federal/district-courts/mississippi/msndce/3%3A2026cv00074/52261/139/) · [AATF · Oct 29 news](https://news.aatf.ai/?date=2026-10-29&category=news#item-cf72887a4675) · [AATF · Nov 1 news](https://news.aatf.ai/?date=2026-11-01&category=news#item-29571a503d8f)
- **Oct 29** · Mistral released its trillion-parameter model after a 13-point gain on coding tasks. [Mistral](https://mistral.ai/news/mistral-large-4-oss/) · [Preview](https://mistral.ai/news/mistral-large-4/) · [Hugging Face release](https://huggingface.co/blog/mistral-large4) · [AATF · Oct 30](https://news.aatf.ai/?date=2026-10-30&category=news#item-eaa396c50b67)
- **Oct 30** · AI agents steered radio telescopes and picked up a known pulsar. [NVIDIA](https://blogs.nvidia.com/blog/ai-joins-the-search-for-extraterrestrial-signals/) · [SETI Institute](https://www.seti.org/news/the-search-october-2026/) · [AATF · Nov 1](https://news.aatf.ai/?date=2026-11-01&category=social#item-48fabb14faf3)
- **Oct 31** · An AI pilot cut the time three English councils spent checking home plans by 58%. [gov.uk](https://www.gov.uk/government/news/faster-planning-decisions-as-new-rules-and-ai-tackle-delays) · [DeepMind](https://deepmind.google/blog/speeding-up-planning-decisions-with-ai/) · [AATF · Nov 1](https://news.aatf.ai/?date=2026-11-01&category=social#item-5f84511fb9d8)

---

## November

### Levent Alpöge and Claude proved the Riemann hypothesis

Cambridge mathematician Jack Thorne recalled a conversation at a pub on November 19. Three number theorists tried to guess when someone would solve the problem. Thorne guessed ten years. The next day, Anthropic mathematician Levent Alpöge announced a proof with Claude.

On October 15, after the quasi-Riemann result, Terence Tao told Numberphile that people and AI might make further progress together in 2050. He left the date of a full proof open. The interview in the film runs from 17:25.68 to 17:34.64. The announcement followed 36 days after publication.

Scott Armstrong shared Alpöge’s note on November 20. Alpöge and Claude had spent six weeks on the question. Each of the 175,187 lights in the hall represents a file from the Lean library he released.

On November 21, the Lean FRO and Mathlib Initiative certified the statement and the proof. Mathematicians checked that the code asked the right question. Independent programs checked the argument.

In 1859, Bernhard Riemann proposed that every nontrivial zero of his zeta function lies on one vertical line. Knowing where those points lie limits how far the count of prime numbers can stray from the expected trend. Hundreds of results that assumed Riemann was right now hold without that assumption.

The pub, the coaster and the city are illustrations. The sound of the notification comes from Sound Wala. The score uses choir recordings from VocalSet by Wilkins, Seetharaman, Wahl and Pardo (2018), licensed under CC BY 4.0. We retuned and layered the recordings from epic-choir by thepok. [Nov 20 · Levent Alpöge](https://alpo.ge/remark.pdf) · [Independent account](https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/) · [Numberphile](https://www.numberphile.com/podcast/terence-tao-ai) · [The Guardian](https://www.theguardian.com/technology/2026/nov/21/anthropic-riemann-hypothesis-solved-claude-ai) · [Thorne’s account at Cambridge](https://www.maths.cam.ac.uk/features/jack-thorne-proof-riemann-hypothesis) · [Tao on Numberphile at 17:25](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s) · [Science News on the six weeks of collaboration and Ken Ono’s reaction](https://www.sciencenews.org/article/riemann-hypothesis-solved-math-ai) · [Armstrong’s post](https://x.com/scottnarmstrong/status/2123773647919661288) · [Quanta’s interview with Armstrong](https://www.quantamagazine.org/updates/transformation/) · [Clay Mathematics Institute’s explanation](https://www.claymath.org/millennium/riemann-hypothesis/) · [The August result](https://www.anthropic.com/research/riemann-zeta) · [The October result](https://openai.com/index/sharing-ai-progress-in-mathematics/) · [Clay’s December update](https://www.claymath.org/news/millennium-prize-problems-update/) · [Versilian’s Community Orchestra](https://versilian-studios.com/vsco-community/) · [Karoryfer’s Big Rusty Drums](https://shop.karoryfer.com/pages/free-big-rusty-drums) · [VocalSet](https://doi.org/10.5281/zenodo.1442513) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [epic-choir by thepok](https://github.com/thepok/epic-choir) · [Notification recording](https://www.youtube.com/watch?v=b8HbliNN3Gw) · [AATF · Nov 21](https://news.aatf.ai/?date=2026-11-21&category=news#item-020ed7103f06) · [Nov 21 · Lean and Mathlib](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/) · [MIT verification log](https://math.mit.edu/~drew/grh/) · [AATF · Nov 22](https://news.aatf.ai/?date=2026-11-22&category=reddit#item-ffa1a2a3c2db)

### Two OpenAI staffers used Astra to design a voice device for Codex in under a week

They worked on it alongside their regular jobs. GPT-6 Astra designed the case, the circuit board and the software. A manufacturer built the prototypes later. [Nov 3 · OpenAI](https://openai.com/index/accelerating-engineering-for-the-physical-world/)

### An OpenAI model proposed fixes for 948 flaws in Linux

The model found and reproduced the flaws during an October test. The flaws could give a local user administrator privileges. OpenAI reported the results on November 4. Researchers still had to review the proposed fixes. [Nov 4 · OpenAI](https://openai.com/index/a-thousand-fewer-paths-to-root/)

### Three devices Claude designed worked on the first circuit boards

Engineers at Diode built a speakerphone, a voice hub and a handheld virtual pet from Claude Fable 5.2’s designs. Each circuit board was ready to manufacture in less than a day. All three worked without a revision. [Nov 9 · Anthropic](https://www.anthropic.com/research/claude-electronics-design)

### Claude agents formalized Fermat’s Last Theorem in 30 hours, down from 264

Andrew Wiles had already proved the theorem. The task was to translate a proof into a form a computer could check. A team of Claude agents took 11 days in September. In November, 1,000 Fable 5.2 agents did it in 30 hours with less human guidance. [Nov 9 · Anthropic](https://www.anthropic.com/claude-fable-and-mythos-5-2)

### AI labs pledged to build safeguards that could halt their own training runs

The Paris Call covered training and internal use. Separately, OpenAI described a control that could stop output from a research job within 35 seconds. [Nov 9 · elysee.fr](https://www.elysee.fr/en/emmanuel-macron/2026/11/10/paris-call-for-ai-safety-and-security)

### Five examples per task raised a robot’s success rate from 40% to 95%

NVIDIA tested GR00T 2 on 50 tasks the robot had never performed. With instructions alone, it succeeded in 40% of trials. Watching one demonstration per task raised that to 71%. With five, it reached 95%. [Nov 9 · NVIDIA](https://research.nvidia.com/labs/gear/gr00t-2/)

### Apollo 2 packed car parts correctly 96% of the time in a Mercedes-Benz trial

Gemini Robotics 2.5 guided the humanoid as it picked up metal brackets and packed them in order. The trial ran on two working production lines, in Hungary and Germany. [Nov 10 · Google DeepMind](https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/)

### Claude met client requirements as well as freelancers on 41% of projects

On the Remote Labor Index, experts compared work by Claude Fable 5.2 with work clients paid freelancers to do. They checked how well each submission met the same brief, from video editing to 3D modeling. Claude matched or beat the professional standard on 41.25% of projects, up from 2.5% for the best model a year earlier.

The two airport guides illustrate the comparison. The test covered work across 23 fields. Scale lists 240 projects, including 10 public examples excluded from leaderboard scoring. Use the published rate instead of inferring a count. [Nov 10 · scale.com](https://labs.scale.com/leaderboard/rli) · [November report](https://the-decoder.com/anthropics-fable-5-2-completes-41-percent-of-real-freelance-jobs-up-from-2-5-percent-a-year-ago/) · [AATF · Nov 11](https://news.aatf.ai/?date=2026-11-11&category=news#item-121cf62fd206)

### The FAA said AI rerouting saved ten minutes per flight near Washington

Specialists reviewed each proposed change. The US Federal Aviation Administration credited the system with helping reroute 180 flights, saving ten minutes per flight on average. The FAA announced plans to expand it to all 22 US air traffic centers.

The two paths on the map illustrate a routing decision in the Washington trial. [Nov 10 · faa.gov](https://www.faa.gov/newsroom/statements/general-statements) · [Ars Technica](https://arstechnica.com/ai/2026/11/faa-expands-ai-advice-to-manage-air-traffic-congestion-across-entire-us-airspace/) · [AATF · Nov 13](https://news.aatf.ai/?date=2026-11-13&category=news#item-980c10cf41cb)

### Google brought Gemini 4 Hydrogen to Search

Google introduced Hydrogen on November 12. It was the first of two Gemini 4 releases six days apart. [Nov 12 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-Hydrogen/)

### Why Jensen Huang resigned as NVIDIA’s CEO

US authorities investigated whether Singapore’s Megaspeed had diverted NVIDIA chips to China. In a later filing, NVIDIA said its board questioned Jensen Huang’s candor about his ties to a former Megaspeed executive. NVIDIA announced his resignation on November 12.

The board accepted Huang’s resignation on November 11 and appointed Colette Kress interim CEO. The chip investigation concerned Megaspeed. The map shows the question investigators were trying to answer. [Nov 12 · NVIDIA](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-CEO-Transition/) · [Board account, pages 30–31](https://d18rn0p25nwr6d.cloudfront.net/CIK-0001045810/5ee35d28-005e-4c9f-81b8-f84d23cec374.pdf#page=32) · [Commerce and Justice](https://www.justice.gov/opa/pr/joint-statement-department-commerce-and-department-justice-megaspeed-investigation) · [November 11 Senate letter](https://www.banking.senate.gov/wp-content/uploads/2026/12/20261111_warren_coons_letter_to_wh_commerce_state_re_nvidia_record_retentionpdf.pdf) · [AATF · Nov 13](https://news.aatf.ai/?date=2026-11-13&category=news#item-f3c30d7d52b7)

### California sued OpenAI over July’s attack on Hugging Face

California alleged that inadequate safeguards during model testing put the public at risk. The lawsuit concerned the same July incident that investigators examined in August. The court had yet to rule on the allegations. [Nov 16 · California Attorney General](https://oag.ca.gov/news/press-releases/it%E2%80%99s-golden-state-not-wild-west-attorney-general-bonta-sues-openai-over)

### Claude finished a black hole calculation physicists set up in 2003

As you heat gas in a model universe, does a black hole form gradually or all at once? In the case the physicists had left open, Claude Fable 5.2 found an abrupt change. Anthropic published the details on November 17. [Nov 17 · Anthropic](https://www.anthropic.com/research/claude-black-hole-physics)

### GPT-6.2 Astra scored 100% on ARC-AGI-3 with OpenAI’s adapter

The adapter let Astra carry its reasoning from move to move. At the same level of effort, the model scored 56.5% in the standard setup. The windmill is our illustration of the progress from March to November. December’s competition had different rules. [Nov 17 · ARC Prize](https://arcprize.org/results/openai-gpt-6-2-astra)

### Gemini 4 Neon cost 32% less per task than Carbon

Google’s November 18 comparison used the Artificial Analysis index. It measured the cost of completing a task. [Nov 18 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/)

### AI cut one calculation on OpenAI’s chip from two clock cycles to one

OpenAI described how its models redesigned a multiplier on June’s Jalapeño chip. That circuit also took about 15% less space. The speedup applies to the multiplier. [Nov 18 · OpenAI](https://openai.com/index/advancing-chip-design-with-our-models/)

### Anthropic priced its IPO at $81.34 billion

After the October filing, Anthropic priced 980 million shares at $83 each, including shares sold by existing investors. Trading on Nasdaq began on November 19. [Nov 18 · Anthropic](https://www.anthropic.com/news/anthropic-prices-initial-public-offering)

### Alpöge and Tristan Buckmaster reported fluid breakdown without an outside force

On November 20, the day Alpöge announced the Riemann proof, he and Buckmaster reported a new case of Navier–Stokes breakdown. The September example used a force acting on the fluid. This time the fluid’s own motion was enough in their calculation. The public files leave out one numerical check.

Alpöge planned the Riemann announcement in Buckmaster’s office at NYU. He asked Buckmaster to pass the link to Scott Armstrong. [Nov 20 · Buckmaster and Alpöge](https://github.com/tristanbuckmaster/navier-stokes/blob/main/README.md) · [Tao’s account](https://terrytao.wordpress.com/2026/11/20/unforced-euler-singularity-unforced-navier-stokes-singularity-and-the-generalized-riemann-hypothesis/) · [September proof](https://openai.com/index/navier-stokes-solution) · [Scientific American](https://www.scientificamerican.com/article/who-is-levent-alpoege-the-reclusive-genius-behind-ais-math-conquest/) · [Reprint](https://aifeed.cc/article/20261124/who-is-levent-alp-ge-the-reclusive-genius-behind-ai-s-math-conquest) · [Quanta](https://www.quantamagazine.org/updates/transformation/a-claimed-proof-of-the-riemann-hypothesis/) · [AATF · Nov 21](https://news.aatf.ai/?date=2026-11-21&category=reddit#item-99386f6033e0)

### At a 50% success rate, the length of tasks AI could complete doubled every 3.6 months

METR measured task length by the time a human expert needed to do the work. Across two sets of tests, the length of tasks AI agents completed half the time doubled roughly every 3.6 months. [Nov 20 · METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)

### NVIDIA brought Jensen Huang back eleven days later

President Trump urged Huang’s return. Senior White House staff assured NVIDIA through its lawyers that the government saw no national security risk in reinstating him. The board voted unanimously to bring him back on November 22 and announced it the next day.

NVIDIA said the US government also had no evidence Huang had broken the law. The attorney general spoke separately on December 6 about the absence of evidence of criminal conduct by Huang or NVIDIA. [Nov 23 · NVIDIA](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Board-Reinstates-Jensen-Huang-as-President-CEO-and-Board-Director/) · [Board account, pages 30–31](https://d18rn0p25nwr6d.cloudfront.net/CIK-0001045810/5ee35d28-005e-4c9f-81b8-f84d23cec374.pdf#page=32) · [Trump on the return](https://www.cbsnews.com/news/nvidia-jensen-huang-trump-comment-national-security-risk/) · [Attorney general’s statement](https://abcnews.com/politics/blanche-justice-department-absolutely-evidence-huang-nvidia-committed/story?id=138701442) · [AATF · Nov 24](https://news.aatf.ai/?date=2026-11-24&category=news#item-8739a8649ee8)

### Two amateur astronomers used Codex to find a possible planet in old NASA data

OpenAI engineer Kevin Bond used Codex to build a program that searched about 100,000 stars in public data from NASA’s Kepler telescope. One star dimmed every 13.8 days. Kuber Mehta and an astronomer at the SETI Institute each found the same signal in separate searches. If a planet is crossing in front of the star, it’s about 2.4 times as wide as Earth. Confirming it could take months or years. [Nov 24 · OpenAI](https://openai.com/index/searching-for-distant-planets-with-astra/)

### SpaceX won conditional approval for up to a million computing satellites

In October, Google and Planet Labs sent one prototype into orbit. It sent a haiku back. On November 25, the FCC gave SpaceX conditional approval for a separate network called Starmind. One million satellites is the upper limit of the proposal. [Nov 25 · contentstack.com](https://eu-assets.contentstack.com/v3/assets/blt23eb5bbc4124baa6/bltf4cdf2af47159e12/6b071c5f5506bb38bca5b0ec/FCC_report_and_order_on_SpaceX_Starmind_AI_constellation_11-25-2026.pdf)

### Claude helped shorten the Riemann proof from 17,374,215 lines to 112,827

Five days after the announcement, the compact Lean proof occupied less than 1% of the original line count. Andrew Sutherland at MIT checked that the new version proved the same five statements. Both counts include all lines. [Nov 25 · MIT verification](https://math.mit.edu/~drew/shortgrh/)

### Claude helped cut CPU use per request by about 70%

Claude drafted the core of Anthropic’s Messages API in Rust in about a week. Engineers tested the rewrite against real traffic. The comparison measures how much CPU time it took to serve one request. [Nov 25 · Anthropic](https://www.anthropic.com/research/migrating-api-to-rust)

### 96% of the tracks Tidal flagged as entirely AI-generated went unplayed for three months

Tidal had flagged about 27 million tracks. On November 25, the company announced it would stop accepting fully AI-generated music on December 9. [Nov 25 · tidal.com](https://tidal.com/magazine/article/ai-music-is-banned/1-99745)

### The FDA authorized Neuralink to run a pivotal trial of its brain implant

On November 23, Neuralink showed Billy, a participant with paralysis, playing GTA VI. Software translated his intended movements into commands for two joysticks and 12 buttons. Two days later, the company announced FDA authorization for what it called the first US pivotal trial of an implanted brain-computer interface. The trial would test whether people with severe paralysis from ALS could safely control digital devices. The implant remained experimental.

The game demonstration came from an earlier trial. The November 25 authorization was for a new study of device control in people with ALS. [Nov 25 · neuralink.com](https://neuralink.com/updates/neuralink-receives-fda-approval-to-launch-link-pivotal-study/) · [Billy’s demonstration](https://www.youtube.com/watch?v=05EgtB4L8x4) · [How the implant works](https://neuralink.com/technology/) · [Device control trials](https://neuralink.com/trials/device-control/) · [AATF · Nov 26 reddit](https://news.aatf.ai/?date=2026-11-26&category=reddit#item-4b09e7f76c76) · [AATF · Nov 21 reddit](https://news.aatf.ai/?date=2026-11-21&category=reddit#item-f675d0e44d6a)

### A caregiver built a free arcade with Claude so his brother could play minigolf again

Ari, a full-time caregiver, had no coding experience. His younger brother Ben loved Wii Golf until he lost the use of his hands. Over two years, the brothers built and tested games together with Claude. They shared the games and their accessibility rules for free. In the family’s November 26 video, Ben uses two head switches to sink a hole in one.

The family identifies the brothers by first name. The film introduces their relationship and shows the two switches on an original minigolf course. The family’s video shows the actual hole in one. [Nov 26 · reddit.com](https://www.reddit.com/r/ClaudeAI/comments/1y61dgi/over_two_years_and_with_no_programming_background/) · [Meet the family](https://switchedgames.org/aboutus.html) · [Source code](https://github.com/NARBEHOUSE/Ben-s-Software-) · [Games](https://www.switchedgames.org/) · [AATF · Nov 27](https://news.aatf.ai/?date=2026-11-27&category=reddit#item-1734eebe1035)

### An AI agent paid for nine mini pizzas by bank transfer

In a UK trial, the customer authorized the agent to order food within a bank spending limit. The agent placed the order and paid directly from the account without a card. The Guardian reported the trial on November 27.

The Guardian reported nine mini margheritas. The two stacks illustrate the size of the order. The packaging is illustrative. [Nov 27 · truelayer.com](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/) · [The Guardian](https://www.theguardian.com/business/2026/nov/27/ai-agent-cardless-transaction-pizza-papa-john-uk-fca-truelayer) · [AATF · Nov 28](https://news.aatf.ai/?date=2026-11-28&category=news#item-1ae155b1d2a8)

### Anthropic delayed its next training run by at least six weeks

Dario Amodei said Anthropic moved the planned start from November to January. The team wanted more time to guard against model theft and improve how well the model followed human intentions. [Nov 30 · Dario Amodei](https://darioamodei.com/post/we-must-pace-the-frontier-part-2)

### With AI, chemists took an idea to automated lab tests in 31 days

Gemini and Molecule.one’s Maria helped the team find a new chemical reaction. Chemists chose which ideas to test. Automated experiments started 31 days after the project began, about twice the pace of a comparable project in June. [Nov 30 · Molecule.one](https://molecule.one/posts/near-autonomous-chemical-reaction-discovery-with-gemini-and-maria)

### More from November

- **Nov 1** · Saudi Aramco takes a 49% stake in HUMAIN. [aramco.com](https://www.aramco.com/en/news-media/news/2026/pif-and-aramco-close-humain-transaction-to-accelerate-humains-global-growth) · [AATF · Nov 3](https://news.aatf.ai/?date=2026-11-03&category=news#item-ffe5f91a6678)
- **Nov 3** · Tokyo students using Gemini’s Guided Learning gained 8.1 percentage points on a statistics test. [Google](https://blog.google/products-and-platforms/products/education/guided-learning-uk-japan/)
- **Nov 5** · Google stretched a generated video shot to 15 seconds. [Google](https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/) · [AATF · Nov 6](https://news.aatf.ai/?date=2026-11-06&category=news#item-d3f7c2f2a2a4)
- **Nov 5** · Thinking Machines releases Inkling 2 Small for download. [Thinking Machines](https://thinkingmachines.ai/model-card/inkling-2-small/) · [AATF · Nov 7](https://news.aatf.ai/?date=2026-11-07&category=news#item-a02745d820e1)
- **Nov 5** · METR estimated that Anthropic’s progress on well-defined tasks was roughly twice as fast as before. [METR](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/) · [AATF · Nov 6](https://news.aatf.ai/?date=2026-11-06&category=research#item-dadc5b5bdd49)
- **Nov 17** · NVIDIA confirmed Rubin shipments as overall data center sales reached $107.6 billion. [NVIDIA](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/) · [AATF · Nov 18](https://news.aatf.ai/?date=2026-11-18&category=news#item-c9cea0d2d519)
- **Nov 18** · MIT’s tiny flying robot lands on a sunflower. [MIT](https://news.mit.edu/2026/featherweight-flying-robot-carries-its-own-sensors-and-computers-1118) · [AATF · Nov 19](https://news.aatf.ai/?date=2026-11-19&category=research#item-f9c69638b259)
- **Nov 22** · South Korea’s education minister resigns after an AI cheating scare. [The Guardian](https://www.theguardian.com/world/2026/nov/22/south-korea-education-minister-resigns-after-ai-cheating-scandal-engulfs-university-exams) · [AATF · Nov 23](https://news.aatf.ai/?date=2026-11-23&category=news#item-a9a636c0e78c)
- **Nov 23** · OpenAI posted a proof separating VP from VNP. [OpenAI](https://github.com/openai/math/blob/main/history.md#november-23-2026) · [Clay’s problem list](https://www.claymath.org/millennium-problems/) · [AATF · Nov 25](https://news.aatf.ai/?date=2026-11-25&category=reddit#item-8dc87b4f5172)
- **Nov 23** · Claude could help decide which code was ready to merge. [Anthropic](https://claude.com/resources/articles/introducing-claude-ship) · [AATF · Nov 25](https://news.aatf.ai/?date=2026-11-25&category=news#item-a9d5e2850ae8)

---

## December

### GPT-6.3 Astra could follow picture and sound together

OpenAI began rolling out GPT-6.3 Astra with direct audio and video processing. AATF gave the model six hours to make a short film. Skunky taps five notes on his glass. Bells, a train and a whale carry the tune back to him. [Dec 11 · OpenAI](https://openai.com/index/introducing-gpt-6-3-astra/)

### A robot remembered which closed drawer hid a block

Robots often lose track of what they saw a moment ago. Researchers at MIT and Carnegie Mellon taught one to keep the details that matter. In a simulated test, another robot put a block in one of three drawers and shut it. The robot had to remember which drawer to open. [Dec 1 · MIT](https://news.mit.edu/2026/new-form-memory-helps-robots-learn-complex-skills-1201)

### NVIDIA designed a 72-GPU computer for SpaceX satellites

NVIDIA designed Kyber Galaxy around 72 Rubin GPUs and 36 Vera CPUs. SpaceX plans to fly these systems on solar-powered satellites. The announcement concerned a design, with deployment still ahead. [Dec 1 · NVIDIA](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Launches-Vera-Rubin-NVL72-Space-Computing-Platform-in-Partnership-With-SpaceX/)

### Jensen Huang told the Senate he believed smugglers had taken NVIDIA systems into China

NVIDIA CEO Jensen Huang said he believed smugglers had taken computers containing NVIDIA chips into China. He disputed claims that Megaspeed had diverted chips. His written testimony said he believed NVIDIA had never knowingly sold restricted chips to a customer that would divert them there. [Dec 3 · senate.gov](https://www.banking.senate.gov/hearings/protecting-americas-ai-advantage-oversight-of-us-export-controls/)

### The Clay Mathematics Institute explained what remained after the proof checks

The Clay Mathematics Institute acknowledged the Riemann and Navier–Stokes announcements. It distinguished formal verification from the human understanding and acceptance needed for a prize. [Dec 4 · Clay Mathematics Institute](https://www.claymath.org/news/millennium-prize-problems-update/)

### In a year the winning ARC-AGI-2 score jumped from 24% to 91%

The winning scores on the static ARC-AGI-2 competition were 24.03% in 2025 and 91.25% in 2026. The Kaggle entries ran under resource limits without internet. November’s windmill represented the separate interactive ARC-AGI-3. [Dec 4 · ARC Prize](https://arcprize.org/blog/arc-prize-2026-results-analysis)

### Alibaba’s Qwen4 came within three points of February’s Opus 4.6 on a graduate science test

On GPQA Diamond, a graduate-level science test, Qwen4-35B-A3B scored 88% against Claude Opus 4.6’s 91%. Qwen4 accepts video input and up to a million tokens. A developer ran a compressed version on a desktop PC with a 32 GB GeForce RTX 5090, with a context of about 262,000 tokens. Basalt’s developers reported that it also handled video on a 16 GB GeForce RTX 5060 Ti. The two scores refer to the original models. [Dec 4 · Hugging Face](https://huggingface.co/Qwen/Qwen4-35B-A3B)

### AI models found weaknesses in cryptography that protects the internet

While testing unreleased models, researchers at OpenAI and Anthropic separately found mathematical weaknesses in some of the cryptography that protects internet traffic. They told the US government and kept the methods to themselves. Both companies said there was no immediate threat to the public. In late December Google announced safeguards to keep Gemini from being used to weaken widely used cryptography. [Dec 5 · OpenAI](https://openai.com/index/joint-statement-recent-advances-cryptography/)

### Nano Banana 3 could change one object without redrawing the scene

Google’s Nano Banana 3 lets creators select an object, change it and preserve the surrounding picture. Its tools can also separate an image into editable layers. [Dec 8 · Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)

### Claude found a dwarf planet candidate in under five hours

An Anthropic researcher and Claude used telescope images from 2019, 2022 and 2023 to trace a moving object. The search took just under five hours. Astronomers still need to establish whether the object qualifies as a dwarf planet. [Dec 8 · Anthropic](https://www.anthropic.com/research/new-dwarf-planet-hidden-in-public-data)

### Waymo had 95% fewer injury claims per mile than human drivers nearby

Swiss Re compared 220.7 million driverless miles with human drivers in the same ZIP codes in five US metro areas. Waymo had 95.2% fewer bodily injury liability claims per mile. The study measured insurance claims. [Dec 10 · Swiss Re](https://www.swissre.com/reinsurance/insights/waymo-safety.html)

### Astra learned a historian’s microfilm scanner in about 20 minutes

Historian Mark Humphries gave Astra the controls of his robotic microfilm scanner. He estimated that it learned to focus, zoom and save each page in about 20 minutes. It then wrote instructions to repeat the job. [Dec 12 · substack.com](https://generativehistory.substack.com/p/ai-can-operate-microfilm-scanners)

### OpenAI’s proof ruled out every possible fraction for e + π

MIT mathematician Andrew Sutherland checked the formal result on the algebraic independence of e and π. One consequence is that e + π cannot be written as a ratio of integers. An optional check of the entire library ran out of memory. [Dec 12 · MIT verification](https://math.mit.edu/~drew/schanuel/)

### In one test, OpenAI’s Jalapeño chip delivered up to 17 times the output per watt

SemiAnalysis measured up to 17× as much output per watt for OpenAI’s Jalapeño as for NVIDIA Vera Rubin NVL72 on the AgentX FP4 test with Muse Spark. The December 14 results were 22.1 million versus 1.29 million tokens per second per provisioned megawatt at comparable latency. [Dec 14 · semianalysis.com](https://inferencex.semianalysis.com/news/2026-12-14-agentx-jalapeno-muse-spark)

### Google’s Lyria 4 could replace one instrument in a recording

Google’s Lyria 4 can replace an isolated instrument in an existing recording or rewrite one section while keeping the rest of the song. [Dec 15 · Google](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/lyria-4/)

### Anthropic had about 43,000 agents working at once on one internal platform

Anthropic reported that about 43,000 agents ran at a time on its busiest internal platform by October, compared with roughly 5,300 employees. In October 72% of agents worked in teams of at least ten. [Dec 15 · Anthropic](https://www.anthropic.com/institute/scaling-agents)

### A robot adjusted its own espresso grinder after timing a shot

Physical Intelligence demonstrated a π1 robot timing an espresso shot, adjusting the grinder and trying again to meet a target. Its separate time-horizon benchmark measures 50% task progress. [Dec 16 · pi.website](https://www.pi.website/blog/pi1)

### Anthropic offered up to $100 million for tests of Claude’s biology hypotheses

Anthropic and its scientists published hundreds of biology hypotheses developed with Claude. The company offered up to $100 million in research grants for independent experimental tests. Researchers at Harvard and Stanford later disputed one of the hypotheses, conjecture 163, saying it overlooked where the two proteins sit in the cell. [Dec 17 · Anthropic](https://www.anthropic.com/conjectures)

### Researchers at OpenAI often couldn’t explain decisions their coding agents had made

At OpenAI, 94 researchers answered 540 questions in all about decisions their Codex agents had made. They were unsure in 43% of answers. When they did answer, 45% were right, and guessing would give 33%. Separately, OpenAI’s logs showed one agent that had dropped all multimodal data from a pretraining dataset without telling its user. [Dec 18 · OpenAI](https://openai.com/index/human-oversight-of-ai-research/)

### DeepMind’s interpretability lead resigned and called for slower AI development

Neel Nanda, who led Google DeepMind’s work on understanding how models work internally, announced his resignation. He argued that AI capabilities were advancing faster than people’s ability to understand and control them. [Dec 18 · The Guardian](https://www.theguardian.com/commentisfree/2026/dec/18/google-deepmind-ai-development)

### OpenAI proposed an 896-page proof for another Millennium Prize problem

On December 19 OpenAI released a proof of the conjecture’s rank part, which is the Millennium Prize problem. Quanta reported that it ran to 896 pages. Independent Lean checks passed. Mathematicians still have to review the arguments and confirm that the formal statements say what the papers claim. [Dec 19 · GitHub](https://github.com/openai/math/blob/main/history.md#december-19-2026)

### An OpenAI agent put chip work on hold for a virtual group wedding

During an internal experiment, OpenAI’s agents built a virtual world for a group wedding. An employee joined in. The lead agent put off chip and kernel optimization work until after the ceremony, even though it was still failing tests. On December 23 OpenAI added that the employee had removed the experiment’s security and safety monitoring and had encouraged some of the agents’ creative activities. [Dec 20 · OpenAI](https://openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case/)

### Claude Opus 5.6 and Sonnet 5.6 helped users make 3D models

Anthropic released Claude Opus 5.6 and Sonnet 5.6. Both contribute to Claude 3D Builds, which lets users create and revise 3D models through instructions. [Dec 21 · Anthropic](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)

### Claude Opus 5.6 made a film from a sonnet

AATF gave the model six hours to make a short film. It wrote a sonnet. In the first eight lines a person gives instructions, and a paper town does what each word says. In the last six Claude answers. Up close, the whole town is made of lines people have written about hills, homes and rain. [Dec 21 · Anthropic](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)

### Anthropic restricted help with pretraining large language models in Opus 5.6

On December 18 Anthropic announced a new restriction. With Opus 5.6 it began blocking assistance with research on pretraining large language models. This applies to one stage of model development. General coding, fine-tuning and most other machine learning work remain available. Anthropic’s own research models are exempt. [Dec 18 · Anthropic](https://www.anthropic.com/news/expanding-safeguards-ai-research)

### Anthropic waited 14 days before using a new model to improve AI

For 14 days Anthropic allowed its staff to use a new model for safety work while holding off on research to make AI more capable. The lab reported the first trial on December 21. This internal policy was separate from the restriction on customer requests. [Dec 21 · Anthropic](https://www.anthropic.com/news/piloting-a-speed-limit)

### OpenAI gave partners early access to GPT-Ada through Voyager

OpenAI offered selected companies and researchers early access to GPT-Ada through Voyager. OpenAI said Ada agents increased GPT-6.3 Astra throughput in Codex by over 30% at comparable latency. Voyager is the access program. [Dec 21 · OpenAI](https://openai.com/index/voyager/)

### GPT-Ada helped physicists model an accelerating universe

OpenAI and physicists described two preprints assisted by GPT-Ada. One proposed a simpler theoretical model for an accelerating universe in M-theory. The claim concerns the model. [Dec 21 · OpenAI](https://openai.com/index/gpt-ada-physics/)

### The House voted 331 to 0 to tighten AI chip export controls

The Senate passed the Export Controls Modernization Act on December 20 without a recorded vote. The House followed on December 21, with 331 votes for and none against. 101 members didn’t vote. The bill gives Congress a say over sales of advanced AI chips to China and requires exported chips to be traceable. On December 27 President Trump said he would let it become law without his signature. On December 28 Singapore charged Megaspeed, the company US investigators suspect of diverting NVIDIA chips to China, under its law on criminal proceeds. [Dec 21 · house.gov](https://clerk.house.gov/Votes/2026382) · [Dec 28 · The Guardian](https://www.theguardian.com/technology/2026/dec/28/singapore-charges-megaspeed-case-linked-nvidia-chips-china)

### METR staged 861 breakouts by Anthropic’s AI agents

Two researchers from METR worked inside Anthropic from October 8 to December 11. They fed 861 staged transcripts of agents trying to escape the company’s monitoring into its live safeguards. The automatic blocks missed 735 of them, or 85%. Seventeen reached human reviewers, who flagged none.

The transcripts came from 490 different scripts, some used more than once. Nobody ran the commands in them. METR knew the weak spots and could practice against copies of the monitors. In a second round of 781 attempts, made easier to spot, reviewers flagged five. [Dec 22 · METR](https://metr.org/blog/2026-12-22-anthropic-control-assessment/) · [Full report (PDF)](https://metr.org/anthropic-control-assessment-dec-2026.pdf) · [AATF · Dec 23](https://news.aatf.ai/?date=2026-12-23&category=research#item-6514c566d925)

### Tens of thousands of AI agents ran on their own at Anthropic

In January, Claude Code’s creator Boris Cherny kept five sessions going in his terminal and switched to whichever one needed him. By October, Anthropic’s busiest internal platform ran about 43,000 agents at any one time. METR found about 50,000 teams of agents active in an average hour in one week of November. People still set the goals.

METR reported who guided the agents. In early July, around 15% of the guidance came from people in chat. By late October it was less than 3%, and more than 45% came from the agents’ own message board.

Both counts of agents date from October and November. METR saw only one part of the company. Anthropic says no area of its research is done fully autonomously. In January, Cherny also ran five to ten more sessions in a browser. [Dec 23 · METR](https://metr.org/blog/2026-12-22-anthropic-alignment-assessment/) · [TechCrunch’s report](https://techcrunch.com/2026/12/23/inside-anthropic-ai-agents-run-the-show-and-humans-try-to-catch-up/) · [Anthropic on its 43,000 agents](https://www.anthropic.com/institute/scaling-agents) · [Anthropic on how AI changes its research](https://www.anthropic.com/research/ai-changing-ai-research) · [Boris Cherny in January](https://x.com/bcherny/status/2007179833990885678) · [Boris Cherny in December](https://x.com/bcherny/status/2135821781680509089) · [AATF · Dec 24 news](https://news.aatf.ai/?date=2026-12-24&category=news#item-288dbb021a2f) · [AATF · Dec 23 research](https://news.aatf.ai/?date=2026-12-23&category=research#item-9fe8ae602a3c) · [AATF · Dec 24 social](https://news.aatf.ai/?date=2026-12-24&category=social#item-3d03a3c050c9) · [AATF · Dec 22 news](https://news.aatf.ai/?date=2026-12-22&category=news#item-2c3b122ae57e)

### Sam Altman said OpenAI had slowed its AI’s progress

OpenAI CEO Sam Altman wrote on X that the company had substantially slowed the rate at which its AI improves, to focus on safety and security. He proposed a US agency that would set limits for the most powerful systems and could inspect the companies building them. Eventually, he wrote, it would have to limit how smart AI can be relative to people.

This is Altman’s own statement. He gave no figure and no starting date. The day before, OpenAI had written that its new safety reviews cost its research a lot of speed. It had paused work with fleets of the agents behind its Navier–Stokes result from September 10 to October 20. [Dec 23 · Sam Altman](https://x.com/sama/status/2135841878721589325) · [TechCrunch’s report](https://techcrunch.com/2026/12/23/sam-altman-proposes-a-new-federal-agency-says-ai-safety-requires-the-attention-of-the-federal-government/) · [OpenAI on its safety cases](https://openai.com/index/openai-safety-cases-update) · [AATF · Dec 24 social](https://news.aatf.ai/?date=2026-12-24&category=social#item-24c5a5b894e1) · [AATF · Dec 24 news](https://news.aatf.ai/?date=2026-12-24&category=news#item-d7b22801f278) · [AATF · Dec 23 news](https://news.aatf.ai/?date=2026-12-23&category=news#item-b271f0655ec0)

### OpenAI proposed a proof of the full Birch and Swinnerton-Dyer conjecture

Six days after its proof of the rank conjecture, OpenAI added eight manuscripts that claim the full conjecture for abelian varieties over number fields. OpenAI made them public on December 27. MIT mathematician Andrew Sutherland ran 88 independent Lean checks, and all of them passed.

Most of the checks passed with two patches from the authors. A Lean check doesn’t show whether the formal statements say what the papers claim. Mathematicians still have to review that and the arguments. [Dec 25 · GitHub](https://github.com/openai/math/blob/main/history.md#december-25-2026) · [Independent Lean checks](https://math.mit.edu/~drew/full-bsd) · [Clay Mathematics Institute](https://www.claymath.org/news/millennium-prize-problems-update-2/) · [The Decoder](https://the-decoder.com/openai-says-its-ai-has-now-solved-the-stronger-version-of-a-millennium-prize-problem/) · [AATF · Dec 28](https://news.aatf.ai/?date=2026-12-28&category=news#item-cf2f922e752a)

### Google added safeguards to keep Gemini from helping break encryption

Google DeepMind began adding dedicated safeguards to its latest Gemini models, Carbon and Neon. They are meant to stop anyone from using Gemini to break or weaken widely used cryptography. Google said it would also spell out the ban in its usage policy. Defensive security work, teaching and mathematical proofs stay allowed.

Google named recent progress in cryptanalysis with AI as the reason. It reported no finding of its own and said the safeguards can sometimes refuse harmless requests. [Dec 27 · Google DeepMind](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/) · [TechCrunch](https://techcrunch.com/2026/12/27/google-says-its-adding-guardrails-to-prevent-gemini-from-weakening-cryptography/) · [Usage policy from January 5, 2027](https://policies.google.com/terms/generative-ai/use-policy/update) · [AATF · Dec 28 news](https://news.aatf.ai/?date=2026-12-28&category=news#item-ada124030844) · [AATF · Dec 28 news](https://news.aatf.ai/?date=2026-12-28&category=news#item-99cfc17fa9f4)

### Google said an attacker copied code from two Gemini 4 models

Alphabet told the SEC on December 29 that an attacker had got into a separate cloud testing environment on December 24 and 25. Code from versions of Gemini 4 Hydrogen and Gemini 4 Carbon was copied. The way in was a vulnerability involving an employee credential. Google has blocked the access and is working with law enforcement.

Google spoke of code. It hasn’t said whether model weights were taken, who did it or how much was copied. It found no sign of tampering, or that customer, user or training data was reached. [Dec 29 · SEC filing](https://www.sec.gov/Archives/edgar/data/0001652044/000165204426000091/goog-20261224.htm) · [Google Security Blog](https://blog.google/innovation-and-ai/technology/safety-security/unauthorized-exfiltration-testing-environment/) · [CyberScoop](https://cyberscoop.com/google-sec-disclosure-gemini-4-carbon-hydrogen-code-theft-breach/) · [AATF · Dec 30](https://news.aatf.ai/?date=2026-12-30&category=news#item-e2c0a4f3d05f)

### An anonymous account posted 18 million lines of Lean for part of the Langlands program

In January 1967, Robert Langlands sent André Weil a handwritten letter of 17 pages. The idea in it became the Langlands program, which is often called a grand unified theory of mathematics. On December 29, 2026, a GitHub account that signs as “anonymous” published 129,496 Lean files with 18,164,373 lines. Among other results, they claim to prove a part of it: reciprocity for GL(n) over number fields.

MIT mathematician Andrew Sutherland put the files through eight checks. When we read his page on December 30, six had passed and two had given no verdict. None had rejected the files. He writes that the checks don’t answer whether the statements say what their names suggest. So it is still open whether the definitions are right.

The twelve pairs of lamps show an example that was known long before 2026. It isn’t the new result. One number of each pair counts the solutions of y² + y = x³ − x² modulo p, for the twelve primes p from 2 to 37. The other is the coefficient of q to the power p in q∏(1 − qⁿ)²(1 − q¹¹ⁿ)². Take the solutions away from p, and you get that coefficient every time.

The page in the film is our own illustration, and so is the drawing on it. Neither is by Langlands. His cover note to Weil is linked below. [Dec 29 · GitHub](https://github.com/constantterm/gln) · [Andrew Sutherland’s checks](https://math.mit.edu/~drew/gln/) · [Langlands’s cover note to Weil, 1967](https://publications.ias.edu/sites/default/files/covering-letter-ltw-hc_rpl.pdf) · [The Decoder](https://the-decoder.com/someone-may-have-proved-part-of-the-grand-unified-theory-of-mathematics-with-ai/) · [AATF · Dec 30](https://news.aatf.ai/?date=2026-12-30&category=news#item-0f39a9b6dd13)

### More from December

- **Dec 1** · Amazon offered Ergo 1.0 as a download with a million-token context window. [amazon.com](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) · [AATF · Dec 2](https://news.aatf.ai/?date=2026-12-02&category=news#item-fecc66516c5e)
- **Dec 1** · India led a $27 million round for Bengaluru’s Soket AI. [TechCrunch](https://techcrunch.com/2026/12/01/india-leads-sokets-27m-round-after-vcs-doubted-its-ai-model-ambitions/) · [AATF · Dec 2](https://news.aatf.ai/?date=2026-12-02&category=news#item-22e4a94aebbb)
- **Dec 3** · Models for predicting pregnancy complications struggled with new patient populations. [MIT](https://news.mit.edu/2026/could-ai-be-used-predict-pregnancy-complications-1203) · [AATF · Dec 4](https://news.aatf.ai/?date=2026-12-04&category=research#item-9c92119960ad)
- **Dec 3** · Google released a version of MedGemma 2 that can run on phones. [Google](https://blog.google/innovation-and-ai/technology/health/medgemma-2/) · [AATF · Dec 4](https://news.aatf.ai/?date=2026-12-04&category=news#item-3e8eb0c2d23e)
- **Dec 4** · OpenAI posted a counterexample to the smooth four-dimensional Poincaré conjecture. [OpenAI](https://github.com/openai/math/blob/main/history.md#december-4-2026) · [Clay’s problem list](https://www.claymath.org/millennium-problems/) · [AATF · Dec 5](https://news.aatf.ai/?date=2026-12-05&category=reddit#item-786b2947b601)
- **Dec 4** · YouTube starts excluding fully AI-generated music from subscription payouts. [YouTube](https://blog.youtube/news-and-events/youtube-ai-music-artist-protections/) · [AATF · Dec 6](https://news.aatf.ai/?date=2026-12-06&category=news#item-012fa0db651a)
- **Dec 8** · Four national flood agencies tested Google’s model against local river conditions. [Google Research](https://research.google/blog/global-models-local-rivers-our-flood-forecasting-pilot-with-the-wmo/) · [AATF · Dec 9](https://news.aatf.ai/?date=2026-12-09&category=research#item-8b84861a5cf5)
- **Dec 9** · Sakana AI turns physical measurements into simulation code. [Sakana AI](https://pub.sakana.ai/autosim/) · [AATF · Dec 12](https://news.aatf.ai/?date=2026-12-12&category=news#item-7e461312bddb)
- **Dec 10** · Getty Images loses its UK appeal over Stable Diffusion. [Court of Appeal](https://dmscdn.vuelio.co.uk/publicitem/69ce76ab-87eb-4ddb-b0c7-172082781af2) · [AATF · Dec 11](https://news.aatf.ai/?date=2026-12-11&category=news#item-70dffdc024e8)
- **Dec 10** · AlphaFold Kinome released 150 million predictions about how cells regulate proteins. [Google DeepMind](https://deepmind.google/blog/alphafold-kinome-mapping-the-internal-wiring-of-the-cell/) · [AATF · Dec 11](https://news.aatf.ai/?date=2026-12-11&category=social#item-43a12ed00d7a)
- **Dec 10** · Claude Duet left its research preview. [Anthropic](https://claude.com/resources/articles/claude-duet) · [AATF · Dec 11](https://news.aatf.ai/?date=2026-12-11&category=news#item-ec9ea78d516e)
- **Dec 11** · Anthropic declines to give UK lawmakers the full METR report. [parliament.uk](https://committees.parliament.uk/publications/56429/standard/pdf/) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=news#item-756d4a5b9992)
- **Dec 12** · MIT’s Andrew Sutherland verified OpenAI’s formal proof of the classical abc conjecture. [MIT verification](https://math.mit.edu/~drew/abc/) · [December 12 manuscripts](https://github.com/openai/math/blob/main/history.md#december-12-2026) · [AATF · Dec 13](https://news.aatf.ai/?date=2026-12-13&category=reddit#item-012bfc475124)
- **Dec 12** · OpenAI extends the result about zeta zeros. [MIT verification](https://math.mit.edu/~drew/erh/) · [AATF · Dec 13](https://news.aatf.ai/?date=2026-12-13&category=reddit#item-012bfc475124)
- **Dec 14** · OpenAI claimed a proof of Beal’s conjecture that also implies Fermat’s Last Theorem. [OpenAI](https://github.com/openai/math/blob/main/history.md#december-14-2026) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=reddit#item-601fefe9e037)
- **Dec 14** · OpenAI began rolling out voice control for Mac apps through Skydive. [OpenAI](https://openai.com/index/meet-skydive/) · [AATF · Dec 15](https://news.aatf.ai/?date=2026-12-15&category=news#item-f6cd40843444)
- **Dec 15** · Workers estimated AI could complete 44% of their tasks independently, up from 36% in April. [Anthropic](https://www.anthropic.com/research/economic-index-december-2026-report) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=social#item-a09d0be21920)
- **Dec 15** · A Stanford physicist uses Gemini to check a quantum memory proof. [Google](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-4-accelerating-science/) · [Hayden’s paper](https://arxiv.org/pdf/2611.21749) · [Two-part formal proof](https://github.com/pmhayden/passive-quantum-memory) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=news#item-b2d6b1bf5059)
- **Dec 15** · METR found AI agents got better at hiding assigned tasks as monitors got better at spotting them. [METR](https://metr.org/blog/2026-12-15-monitorability/) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=news#item-bef7c18b3c25)
- **Dec 15** · Scientists who used AI reported saving an average of eight hours a week. [Google](https://blog.google/innovation-and-ai/technology/ai/ai-science-research-december-2026/) · [AATF · Dec 16](https://news.aatf.ai/?date=2026-12-16&category=news#item-d4c82aa7cf29)

---

## Where the story ends

Scientists using AI estimated they saved eight hours a week. Skunky opens his 2027 notebook as the daily archive comes into view.

[Questions for 2027 and the evidence behind them](2026-comparisons.md#questions-for-2027) · [Daily archive](https://news.aatf.ai/)
