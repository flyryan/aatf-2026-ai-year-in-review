import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {keepers} from './lib/keepers.mjs'

// Reads the sources and finds everything that keeps a painted canvas, a bitmap or a texture
// of one for longer than a picture. When Safari's graphics process stops, all of them are
// empty, and in Safari a canvas that lives through it even draws differently from then on. So
// each is let go in what src/overture/kept.ts is given, or it stands here, with
// the reason why nobody has to. What tests/kept.mjs plays shows whether the reason holds.
const reasons={
  'It is the screen itself, or was given by whoever owns it. Whoever shows it starts it over with afresh() before the first new picture.':`
    january/reel.ts January.c January.canvas · february/reel.ts February.c February.canvas · march/reel.ts March.c March.canvas
    overture/kept.ts own · april/reel.ts April.c April.canvas April.glass · may/reel.ts May.c May.canvas May.a · june/reel.ts June.c June.canvas June.a
    july/reel.ts July.c July.canvas July.a · august/reel.ts August.c August.canvas · september/reel.ts September.c September.canvas
    october/reel.ts October.c October.canvas · november/reel.ts November.c November.canvas · december/reel.ts December.c December.canvas
    overture/film.ts Film.bg Film.c Film.frame · riemann/feature.ts Riemann.c Riemann.frame
    september/feature.ts Feature.c Feature.frame · opus/film.ts Opus.c Opus.canvas · astra/feature.ts Astra.c · astra/score/view.ts openScore.canvas
    windmill/play.ts mountGame.canvas mountGame.c · august/hand-ink.ts renderer.c · gallery.ts Orbit.canvas · stage/screen.ts c
    ending/credits.ts Credits.canvas · ending/reel.ts Ending.page Ending.screen Alone.stage Alone.screen · ending/landing/index.ts Film.c`,
  'Every picture fills all of it, with pixels or one plain colour, which suffers no harm on an old canvas.':`
    april/glove.ts buffer · january/plume.ts Plume.buf · riemann/mist.ts painting
    ending/landing/bend.ts off`,
  'It goes with another that is let go: whoever holds it forgets it as a whole.':`
    february/drawer.ts Drawer.first Drawer.ink Drawer.stack Drawer.wood · january/coast.ts Coast.wash
    january/meadow.ts Meadow.tufts Meadow.atlas · july/frame.ts cutout.part · june/switchboard.ts red green
    may/weather.ts Postcard.c Postcard.tower Postcard.roof Postcard.set accumulation.mask accumulation.surface · october/stacks.ts cuts nights · riemann/paperLight.ts paperLight.surface`,
  'Its scene has a 3D canvas of its own, and is thrown away and built anew.':`
    september/optics.ts Optics.under · september/reservoir.ts Reflections.chain · september/canvas.ts CanvasOptics.frame CanvasOptics.amber CanvasOptics.gold
    september/canvas-atrium.ts CanvasAtrium.image · september/canvas-hall.ts Pool.wide Pool.fine Pool.texture CanvasHall.image CanvasHall.light
    september/canvas-river.ts CanvasRiver.mirror CanvasRiver.sky CanvasRiver.water · riemann/city.ts Airborne.canvas
    opus/film.ts Opus.behind · opus/arrival.ts Sheet.canvas Sheet.texture · opus/stage.ts Stage.canvas decode.bitmap
    ending/landing/page.ts Page.covers Page.old Page.backs · ending/landing/rake.ts Rake.lit`,
  'Its 3D canvas hears of the stop itself. three.js makes the targets again, and the scene repaints what lies on the card.':`
    astra/feature.ts Astra.desk · astra/lens.ts Lens.mirror Lens.exposure Lens.targets · astra/night.ts Night.canvas · astra/reel.ts Reel.label
    overture/vortex.ts Vortex.context Vortex.canvas`,
  'A station of the credits. The hall is closed after a stop, with all of its stations, and built anew.':`
    ending/after/walk.ts Wipe.to · ending/films/film.ts Answer.desk Answer.painted Answer.to Answer.unpacked · ending/films/inset.ts Inset.to · ending/films/town.ts Town.inner
    ending/names/index.ts boards · ending/pool/figure.ts Figure.sheets · ending/pool/flight.ts Flight.main Flight.back · ending/pool/index.ts Pool.full · ending/pool/rows.ts Rows.all
    ending/snow/flat.ts Flat.map · ending/snow/index.ts open unpacked.got · ending/snow/layers.ts Sheets.map Sheets.glow · ending/snow/live.ts Page.c Page.texture Page.side
    ending/world/label.ts set.c · ending/year/letters.ts paintSign.c`,
  'It lives for one step of the work: made, sent and closed.':`
    overture/shaders.ts upload.bitmap · ending/films/fill.ts fromBottom.strip · ending/music/world.ts paintings.piece · ending/year/pages.ts pieces.piece load.image loadNear.image`,
  'Nobody draws from it. It only measures type.':`ending/year/glyphs.ts ruler`,
  'Nobody draws from it. It is one pixel, to listen with or to have a picture unpacked.':`overture/kept.ts ear`,
  'Another file lets go of it, and says so while the film is put together, before the first picture.':`december/layers.ts cuts`,
  'The paper workshop closes itself when its graphics stop.':`
    breakdown/glass.ts Glass.picture · breakdown/line.ts EmptyLine.verse · breakdown/open.ts mount.canvas
    breakdown/view.ts Room.plate Room.paint Room.film Room.studio Room.canvas Room.options`,
  'The list of the film hears of the stop from the player that opened it, and asks for its pictures again.':`overture/guide/open.ts guide.rows`,
  'It is there while somebody watches a paused picture being drawn. After a stop all of it closes (offer.ts), and the film shows its own picture.':`
    overture/drawing/reel.ts Reel.twins Reel.view Reel.spare Reel.tape Reel.canvas borrow.cards run.depth el c · overture/drawing/tape.ts record.sheets`,
  'Not in the film: an old page for looking at one thing.':`stage/director.ts Director.canvas Director.movie Director.space Director.ctx Director.world`
}
const listed=new Map
for(const [why,text] of Object.entries(reasons)){
  let file
  for(const word of text.split(/[\s·]+/).filter(Boolean))if(word.endsWith('.ts'))file=word;else listed.set(file+' '+word,why)
}
const all=keepers(fileURLToPath(new URL('../',import.meta.url))),name=k=>k.file+' '+k.name

test('whatever keeps something painted lets it go after a stop, or says why not',()=>{
  assert.ok(all.length>250,'only '+all.length+' found: the search itself is broken')
  const quiet=all.filter(k=>!k.heard&&!listed.has(name(k))).map(k=>`src/${k.file}:${k.line} ${k.name}`)
  assert.deepEqual(quiet,[],'Safari may empty these. Let them go through `emptied` or `painted` (src/overture/kept.ts), or give the reason in tests/kept-list.mjs')
})
test('no reason is left over',()=>{
  const there=new Set(all.filter(k=>!k.heard).map(name))
  assert.deepEqual([...listed.keys()].filter(k=>!there.has(k)),[])
})
test('an object that registers itself gives itself along, or it would never be let go',()=>{
  assert.deepEqual(all.strong,[])
})
