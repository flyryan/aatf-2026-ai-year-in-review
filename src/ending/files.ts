import {pictures as dawn} from './dawn/edition.ts'
import {upright} from './shape.ts'

// Every picture and list that only the ending has, in the order it needs them.
// The site and the offline film take exactly these along (tools/overture-*.mjs).
const numbered=(name:string,n:number)=>Array.from({length:n},(_,i)=>name+(i+1))
const many=(folder:string,names:readonly string[],type='webp')=>names.map(n=>'ending/'+folder+'/'+n+'.'+type)
export const files={
  landing:[...many('landing',['room','room-night','sky','above','floor','lever','near','desk',
    'paw-left','paw-right','arm-pencil','slides','pulls','pulls-2','returns',
    ...['room','him','key','parts','eyes','lids','eye-map','glint','shade','panes'].map(n=>'close-'+n),'k-keys-night']),
    // How the paintings of him are bent while he moves.
    ...many('landing',['slides','pulls','returns'],'bin')],
  open:many('open',[...Array.from({length:12},(_,i)=>'m'+String(i+1).padStart(2,'0')),
    ...['wide','tall'].flatMap(k=>['board','him','lamp','light','page','table','leaf','tube','wall','wax','ink'].map(n=>k+'-'+n))]),
  snow:many('snow',['study','sit','first-room','keys','monitor','plate','gold','first-keys','first-skunky']),
  pool:[...many('pool',['plan'],'bin'),...many('pool',['first','study-2','study-3','study-4'])],
  music:[...many('music',['lines'],'bin'),...many('music',['skyline'])],
  films:many('films',['score','town'].flatMap(n=>['wide','phone'].map(k=>n+'-'+k))),
  lamp:many('lamp',['study','figure','figure-moves','hook','hook-moves','hook-near','film','film-moves','lever','lever-moves',
    ...['wide','phone'].flatMap(k=>['push-'+k,'push-moves-'+k,'light-'+k,'window-'+k])],'avif'),
  year:many('year',[...[0,1,2].flatMap(p=>[0,1,2,3].map(s=>'w'+p+s)),...[0,1,2,3,4,5].map(n=>'near'+n)],'avif'),
  // The company's mark and those of the two makers, each with a size of its own. Some browsers paint a drawing without one as nothing.
  names:many('names',['trendai','openai','anthropic'],'svg'),
  dawn
} as const
// Only whoever stays after the film and looks around needs these.
export const later=many('films',([['butterfly',5],['dial',3],['firstcut',2],['pencil',3],['pool',5],['proved',4],['swirl',3],['typing',4],['windmill',3]] as const)
  .flatMap(([id,n])=>numbered(id+'-',n)))
// What each part of the release carries.
export const carried=(ends:'december'|'landing'|'credits')=>ends==='december'?[]:ends==='landing'?[...files.landing]:[...Object.values(files).flat(),...later]
// A picture for another shape of screen can wait until somebody turns the phone.
export function fits(name:string,aspect:number){
  const kind=/\/(?:open\/(wide|tall)|dawn\/(wide|tall)|(?:films\/(?:score|town)|lamp\/(?:push|push-moves|light|window))-(wide|phone))-?/.exec(name)
  if(!kind)return true
  if(kind[3])return kind[3]===(upright(aspect)?'phone':'wide')
  return (kind[1]??kind[2])===(upright(aspect)?'tall':'wide')
}
