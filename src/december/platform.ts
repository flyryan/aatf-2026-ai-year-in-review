import {type Art,stage,spot} from './stage.ts'
import {type Next} from '../opus/arrival.ts'
import {locomotive,lamps,carriage} from '../june/train.ts'
import {pretraining} from './railway.ts'
import {google} from '../overture/plates.ts'
import {lay} from '../overture/near.ts'

// What Claude's film borrows to fold the station up around its paper train:
// the empty station as it stands on the cut, and the train that runs through it.
export const platform=(a:Art):Next=>({
  ready:()=>['engine','coach','concourse'].every(k=>a[k]?.naturalWidth),
  decode(){
    const art=['engine','coach','concourse'].map(k=>a[k])
    return google?lay(art):Promise.all(art.map(image=>image.decode())).then(()=>()=>{})
  },
  station(c,w,h){pretraining(stage(c,w,h,.3,a),false)},
  engine(c,travel){
    spot(c,-219,-5,347,38,'#150e0bd5','#20130900')
    locomotive(c,{engine:a.engine},travel,'Opus')
  },
  coach(c){carriage(c,{coach:a.coach},0)},
  lamps(c){lamps(c)}
})
