import type { Cell, Row } from 'write-excel-file/browser'
import { months, weekdays } from '../data/calendar'
import { names } from '../data/nurses'
import type { Mode, ScheduleDay } from '../types'
import { dayOfWeek, shiftCode } from './shift'

// สีเดียวกับ index.css
const tagStyles = {
  m: { backgroundColor: '#fef0ce', textColor: '#805715' },
  a: { backgroundColor: '#deedf9', textColor: '#235e91' },
  n: { backgroundColor: '#e9e3f7', textColor: '#62448f' },
  o: { backgroundColor: '#e8edf1', textColor: '#516071' },
}

const border = { borderStyle: 'thin', borderColor: '#e2e7ef' } as const
const center = { ...border, align: 'center', alignVertical: 'center' } as const
const head = { ...center, backgroundColor: '#f1f5f9', fontWeight: 'bold' } as const

/** นำออกตารางเวรรายบุคคลของเดือนที่เลือก (ทุกคน ไม่ขึ้นกับคำค้นหา) */
export async function exportMonthToExcel(rows: ScheduleDay[], month: number, year: number, mode: Mode) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const columnCount = rows.length + 3

  const title: Row = [
    { value: `ตารางเวรห้องผ่าตัด · ${months[month]} ${year}`, fontWeight: 'bold', fontSize: 14, columnSpan: columnCount },
  ]

  const header: Row = [
    { ...head, value: 'รายชื่อ', align: 'left' },
    ...rows.map((s, j): Cell => ({
      ...head,
      value: `${j + 1}\n${weekdays[dayOfWeek(s)]}`,
      wrap: true,
      height: 32,
      ...(s.h ? { textColor: '#a04c58' } : {}),
    })),
    ...['ทำงาน', 'หยุด'].map((value): Cell => ({ ...head, value })),
  ]

  const body = names.map((name, i): Row => {
    const codes = rows.map((s) => shiftCode(i, s, mode))
    const off = codes.filter(([value]) => value === '0').length

    return [
      { ...border, value: name },
      ...codes.map(([value, colorClass]): Cell => ({
        ...center,
        ...tagStyles[colorClass[0] as keyof typeof tagStyles],
        value,
      })),
      ...[rows.length - off, off].map((value): Cell => ({ ...center, value })),
    ]
  })

  await writeXlsxFile([title, header, ...body], {
    sheet: `${months[month]} ${year}`,
    columns: [{ width: 22 }, ...rows.map(() => ({ width: 5 })), { width: 8 }, { width: 8 }],
    stickyRowsCount: 2,
    stickyColumnsCount: 1,
    orientation: 'landscape',
  }).toFile(`NurseFlow_${year}_${String(month + 1).padStart(2, '0')}.xlsx`)
}
