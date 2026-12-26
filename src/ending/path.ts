import type {StationId} from './timing.ts'

// Where the next station stands, seen from this one: metres to the right, metres
// ahead (negative, as the visitor looks along -z), and a turn to the left.
export const leads:Record<StationId,readonly [x:number,z:number,turn:number]>={
  open:[0,-19.2,0],
  // Its strings and its bridge stand 16 m before that place, the city beyond them.
  snow:[0,-41.6,0],
  // One place: over the same city it gets dark, and the lights of its windows
  // become the whirlpool. A point has the same numbers in all three.
  music:[0,0,0],
  swirl:[0,0,0],
  pool:[0,-25.6,0],
  // The windows stand in half a step up to here. Over the lamp they are whole again.
  films:[0,-28.8,0],
  lamp:[0,-22.4,0],
  year:[0,0,0],
  names:[0,-25.6,0],
  dawn:[0,0,0]
}
// No blend of the camera at the start of these: both views are equal there.
export const joined:readonly StationId[]=['swirl','pool','names']
// Half of the time in which one station's camera becomes the next one's.
export const over=1.6
// Who is seen longer or shorter than that before and after its own time. Each station says so
// itself, but only once it is built, and after a jump somebody has to know before.
export const reach:Partial<Record<StationId,{readonly early?:number,readonly late?:number}>>={
  open:{early:0},snow:{late:3.4},music:{early:4,late:0},pool:{late:1.2},films:{late:2.9},lamp:{late:3.2},year:{late:0},names:{early:0}
}
