import { months } from '../data/calendar'
import type { ScheduleDay } from '../types'
import ShiftBox from './ShiftBox'
import { headRow, panel } from './ui'

interface Props {
  day: number
  month: number
  year: number
  schedule: ScheduleDay
  names: string[]
}

export default function DayDetail({ day, month, year, schedule, names }: Props) {
  return (
    <section className={`panel ${panel}`}>
      <div className={`row ${headRow}`}>
        <h2 className="m-0 text-heading font-semibold">{day} {months[month]} {year}</h2>
        {/* ชื่อวันสำคัญจากข้อมูลเดียวกับปฏิทิน (schedule.label) ไม่มีวันสำคัญ = เว้นว่าง สีเดียวกับชื่อวันหยุดในปฏิทิน */}
        <span className="muted text-small text-ink-holiday">{schedule.label}</span>
      </div>
      <div className="details mt-3 grid grid-cols-3 gap-2.5 lte-600:grid-cols-1">
        <ShiftBox title="เวรเช้า" colorClass="m" members={schedule.m} names={names} />
        <ShiftBox title="เวรบ่าย" colorClass="a" members={schedule.a} names={names} />
        <ShiftBox title="เวรดึก" colorClass="n" members={schedule.n} names={names} />
      </div>
    </section>
  )
}
