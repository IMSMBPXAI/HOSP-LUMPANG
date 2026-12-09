// รายชื่อและกลุ่มบุคลากรจาก docs/NurseFlow_2570_V7_13.html
// slot คือลำดับพยาบาลในตารางเวร ห้ามเปลี่ยน เพราะ Logic เวรอ้างอิงลำดับ (slot 47 ขึ้นไป = เวรดึก)
// role ใช้ค่าเดียวกับหน้าจัดการรายชื่อ (roster.html): 1 = Fixed มือ 2, 2 = มือ 1 สลับมือ 3, 3 = เวรดึก

export type StaffRole = 1 | 2 | 3

export interface Staff {
  id: string
  /** ลำดับพยาบาลในตารางเวร ไม่มีค่าสำหรับคนที่เพิ่มใหม่ (ยังไม่อยู่ในตารางเวร) */
  slot?: number
  prefix: string
  name: string
  role: StaffRole
}

export const roleLabels = ['Fixed มือ 2', 'มือ 1 สลับมือ 3', 'เวรดึก'] as const

/** จำนวนช่องพยาบาลในตารางเวรทดลอง */
export const slotCount = 63

export const staffSeed: Staff[] = [
  { id: 'nf-01', slot: 0, prefix: '', name: 'สิริพร', role: 1 },
  { id: 'nf-02', slot: 1, prefix: '', name: 'ธนัชชา ล.', role: 1 },
  { id: 'nf-03', slot: 2, prefix: '', name: 'เพียงเพ็ญ', role: 1 },
  { id: 'nf-04', slot: 3, prefix: '', name: 'ธนัชชา พ.', role: 1 },
  { id: 'nf-05', slot: 4, prefix: '', name: 'ชลธิชา', role: 1 },
  { id: 'nf-06', slot: 5, prefix: '', name: 'รวิสรา', role: 1 },
  { id: 'nf-07', slot: 6, prefix: '', name: 'พัชริดา', role: 1 },
  { id: 'nf-08', slot: 7, prefix: '', name: 'เมวิกา', role: 1 },
  { id: 'nf-09', slot: 8, prefix: '', name: 'ศุภกัญญา', role: 1 },
  { id: 'nf-10', slot: 9, prefix: '', name: 'พิมสวิยา', role: 1 },
  { id: 'nf-11', slot: 10, prefix: '', name: 'ปภาดา', role: 1 },
  { id: 'nf-12', slot: 11, prefix: '', name: 'สิรีธร', role: 1 },
  { id: 'nf-13', slot: 12, prefix: '', name: 'ปัทมา', role: 1 },
  { id: 'nf-14', slot: 13, prefix: '', name: 'อลิสา', role: 1 },
  { id: 'nf-15', slot: 14, prefix: '', name: 'จิราพร', role: 1 },
  { id: 'nf-16', slot: 15, prefix: '', name: 'ศุภวรรณ', role: 1 },
  { id: 'nf-17', slot: 16, prefix: '', name: 'กานต์ธิดา', role: 1 },
  { id: 'nf-18', slot: 17, prefix: '', name: 'สุดาทร', role: 1 },
  { id: 'nf-19', slot: 18, prefix: '', name: 'สุภาภรณ์', role: 1 },
  { id: 'nf-20', slot: 19, prefix: '', name: 'มธุรส', role: 1 },
  { id: 'nf-21', slot: 20, prefix: '', name: 'จิตฤทัย', role: 2 },
  { id: 'nf-22', slot: 21, prefix: '', name: 'บังอร', role: 2 },
  { id: 'nf-23', slot: 22, prefix: '', name: 'สรินธร', role: 2 },
  { id: 'nf-24', slot: 23, prefix: '', name: 'ปวีณา', role: 2 },
  { id: 'nf-25', slot: 24, prefix: '', name: 'ธมนพัณณ์', role: 2 },
  { id: 'nf-26', slot: 25, prefix: '', name: 'วรรณา', role: 2 },
  { id: 'nf-27', slot: 26, prefix: '', name: 'สุวิมล ป.', role: 2 },
  { id: 'nf-28', slot: 27, prefix: '', name: 'ภูริชญา', role: 2 },
  { id: 'nf-29', slot: 28, prefix: '', name: 'สุวิชชา', role: 2 },
  { id: 'nf-30', slot: 29, prefix: '', name: 'นันทิกานต์', role: 2 },
  { id: 'nf-31', slot: 30, prefix: '', name: 'เกวลิน', role: 2 },
  { id: 'nf-32', slot: 31, prefix: '', name: 'ฐาปนี', role: 2 },
  { id: 'nf-33', slot: 32, prefix: '', name: 'พิมพจี', role: 2 },
  { id: 'nf-34', slot: 33, prefix: '', name: 'สกุณา', role: 2 },
  { id: 'nf-35', slot: 34, prefix: '', name: 'ศรัญญา', role: 2 },
  { id: 'nf-36', slot: 35, prefix: '', name: 'ยุพาวรรณ', role: 2 },
  { id: 'nf-37', slot: 36, prefix: '', name: 'ทิพย์สุดา', role: 2 },
  { id: 'nf-38', slot: 37, prefix: '', name: 'นารี', role: 2 },
  { id: 'nf-39', slot: 38, prefix: '', name: 'ปรียานุช', role: 2 },
  { id: 'nf-40', slot: 39, prefix: '', name: 'เกศินี', role: 2 },
  { id: 'nf-41', slot: 40, prefix: '', name: 'ทิพวรรณ', role: 2 },
  { id: 'nf-42', slot: 41, prefix: '', name: 'ศุภัทรศร', role: 2 },
  { id: 'nf-43', slot: 42, prefix: '', name: 'เกวลี', role: 2 },
  { id: 'nf-44', slot: 43, prefix: '', name: 'สุวิมล ส.', role: 2 },
  { id: 'nf-45', slot: 44, prefix: '', name: 'เขมิกา', role: 2 },
  { id: 'nf-46', slot: 45, prefix: '', name: 'พัชรินทร์', role: 2 },
  { id: 'nf-47', slot: 46, prefix: '', name: 'จารุวรรณ', role: 2 },
  { id: 'nf-48', slot: 47, prefix: '', name: 'ณฐอร', role: 3 },
  { id: 'nf-49', slot: 48, prefix: '', name: 'พิมพ์ประภา', role: 3 },
  { id: 'nf-50', slot: 49, prefix: '', name: 'ผุสดี', role: 3 },
  { id: 'nf-51', slot: 50, prefix: '', name: 'สุภาพร', role: 3 },
  { id: 'nf-52', slot: 51, prefix: '', name: 'กุลธิดา', role: 3 },
  { id: 'nf-53', slot: 52, prefix: '', name: 'พีรญา', role: 3 },
  { id: 'nf-54', slot: 53, prefix: '', name: 'สุเปญญา', role: 3 },
  { id: 'nf-55', slot: 54, prefix: '', name: 'กมลชนก', role: 3 },
  { id: 'nf-56', slot: 55, prefix: '', name: 'พิสินี', role: 3 },
  { id: 'nf-57', slot: 56, prefix: '', name: 'วิภาวรรณ', role: 3 },
  { id: 'nf-58', slot: 57, prefix: '', name: 'จินดามาศ', role: 3 },
  { id: 'nf-59', slot: 58, prefix: '', name: 'ศิณีนาถ', role: 3 },
  { id: 'nf-60', slot: 59, prefix: '', name: 'ศิรินทร์ทิพย์', role: 3 },
  { id: 'nf-61', slot: 60, prefix: '', name: 'พัสตราภรณ์', role: 3 },
  { id: 'nf-62', slot: 61, prefix: '', name: 'พิมผกา', role: 3 },
  { id: 'nf-63', slot: 62, prefix: '', name: 'ศิริวรรณ', role: 3 },
]
