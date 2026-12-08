// Logic การจัดเวร ย้ายมาจากต้นฉบับแบบตรงตัว ห้ามแก้เงื่อนไขหรือลำดับ
import { extraMorning, schedule } from '../data/schedule'
import type { Mode, ScheduleDay, ShiftCode } from '../types'

const dateIndex: Record<string, number> = Object.fromEntries(schedule.map((r, i) => [r.date, i]))

export const rowsOfMonth = (month: number) =>
  schedule.filter((s) => Number(s.date.slice(5, 7)) === month + 1)

export const dayOfWeek = (s: ScheduleDay) => new Date(s.date + 'T12:00:00').getDay()

/** คืนค่า [รหัสเวร, class สี] ของพยาบาลลำดับ i ในวัน s */
export function shiftCode(i: number, s: ScheduleDay, mode: Mode): [ShiftCode, string] {
  if (s.n.includes(i)) return ['ด', 'n']
  if (s.m.includes(i)) return ['ช', 'm']
  if (s.a.includes(i)) return ['บ', 'a']
  if (s.h || (mode === 'balanced' && s.offBalanced.includes(i))) return ['0', 'o']
  if (i >= 47) return ['ด', 'n draft']
  return extraMorning[mode][dateIndex[s.date]].includes(i) ? ['ช', 'm draft'] : ['บ', 'a draft']
}
