// Elapsed hours on a single dial. Only the rewind departs from 30 h/s.
// The short film and the offline editorial reader use the same function.
export function fermatAt(seconds) {
  const t = Math.max(0, seconds)
  if (t < 8.8) return {phase: 'september', hours: t * 30, november: false}
  if (t < 10) return {phase: 'hold', hours: 264, november: false}
  if (t < 11.8) {
    const p = (t - 10) / 1.8
    return {phase: 'rewind', hours: 264 * (1 - p*p*(3 - 2*p)), november: false}
  }
  if (t < 13) return {phase: 'reset', hours: 0, november: true}
  if (t < 14) return {phase: 'november', hours: (t - 13) * 30, november: true}
  return {phase: 'done', hours: 30, november: true}
}
