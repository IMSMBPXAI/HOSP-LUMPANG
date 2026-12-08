import { months } from '../data/calendar'
import type { ScheduleDay } from '../types'
import ShiftBox from './ShiftBox'

interface Props {
  day: number
  month: number
  year: number
  schedule: ScheduleDay
}

export default function DayDetail({ day, month, year, schedule }: Props) {
  return (
    <section className="panel">
      <div className="row">
        <h2>{day} {months[month]} {year}</h2>
        <span className="muted">{schedule.h ? 'วันหยุดปฏิทิน' : 'วันธรรมดา'} {schedule.label}</span>
      </div>
      <div className="details">
        <ShiftBox title="เวรเช้า" colorClass="m" members={schedule.m} />
        <ShiftBox title="เวรบ่าย" colorClass="a" members={schedule.a} />
        <ShiftBox title="เวรดึก" colorClass="n" members={schedule.n} />
      </div>
    </section>
  )
}
