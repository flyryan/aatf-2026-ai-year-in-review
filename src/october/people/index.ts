export {tip} from './screens.ts'
export {printer} from './printer.ts'
export {letter,scion} from './paper.ts'
export {cornhole} from './court.ts'
export {patient} from './care.ts'
export {diagnosis} from './diagnosis.ts'
export {hiring,php} from './ledger.ts'

export const assets:Record<string,string[]>={
  tip:['people-station'],
  printer:['people-bench','people-maker','people-head'],
  letter:['people-appeal'],
  scion:['people-exchange'],
  cornhole:['people-gym','people-player','people-apollo'],
  patient:['people-clinic','people-reader'],
  hiring:['people-reception'],
  php:['people-midnight'],
  diagnosis:['people-archive']
}
