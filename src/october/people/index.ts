export {tip,scam} from './screens.ts'
export {printer} from './printer.ts'
export {letter,scion} from './paper.ts'
export {cornhole} from './court.ts'
export {patient,diagnosis} from './care.ts'
export {hiring,php} from './ledger.ts'

export const assets:Record<string,string[]>={
  tip:['people-station'],
  printer:['people-bench','people-maker','people-head'],
  letter:['people-appeal'],
  scion:['people-exchange'],
  cornhole:['people-gym','people-player','people-apollo'],
  scam:['people-coast'],
  patient:['people-clinic','people-reader'],
  hiring:['people-reception'],
  php:['people-midnight'],
  diagnosis:['people-archive']
}
