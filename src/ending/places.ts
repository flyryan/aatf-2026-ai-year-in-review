import type {StationId} from './timing.ts'
import type {Make} from './station.ts'

// A folder with an index.ts that exports `make` is a station. Each comes by
// itself, so that a broken one only leaves its own place empty.
const found=import.meta.glob<{make:Make}>(['./*/index.ts','!./landing/index.ts','./world/look.ts'])
export const finder=(id:StationId)=>found[(id as string)==='look'?'./world/look.ts':'./'+id+'/index.ts']
