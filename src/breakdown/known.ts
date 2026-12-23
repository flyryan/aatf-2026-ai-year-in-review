import type {ModelId} from './models.ts'

// What the town makes of a typed line. It is a word list and a few rules, it
// runs in the page, and nothing leaves it.
export type TownId='hill'|'house'|'light'|'rain'|'road'|'bridge'|'school'|'shop'|'tree'|'moon'|'snow'|'train'|'plane'|'river'
export type KnownId=ModelId|TownId
export type Colour='red'|'orange'|'yellow'|'gold'|'green'|'blue'|'purple'|'pink'|'brown'|'black'|'white'|'grey'|'silver'
// from and to are offsets into the line as it was typed. count is how many
// were asked for, up to many. colour is there when one was typed in front of
// something new: the town's own things keep the film's colours.
export type Known={word:string,id:KnownId,from:number,to:number,count:number,colour?:Colour}
export const many=5
// Nobody types a line longer than this. The rest of a pasted page is left alone.
const reach=4000

// One word or a few, in the singular. The plural is worked out below.
const names:Record<KnownId,string>={
  boat:`boat, ship, sailboat, sail boat, sailing boat, sailing ship, paper boat, rowboat, row boat, rowing boat, fishing boat, tugboat, tug boat, steamboat,
    lifeboat, speedboat, houseboat, yacht, dinghy, canoe, kayak, gondola, ferry, schooner, galleon`,
  lighthouse:'lighthouse, light house, beacon',
  snowman:'snowman, snow man, snowwoman, snow woman, snowperson, snow person',
  star:'star, shooting star, falling star, north star, starlight, constellation',
  bird:`bird, birdie, crane, paper crane, origami crane, songbird, bluebird, blackbird, hummingbird, sparrow, robin, seagull, gull, dove, pigeon, swan, goose,
    duck, duckling, heron, stork, owl, eagle, crow, raven, finch, wren`,
  fish:'fish, fishy, goldfish, clownfish, catfish, swordfish, koi, carp, trout, salmon, minnow, guppy, school of fish, shoal of fish',
  cat:'cat, kitty, kitten, kitty cat, kittycat, pussycat, pussy cat, tomcat, tabby, tabby cat, moggy, feline',
  dog:`dog, doggy, doggie, doggo, puppy, puppy dog, pup, hound, mutt, labrador, retriever, golden retriever, beagle, poodle, terrier, corgi, dachshund, spaniel,
    collie, sheepdog`,
  windmill:'windmill, wind mill, mill, flour mill, wind turbine',
  balloon:'balloon, hot air balloon, air balloon, airship, blimp, zeppelin',
  rocket:'rocket, rocketship, rocket ship, spaceship, space ship, spacecraft, space rocket, space shuttle, starship',
  castle:'castle, sandcastle, sand castle, palace, fortress, citadel, chateau',
  flower:`flower, sunflower, sun flower, wildflower, wild flower, tulip, daisy, rose, poppy, lily, daffodil, dandelion, marigold, bluebell, orchid, blossom,
    bloom, bouquet, posy, bunch of flowers, garden, flower garden`,
  tent:'tent, campfire, camp fire, bonfire, campsite, camp, camping, teepee, tepee, tipi, wigwam, yurt, marshmallow',
  bench:'bench, park bench, street lamp, streetlamp, street light, streetlight, lamppost, lamp post, lamp, lantern',
  kite:'kite',
  umbrella:'umbrella, parasol, brolly, rain boot, wellington boot, welly, wellie',
  book:'book, storybook, story book, picture book, pop up book, popup book, library, dictionary, notebook',
  car:'car, automobile, motor car, motorcar, race car, racing car, sports car, toy car, police car, hatchback, taxi, taxi cab',
  whale:'whale, blue whale, humpback, humpback whale, sperm whale, killer whale, orca, beluga',
  hill:'hill, hillside, hilltop, hill top, mountain, mound, knoll',
  house:'house, home, cottage, cabin, log cabin, hut, bungalow, farmhouse',
  light:'light, window, candle',
  rain:'rain, raining, rainy, raindrop, rain drop, rainstorm, thunderstorm, storm, drizzle, downpour',
  road:'road, street, path, lane, pathway, footpath, trail, highway',
  bridge:'bridge, footbridge, drawbridge',
  school:'school, schoolhouse, school house, kindergarten',
  shop:'shop, store, bakery, baker, bread, bread shop, bookshop, book shop, bookstore, book store, coffee shop, cafe, market, grocery store, patisserie',
  tree:`tree, pine, pine tree, fir, fir tree, christmas tree, xmas tree, oak, oak tree, spruce, evergreen, willow, birch, sapling, forest, rainforest, rain forest,
    woods`,
  moon:'moon, moonlight, moonrise, crescent, crescent moon, full moon, paper moon',
  snow:'snow, snowing, snowy, snowflake, snow flake, snowfall, snowstorm, snow storm, snowball, blizzard',
  train:'train, steam train, railway, railroad, locomotive, steam engine, tram, choo choo',
  plane:'plane, airplane, aeroplane, aircraft, paper plane, paper airplane, paper aeroplane, jet, glider',
  river:'river, stream, creek, brook, canal'
}
// Plurals no rule finds, and words that are the same for one and for many.
const odd:Record<string,string>={fish:'fishes',goose:'geese',chateau:'chateaux',snowman:'snowmen','snow man':'snow men',snowwoman:'snowwomen','snow woman':'snow women',
  snowperson:'snowpeople','snow person':'snow people'}
const words=(s:string)=>new Set(s.trim().split(/\s+/))
const phrases=(s:string)=>s.split(',').map(p=>p.trim().replace(/\s+/g,' '))
const same=words('fish goldfish clownfish catfish swordfish koi carp trout salmon aircraft spacecraft')
// One word for a crowd of them.
const crowd=words('forest woods rainforest school shoal')
const last=(s:string)=>s.slice(s.lastIndexOf(' ')+1)
function plural(s:string){
  if(odd[s])return odd[s]
  if(same.has(last(s))||/^(camping|raining|rainy|snowing|snowy|woods|bunch of .*)$/.test(s))return s
  return /(s|x|z|ch|sh)$/.test(s)?s+'es':/[^aeiou]y$/.test(s)?s.slice(0,-1)+'ies':s+'s'
}
// These are about something else, so they use up their words.
const other=new Set(phrases(`star wars, star trek, rock star, pop star, film star, movie star, star player, star rating, star sign, fish and chips, hot dog, hot dogs,
  cat scan, cat walk, rocket science, rocket scientist, rain check, light year, light years, light speed, speed of light, light switch, bench press, run of the mill,
  home page, home run, home screen, home work, house music, cable car, control plane, data plane, app store, play store, file path, critical path, career path,
  attack path, train of thought, whale of a time, bird s eye, bird flu, decision tree, binary tree, search tree, syntax tree, tree search, tree of thoughts,
  random forest, live stream, data stream, value stream, storm drain, brain storm, tower crane, boot camp, book value, trail mix, wall street, duck typing,
  context window, context windows, time window, bridge loan, rose tinted, jet lag, jet black`))

// n is how many the word means when no number comes with it: a plural says two.
type Entry={id:KnownId,n:number,either:boolean}
const list=new Map<string,Entry>()
for(const [id,all] of Object.entries(names) as [KnownId,string][])for(const s of phrases(all)){
  list.set(s,{id,n:crowd.has(s.split(' ')[0])&&id!=='school'?3:1,either:same.has(s)})
  const p=plural(s);if(!list.has(p))list.set(p,{id,n:2,either:false})
}
const longest=Math.max(...[...list.keys(),...other].map(s=>s.split(' ').length))

const numbers=new Map<string,number>(Object.entries({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,twenty:20,hundred:100,thousand:1000,
  million:1e6,dozen:12,both:2,couple:2,pair:2,few:3,some:3,several:4,many:5,flock:4,fleet:4,herd:4,pack:4,pod:3,litter:4,lots:5,lot:5}))
const none=words('no not none zero without never 0')
// Looking back for a number stops at these.
const stops=words('and or but by in on at with for to from is are was were be has have had then than as if when while into over under near beside behind next')
const colours=new Map<string,Colour>((['red','orange','yellow','gold','green','blue','purple','pink','brown','black','white','grey','silver'] as Colour[]).map(c=>[c,c]))
colours.set('gray','grey')
const kinds=words('new old little small big tiny paper wild single lonely lovely beautiful pretty')
const before=new Set([...words('a an the my your our his her its their this that these those another each every any some no more golden'),...kinds,...colours.keys()])
const town=words('hill house light rain road bridge school shop tree moon snow train plane river')
// Words that can also be something you do. "Ship it" is no boat.
const deeds=words('ship book train fish shop light star bridge store camp pine stream duck bench crane mill bloom blossom flower rocket balloon jet market house mound')
const doing=new Set([...deeds].map(plural)),does=words('it he she that who')
const who=words("i we they you who can could will would should must may might don't didn't i'll we'll you'll they'll i'd we'd let's lets please never always")
const what=words('it this these those my your our his her its their me us the a an some more everything')
// "Light blue", "light rain", "very light".
const pale=words('blue green red pink grey gray brown yellow purple orange teal rain snow breeze wind touch lunch reading work weight as enough')
const quite=words('very so too as quite how')

// Real words one letter away from a name on the list. They are not slips.
const real=words(`beadle beadles bridged bridger bridget bridle bridles brides beaches beeches belches benched bunches bitches birched bacons candies candled capping carping champing
  clamping cramping castes castled cattle chapeau clownish collide collides collier colliers collin collins coolie coolies cottager cottagers dailies dairies dodgies drizzled
  drizzly ducking ferried filches flinches finched flowed flowery gallon gallons gilder gilders glided glides goldish housecoat housecoats kitted marked marker markers palate
  palates places racket rackets raiding railing raising reining rickets rocked rocker rockers ruining retrieve retrieved retrieves sailing sailings saloon saloons
  sampling samplings sapping scream screams showing showman slowing snoring sowing stowing spruced steams stapling streak streaks tubbies wallow wallows widows willie willowy
  winnow winnows`)

// An address, a file name or a handle is left alone.
const address=/:\/\/|@\S|^www\.|\.(com|org|net|edu|gov|io|ai|dev|app|js|ts|py|html?|md|pdf|png|jpe?g|svg|mp[34])\b/i
type Token={text:string,from:number,to:number,joined:boolean,listed:boolean}
const plain=(s:string)=>s.normalize('NFKD').replace(/\p{M}+/gu,'').toLowerCase().replace(/[’‘ʼ]/g,"'")
function tokens(line:string){
  // A word cut in half by the limit is no word.
  const text=line.length>reach?line.slice(0,reach).replace(/\S*$/,''):line,out:Token[]=[]
  let end=0
  // joined: only a space or a hyphen stands between this word and the last.
  // listed: only a comma does.
  const add=(word:string,from:number)=>{
    const gap=out.length?text.slice(end,from):'.'
    out.push({text:word,from,to:from,joined:/^(\s+|[-‐‑])$/.test(gap),listed:/^,\s*$/.test(gap)})
  }
  for(const chunk of text.matchAll(/\S+/g)){
    const at=chunk.index!
    if(address.test(chunk[0])){add('',at);end=out[out.length-1].to=at+chunk[0].length;continue}
    for(const m of chunk[0].matchAll(/[\p{L}\p{M}\p{N}_]+(?:['’‘ʼ][\p{L}\p{M}]+)*|&/gu)){
      add(m[0]==='&'?'and':plain(m[0]),at+m.index!);end=out[out.length-1].to=at+m.index!+m[0].length
    }
  }
  return out
}
// "The cat's hat" is about a cat, and only the cat is coloured in.
const stem=(s:string)=>s.endsWith("'s")?s.slice(0,-2):s

// One slip of the finger: a letter missing, extra, wrong or swapped with the next.
function slip(a:string,b:string){
  if(Math.abs(a.length-b.length)>1)return false
  let i=0;while(i<a.length&&a[i]===b[i])i++
  if(a.length>b.length)return a.slice(i+1)===b.slice(i)
  if(a.length<b.length)return a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
}
const long=[...list].filter(([s,e])=>!s.includes(' ')&&s.length>(e.n===2?6:5)).map(([s])=>s)
// Long words only, and only when the first letter is right: short ones have too
// many neighbours that mean something.
function guess(s:string){
  if(s.length<6||s.length>16||!/^[a-z]+$/.test(s)||real.has(s))return
  const k=long.find(k=>k[0]===s[0]&&slip(s,k))
  return k?list.get(k):undefined
}

// The longest name wins, so that a light house is one thing.
function find(all:Token[],i:number):[number,Entry?]{
  for(let n=Math.min(longest,all.length-i);n>0;n--){
    const part=all.slice(i,i+n)
    if(part.some((t,j)=>!t.text||j>0&&!t.joined))continue
    const key=stem(part.map(t=>t.text).join(' '))
    if(other.has(key.replace(/'/g,' ')))return [n]
    const hit=list.get(key)??(n===1?guess(key):undefined)
    if(hit)return [n,hit]
  }
  return [1]
}
// A few words are a thing in one line and something else in the next.
function thing(all:Token[],i:number){
  const w=stem(all[i].text),p=all[i].joined?all[i-1].text:'',f=all[i+1]?.joined?all[i+1].text:''
  if(w==='light'&&(pale.has(f)||quite.has(p)))return false
  // The sun rose. A rose is another matter.
  if(w==='rose')return p?before.has(p)||numbers.has(p)||/^(and|or|of|with|like)$/.test(p):!f
  // Five-star is a rating.
  if(w==='star'&&/^(\d+|two|three|four|five|six|seven)$/.test(p))return false
  if(doing.has(w)&&!deeds.has(w))return !does.has(p)
  if(!deeds.has(w))return true
  if(who.has(p)||p==='to'&&what.has(f))return false
  if(!what.has(f))return true
  // "The train my father drove" is a train. "Train my dog" is not.
  for(let j=i,k=0;k<3&&all[j].joined;j--,k++)if(before.has(all[j-1].text)||numbers.has(all[j-1].text))return true
  return false
}
// The colour in front of a thing, and where the words about it begin. Of a red
// and blue kite it is the red one, and of a red, white and blue one as well.
function dye(all:Token[],i:number){
  let colour:Colour|undefined,at=i,both=false
  for(let j=i;all[j].joined||both&&all[j].listed&&colours.has(all[j-1].text);j--){
    const w=all[j-1].text
    if(colours.has(w)){colour=colours.get(w);at=j-1}
    else if(colour?w==='and'&&at===j&&all[j-1].joined&&colours.has(all[j-2].text):kinds.has(w))both=!!colour
    else break
  }
  return {colour,at}
}
// The number can stand a few words in front: two very small cats.
function howMany(all:Token[],i:number,e:Entry){
  const one=e.n===1&&!e.either
  let near=true,counting=true
  for(let j=i,k=0;k<4&&all[j].joined;j--,k++){
    const w=all[j-1].text,n=/^\d{1,9}$/.test(w)?Number(w):numbers.get(w)
    if(near&&none.has(w))return 0
    if(n!==undefined){
      if(!counting)break
      // Some house on a hill is one house, and so is a two storey house.
      return one&&(!near||n>many||/^(some|many|lots?)$/.test(w))?1:Math.min(many,n)
    }
    if(stops.has(w)||list.has(w))break
    if(/^(a|an|each|every|another)$/.test(w))counting=false
    else if(w!=='of'&&!before.has(w))near=false
  }
  return e.n
}

// The words of a line that the town can fold, in the order they were typed.
export function understand(text:string):Known[]{
  const all=tokens(text),out:Known[]=[]
  for(let i=0;i<all.length;){
    const [n,hit]=find(all,i)
    if(hit&&(n>1||thing(all,i))){
      const end=all[i+n-1],from=all[i].from,to=end.to-(end.text.length-stem(end.text).length)
      const {colour=n>1?colours.get(all[i].text):undefined,at}=dye(all,i),count=howMany(all,at,hit)
      if(count)out.push({word:text.slice(from,to),id:hit.id,from,to,count,...colour&&!town.has(hit.id)&&{colour}})
    }
    i+=n
  }
  return out
}
