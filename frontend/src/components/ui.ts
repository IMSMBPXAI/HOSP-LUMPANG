// ชุดคลาส Tailwind ที่ใช้ซ้ำหลายคอมโพเนนต์
// ต้องเขียนเป็นสตริงเต็ม (ห้ามประกอบชื่อคลาสจากชิ้นส่วน) เพื่อให้ Tailwind สแกนเจอและสร้าง CSS ให้

/** กรอบกล่องของหน้า */
export const panel = 'mb-4 rounded-panel border border-line-panel bg-white p-4.5 lte-600:p-[11px]'

/** แถวหัวกรอบ: ซ้าย-ขวา ตัดบรรทัดได้ */
export const headRow = 'flex flex-wrap items-center justify-between gap-2.5'

/** ป้ายเวรขนาดเล็ก (ช/บ/ด/0) ใช้ในปฏิทินและตารางรายบุคคล */
export const tag = 'inline-block whitespace-nowrap rounded-tag px-1.5 py-[3px] text-small lte-600:px-1 lte-600:py-0.5 lte-600:text-micro'

/** สีประจำเวร: คีย์ตรงกับตัวแรกของรหัสสีที่ shiftCode() คืนค่า (m เช้า, a บ่าย, n ดึก, o หยุด) */
export const shiftColor = {
  m: 'bg-shift-m text-shift-m-ink',
  a: 'bg-shift-a text-shift-a-ink',
  n: 'bg-shift-n text-shift-n-ink',
  o: 'bg-shift-off text-shift-off-ink',
} as const
export type ShiftColorKey = keyof typeof shiftColor

const control = 'cursor-pointer rounded-control border border-line-control bg-white px-3 py-[7px]'

/** กรอบโฟกัสของคีย์บอร์ด (น้ำเงิน) */
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** ปุ่มทั่วไป */
export const button = `${control} ${focusRing} hover:bg-surface-hover disabled:cursor-default disabled:opacity-40`

/** ช่องเลือกเดือน/ปี: คลิกแล้วใช้ขอบเทาแทนกรอบน้ำเงิน */
export const periodSelect = `${control} focus:border-focus-period focus:outline-none`

/** ช่องค้นหา */
export const searchInput = `w-[250px] max-w-full rounded-box border border-line-control px-3 py-[9px] ${focusRing}`
