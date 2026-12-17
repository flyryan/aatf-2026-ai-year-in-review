export function fermatAt(seconds: number): {
  phase: 'september' | 'hold' | 'rewind' | 'reset' | 'november' | 'done'
  hours: number
  november: boolean
}
