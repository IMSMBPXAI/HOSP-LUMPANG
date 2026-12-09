import type { Ref } from 'react'
import { weekdays } from '../data/calendar'
import { dayOfWeek, shiftCode } from '../lib/shift'
import type { Mode, ScheduleDay } from '../types'
import { headRow, panel, searchInput, shiftColor, tag } from './ui'
import type { ShiftColorKey } from './ui'

interface Props {
  names: string[]
  rows: ScheduleDay[]
  selectedDay: number
  mode: Mode
  query: string
  onQueryChange: (query: string) => void
  scrollRef: Ref<HTMLDivElement>
}

// เซลล์ของตาราง: เส้นขวา/ล่างสีเทาอ่อน ระยะใน 7px (ความกว้างขั้นต่ำและการจัดชิดแยกตามชนิดเซลล์)
const cell = 'border-r border-b border-line p-[7px]'
const headCell = `${cell} sticky top-0 z-2 min-w-[62px] text-center font-semibold`
const nameHead = `${cell} name sticky top-0 left-0 z-3 min-w-[155px] bg-surface-head text-left font-semibold`
const nameCell = `${cell} name sticky left-0 z-1 min-w-[155px] bg-white text-left`
const dataCell = `${cell} min-w-[62px] text-center`

export default function RosterTable({ names, rows, selectedDay, mode, query, onQueryChange, scrollRef }: Props) {
  const q = query.trim()
  // เรียงชื่อ ก–ฮ เฉพาะลำดับแถวที่แสดง (เรียงบนสำเนา) ข้อมูลเวรของแต่ละแถวยังอ้างอิง slot (i) เดิมของคนนั้น
  const filtered = names
    .map((n, i) => ({ n, i }))
    .sort((a, b) => a.n.localeCompare(b.n, 'th') || a.i - b.i)
    .filter((x) => x.n.includes(q))
  const countOff = (i: number) => rows.filter((s) => shiftCode(i, s, mode)[0] === '0').length
  const offs = names.map((_, i) => countOff(i))

  return (
    <section className={`panel ${panel}`}>
      <div className={`row ${headRow}`}>
        <div>
          <h2 className="m-0 text-heading font-semibold">ตารางเวรรายบุคคล</h2>
        </div>
        <input
          className={`search ${searchInput}`}
          placeholder="ค้นหาชื่อพยาบาล"
          aria-label="ค้นหาชื่อพยาบาล"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>
      <div className="scroll mt-3 max-h-[490px] overflow-auto rounded-control border border-line-scroll" ref={scrollRef}>
        <table className="w-full border-separate border-spacing-0 whitespace-nowrap text-table">
          <thead>
            <tr>
              <th className={nameHead}>รายชื่อ</th>
              {rows.map((s, j) => (
                <th
                  key={s.date}
                  data-col={j + 1}
                  className={`${headCell}${selectedDay === j + 1 ? ' focus' : ''} ${selectedDay === j + 1 ? 'bg-surface-focus' : 'bg-surface-head'}${s.h ? ' text-ink-holiday-day' : ''}`}
                >
                  {j + 1}
                  <br />
                  <small>{weekdays[dayOfWeek(s)]}</small>
                </th>
              ))}
              <th className={`${headCell} bg-surface-head`}>ทำงาน</th>
              <th className={`${headCell} bg-surface-head`}>หยุด</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ n, i }) => (
              <tr key={i}>
                <td className={nameCell}>{n}</td>
                {rows.map((s, j) => {
                  const [value, colorClass] = shiftCode(i, s, mode)
                  const title = colorClass.includes('draft')
                    ? 'ประเภทเวรสมมุติ ยังไม่ใช่การจัดตำแหน่งจริง'
                    : value === '0'
                      ? 'วันหยุด'
                      : 'จัดตำแหน่งมือแล้ว'
                  return (
                    <td key={s.date} className={`${dataCell}${j + 1 === selectedDay ? ' focus bg-surface-focus' : ''}`}>
                      <span className={`tag ${colorClass[0]}${colorClass.includes('draft') ? ' draft' : ''} ${tag} ${shiftColor[colorClass[0] as ShiftColorKey]}`} title={title}>{value}</span>
                    </td>
                  )
                })}
                <td className={dataCell}>{rows.length - offs[i]}</td>
                <td className={dataCell}>{offs[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
