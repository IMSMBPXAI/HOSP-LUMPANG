// ประเภทเวรและตำแหน่งมือของพยาบาลแต่ละคนในแต่ละวัน อ่านจากตารางเวรที่มีอยู่ (ไม่คำนวณตารางใหม่)
// ใช้กติกาเดียวกับกล่องเวรในหน้าตารางเวร (ShiftBox):
//   เวรเช้า/เวรบ่าย แบ่งทีมละ 3 คน มือ = ลำดับในทีม (1–3)
//   เวรดึก ไม่แบ่งทีม มือ = ลำดับในเวร (1–5)
// ลำดับความสำคัญเหมือน shiftCode: เวรดึก > เวรเช้า > เวรบ่าย
import { slotCount } from '../data/nurses.ts'
import { schedule } from '../data/schedule.ts'

/**
 * คืนค่าแมปจากวันที่ (YYYY-MM-DD ปี ค.ศ.) เป็นข้อความยาว slotCount × 2 ตัว
 * พยาบาลลำดับ (slot) i ใช้ตัวอักษรคู่ที่ตำแหน่ง 2i และ 2i+1:
 *   ตัวแรก  'm' = เวรเช้า, 'a' = เวรบ่าย, 'n' = เวรดึก, '0' = ไม่มีมือในวันนั้น
 *   ตัวที่สอง = ตำแหน่งมือ '1'–'5' ('0' เมื่อไม่มีมือ)
 */
export function assignmentsByDate(): Record<string, string> {
  const result: Record<string, string> = {}
  for (const day of schedule) {
    const cells = new Array<string>(slotCount).fill('00')
    day.a.forEach((slot, j) => { cells[slot] = `a${(j % 3) + 1}` })
    day.m.forEach((slot, j) => { cells[slot] = `m${(j % 3) + 1}` })
    day.n.forEach((slot, j) => { cells[slot] = `n${j + 1}` })
    result[day.date] = cells.join('')
  }
  return result
}
