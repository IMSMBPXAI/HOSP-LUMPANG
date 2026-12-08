export type Mode = 'base' | 'balanced'

export type ShiftCode = 'ช' | 'บ' | 'ด' | '0'

export interface ScheduleDay {
  date: string
  h: boolean
  label: string
  m: number[]
  a: number[]
  n: number[]
  offBalanced: number[]
}
