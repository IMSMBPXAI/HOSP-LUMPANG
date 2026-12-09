// ข้อมูลบุคลากรชุดเดียวกับหน้าจัดการรายชื่อ (roster.html)
// ทั้งสองหน้าอ่าน/เขียน localStorage คีย์เดียวกัน ถ้ายังไม่เคยแก้ไขจะใช้ staffSeed จาก V7.13
// การแก้ไขรายชื่อไม่ทำให้คำนวณตารางเวรใหม่: ตารางเวรยังอ้างอิง slot เดิม
import { slotCount, staffSeed, type Staff } from '../data/nurses'

export const STAFF_STORAGE_KEY = 'nurseflow-staff-v1'

/** ข้อความแทนชื่อ เมื่อคนใน slot นั้นถูกลบออกจากรายชื่อแล้ว */
export const REMOVED_NAME = '(ลบออกจากรายชื่อ)'

function loadStaff(): Staff[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STAFF_STORAGE_KEY) ?? 'null')
    if (Array.isArray(data)) return data as Staff[]
  } catch {
    // ข้อมูลในเบราว์เซอร์อ่านไม่ได้ ใช้ข้อมูลตั้งต้นแทน
  }
  return staffSeed
}

/**
 * ชื่อพยาบาลเรียงตาม slot ของตารางเวร (63 ช่อง)
 * อ่านใหม่ทุกครั้งที่เปิดเมนูตารางเวร เพื่อให้ตรงกับการแก้ไขในหน้าจัดการรายชื่อ
 */
export function readNames(): string[] {
  const staff = loadStaff()
  return Array.from({ length: slotCount }, (_, slot) => {
    const person = staff.find((p) => p.slot === slot)
    return person ? person.name : REMOVED_NAME
  })
}