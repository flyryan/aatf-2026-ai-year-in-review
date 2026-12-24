import type {StationId} from './timing.ts'

// Where the next station stands, seen from this one: metres to the right, metres
// ahead (negative, as the visitor looks along -z), and a turn to the left.
export const leads:Record<StationId,readonly [x:number,z:number,turn:number]>={
  open:[0,-19.2,0],
  snow:[0,-25.6,0],
  pool:[0,-25.6,0],
  // One place: the same lights go on as notes.
  swirl:[0,-40,0],
  music:[0,-25.6,0],
  films:[0,-25.6,0],
  year:[0,0,0],
  names:[0,-25.6,0],
  dawn:[0,0,0]
}
// No blend of the camera at the start of these: both views are equal there.
export const joined:readonly StationId[]=['music','names']
// Half of the time in which one station's camera becomes the next one's.
export const over=1.6
