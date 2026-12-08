import type { Ref } from 'react'
import { weekdays } from '../data/calendar'
import { names } from '../data/nurses'
import { dayOfWeek, shiftCode } from '../lib/shift'
import type { Mode, ScheduleDay } from '../types'

interface Props {
  rows: ScheduleDay[]
  selectedDay: number
  mode: Mode
  query: string
  onQueryChange: (query: string) => void
  scrollRef: Ref<HTMLDivElement>
}

export default function RosterTable({ rows, selectedDay, mode, query, onQueryChange, scrollRef }: Props) {
  const q = query.trim()
  const filtered = names.map((n, i) => ({ n, i })).filter((x) => x.n.includes(q))
  const countOff = (i: number) => rows.filter((s) => shiftCode(i, s, mode)[0] === '0').length
  // สถิติวันหยุดคิดจากทุกคน ไม่ขึ้นกับคำค้นหา
  const offs = names.map((_, i) => countOff(i))
  const average = (offs.reduce((x, y) => x + y, 0) / 63).toFixed(1)

  return (
    <section className="panel">
      <div className="row">
        <div>
          <h2>ตารางเวรรายบุคคล</h2>
          <span className="muted">
            {`${filtered.length} รายชื่อ · หยุด ${Math.min(...offs)}–${Math.max(...offs)} วัน/คน · เฉลี่ย ${average} วัน`}
          </span>
        </div>
        <input
          className="search"
          placeholder="ค้นหาชื่อพยาบาล"
          aria-label="ค้นหาชื่อพยาบาล"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
        />
      </div>
      <div className="scroll" ref={scrollRef}>
        <table>
          <thead>
            <tr>
              <th className="name">รายชื่อ</th>
              {rows.map((s, j) => (
                <th
                  key={s.date}
                  data-col={j + 1}
                  className={selectedDay === j + 1 ? 'focus' : ''}
                  style={s.h ? { color: '#a04c58' } : undefined}
                >
                  {j + 1}
                  <br />
                  <small>{weekdays[dayOfWeek(s)]}</small>
                </th>
              ))}
              <th>ทำงาน</th>
              <th>หยุด</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(({ n, i }) => (
              <tr key={i}>
                <td className="name">{n}</td>
                {rows.map((s, j) => {
                  const [value, colorClass] = shiftCode(i, s, mode)
                  const title = colorClass.includes('draft')
                    ? 'ประเภทเวรสมมุติ ยังไม่ใช่การจัดตำแหน่งจริง'
                    : value === '0'
                      ? 'วันหยุด'
                      : 'จัดตำแหน่งมือแล้ว'
                  return (
                    <td key={s.date} className={j + 1 === selectedDay ? 'focus' : ''}>
                      <span className={`tag ${colorClass}`} title={title}>{value}</span>
                    </td>
                  )
                })}
                <td>{rows.length - offs[i]}</td>
                <td>{offs[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
