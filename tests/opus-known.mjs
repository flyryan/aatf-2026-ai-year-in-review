import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {understand,many} from '../src/breakdown/known.ts'

const ids=line=>understand(line).map(k=>k.id)
const counted=line=>understand(line).map(k=>`${k.count} ${k.id}`).join(', ')
const all=(rows,f=ids)=>{for(const [line,want] of rows)assert.deepEqual(f(line),want,JSON.stringify(line))}

test('Every model and every word of the town can be asked for by its plain name',()=>{
  const union=readFileSync('src/breakdown/models.ts','utf8').match(/export type ModelId=([\s\S]+?)\n\/\//)[1]
  const models=[...union.matchAll(/'(\w+)'/g)].map(m=>m[1])
  assert.ok(models.length>=20)
  for(const id of [...models,'hill','house','light','rain','road','bridge','school','shop','tree','moon','snow','train','plane','river'])
    assert.deepEqual(understand(id),[{word:id,id,from:0,to:id.length,count:1}],id)
})
test('Synonyms and near names find the same models',()=>all([
  ['a ship',['boat']],['a little sailboat',['boat']],['the ferry home',['boat','house']],['a canoe on the river',['boat','river']],
  ['our kitty',['cat']],['a sleepy kitten',['cat']],['the puppy',['dog']],['good doggo',['dog']],['a golden retriever',['dog']],
  ['a spaceship',['rocket']],['a space shuttle',['rocket']],['a sunflower',['flower']],['tulips and daisies',['flower','flower']],
  ['a goldfish',['fish']],['a hot air balloon',['balloon']],['a hot-air balloon',['balloon']],['a pop-up book',['book']],
  ['an old lamppost',['bench']],['the street light',['bench']],['a park bench',['bench']],['a campfire',['tent']],['toasted marshmallows',['tent']],
  ['a sandcastle',['castle']],['a race car',['car']],['a killer whale',['whale']],['a paper crane',['bird']],['an owl',['bird']],
  ['a snow man',['snowman']],['a light house',['lighthouse']],['a shooting star',['star']],['the bakery',['shop']],['a cottage',['house']],
  ['a snowflake',['snow']],['a pine tree',['tree']],['the steam train',['train']],['a paper plane',['plane']],['a mountain stream',['hill','river']]
]))
test('One slip of the finger is forgiven in a long word',()=>all([
  ['a ligthouse',['lighthouse']],['a lighthose',['lighthouse']],['a baloon',['balloon']],['an umberella',['umbrella']],['a castel',['castle']],['two sunflowes',['flower']],
  ['a rockit',['rocket']],['a windmil',['windmill']],['a snowmann',['snowman']],['some ducklngs',['bird']]
]))
test('Whole sentences keep their order',()=>all([
  ['Then a boat went by, and the cat on the bridge waved.',['boat','cat','bridge']],
  ['The Owl and the Pussy-cat went to sea in a beautiful pea-green boat',['bird','cat','boat']],
  ['Twinkle, twinkle, little star',['star']],['There’s no place like home',['house']],['Cast thy bread upon the waters',['shop']],
  ['It is raining cats and dogs',['rain','cat','dog']],['To market, to market, to buy a fat pig',['shop','shop']],
  ['and a small red kite, tangled in the tree',['kite','tree']],['CAT! DOG? (fish)',['cat','dog','fish']],['cat/dog',['cat','dog']]
]))
test('Numbers and plurals say how many',()=>{
  all([
    ['a cat','1 cat'],['cats','2 cat'],['two cats','2 cat'],['3 cats','3 cat'],['two little black cats','2 cat'],['three very hungry cats','3 cat'],
    ['a dozen stars',`${many} star`],['1000 stars',`${many} star`],['a couple of whales','2 whale'],['a flock of geese','4 bird'],['a school of fish','3 fish'],
    ['some fish','3 fish'],['one fish two fish red fish blue fish','1 fish, 2 fish, 1 fish, 1 fish'],['one of my cats','1 cat'],
    ['two boats and a lighthouse','2 boat, 1 lighthouse'],['some house on a hill','1 house, 1 hill'],['a two storey house','1 house'],['route 66 car','1 car'],
    ['two weeks later a ship','1 boat'],['two people in a boat','1 boat'],['ducklings','2 bird'],['snowmen','2 snowman']
  ],counted)
  all([['no cats',[]],['no more rain',[]],['a night without the moon',[]],['zero cats',[]],['0 cats',[]],['no dogs, one cat',['cat']]])
})
test('A colour in front of a thing is the colour of its paper',()=>{
  const dyed=line=>understand(line).map(k=>`${k.count} ${k.colour??'own'} ${k.id}`).join(', ')
  all([
    ['a red car','1 red car'],['two black cats','2 black cat'],['a big red balloon','1 red balloon'],['a car','1 own car'],['Three tiny WHITE birds','3 white bird'],
    ['a red paper boat','1 red boat'],['a green sports car','1 green car'],['a yellow hot-air balloon','1 yellow balloon'],['a blue whale','1 blue whale'],['pink tulips','2 pink flower'],
    ['a red rose','1 red flower'],['a gold fish','1 gold fish'],['a goldfish','1 own fish'],['a gray cat and a grey dog','1 grey cat, 1 grey dog'],['a dark blue car','1 blue car'],
    ['a light blue car','1 blue car'],['my silver rocket','1 silver rocket'],['a dozen gold stars',`${many} gold star`],['no red cars, one brown dog','1 brown dog'],
    // The first of two.
    ['a red and blue kite','1 red kite'],['three red and blue kites','3 red kite'],['a black-and-white cat','1 black cat'],['a blue-green car','1 blue car'],
    ['a black & white cat','1 black cat'],['a red, white and blue kite','1 red kite'],['three red, white and blue kites','3 red kite'],['red, blue car','1 blue car'],
    ['a green and a red car','1 red car'],['cats & dogs','2 own cat, 2 own dog'],['fish & chips',''],
    // Every thing has its own.
    ['a red car, a blue boat and a cat','1 red car, 1 blue boat, 1 own cat'],['red car blue car','1 red car, 1 blue car'],['a purple cat on an orange bench','1 purple cat, 1 orange bench'],
    // The town keeps the film's colours.
    ['a red house on a green hill','1 own house, 1 own hill'],['white snow','1 own snow'],
    // The colour of something else.
    ['the car is red','1 own car'],['a red scarf for the cat','1 own cat'],['red, car','1 own car'],['fast and red car','1 red car'],['roses are red, violets are blue','2 own flower'],
    ['a coloured kite','1 own kite'],['a redder car','1 own car']
  ],dyed)
  for(const line of ['red','blue and gold','a red scarf','the orange was sweet','black and white','greenish','goldsmith','a light blue'])assert.deepEqual(understand(line),[],line)
  assert.deepEqual(understand('Two  BLACK cats'),[{word:'cats',id:'cat',from:11,to:15,count:2,colour:'black'}])
  assert.ok(!('colour' in understand('a cat')[0])&&!('colour' in understand('a red house')[0]))
  for(const c of ['red','orange','yellow','gold','green','blue','purple','pink','brown','black','white','grey','silver'])assert.equal(understand(`a ${c} car`)[0].colour,c)
})
test('A name inside another word is left alone',()=>{
  for(const line of ['carpet','catalogue','starting','started again','concatenate','education','scar','caravan','dogma','hotdogs','boatswain','fishing','selfish','kites_and','bookkeeping',
    'castled','rocked','flowed','shipment','leadership','birthday','whaling','tentative','content','intent','benchmark','starboard','treehouses','brainstorm','lightning','delight',
    'highlight','moonshine','trainer','explained','aeroplanist','snowdonia','cart','care','cars1','cat5','x2dog'])assert.deepEqual(understand(line),[],line)
})
test('Real words one letter from a name are not taken for slips',()=>{
  for(const line of ['cattle','bridle','brides','Bridget','beaches','bunches','candies','clamping','collide','Collins','dailies','flowery','gallon','marker','orchard','racket','rocker','sailing','saloon',
    'sampling','scream','showing','showman','streaks','widows','winnow','retrieve','places','rackets','whether','weather'])assert.deepEqual(understand(line),[],line)
})
test('The same words about something else stay handwriting',()=>{
  for(const line of ['ship it','please ship the release','I book a table','how to train your model','light blue','a very light lunch','the sun rose','prices rose 5%','a five-star hotel','rocket science',
    'the context window is full','a decision tree','the control plane','star wars','hot dogs','a cat scan','run of the mill','she trains every day','he books a room','you should star this',
    'jet lag'])assert.deepEqual(understand(line),[],line)
  all([['a red rose',['flower']],['the ship that sailed',['boat']],['the old train my father drove',['train']],['my book is open',['book']],['let there be light',['light']],['learn to fish',['fish']]])
})
test('Addresses, handles and file names stay handwriting',()=>{
  for(const line of ['robin@example.com','https://example.com/cat','www.boat.example','@kitten','castle.png','cat.com'])assert.deepEqual(understand(line),[],line)
  all([['see cat.com, or a dog',['dog']]])
})
test('Other scripts, accents, emoji and marks do no harm',()=>{
  for(const line of ['','   ','\n\t','...','猫が橋を渡る','قطة على الجسر','кошка на мосту','गाँव में बिल्ली','고양이','\u{1F680}\u{1F408}','\u{1F468}\u200D\u{1F469}\u200D\u{1F467}','\uD83D','\0','--','\'\'\'','’s'])
    assert.deepEqual(understand(line),[],JSON.stringify(line))
  all([['ｃａｔ',['cat']],['un château',['castle']],['cha\u0302teau',['castle']],['猫 cat ねこ',['cat']]])
})
test('The places are offsets into the line exactly as it was typed',()=>{
  for(const line of ['  Two  CATS, and a hot-air balloon!','\u{1F408}\u{1F408} my cat\u{1F408} ran','cha\u0302teau by the river','The cat’s hat','the dog\'s boat\n and a kite','ｃａｔ and dog']){
    const found=understand(line);assert.ok(found.length,line);let end=0
    for(const k of found){assert.equal(line.slice(k.from,k.to),k.word);assert.ok(k.from>=end&&k.to>k.from);assert.ok(k.count>=1&&k.count<=many&&Number.isInteger(k.count));end=k.to}
  }
  assert.deepEqual(understand('The cat’s hat').map(k=>k.word),['cat'])
  assert.deepEqual(understand('a hot-air balloon!').map(k=>k.word),['hot-air balloon'])
  assert.deepEqual(understand('\u{1F408}\u{1F408} my Cat')[0],{word:'Cat',id:'cat',from:8,to:11,count:1})
})
test('A pasted book is cut short and quick to read',()=>{
  const start=performance.now()
  for(const line of ['cat '.repeat(5e4),'a'.repeat(2e5),'umbrelka '.repeat(2e4),'two '.repeat(5e4),"'".repeat(1e5),'a-'.repeat(1e5),' '.repeat(2e5),'\u{1F408}'.repeat(5e4)]){
    const found=understand(line);assert.ok(found.length<=1000)
    for(const k of found)assert.equal(line.slice(k.from,k.to),k.word)
  }
  assert.ok(performance.now()-start<2000)
  // The limit falls inside this word.
  assert.deepEqual(understand('x '.repeat(1996)+' dog catalogue').map(k=>k.word),['dog'])
})
test('The same line always gives the same answer',()=>assert.deepEqual(understand('two cats and a boat'),understand('two cats and a boat')))
