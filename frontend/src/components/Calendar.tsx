import { calendarWeekdays } from '../data/calendar'
import { dayOfWeek } from '../lib/shift'
import type { ScheduleDay } from '../types'

interface Props {
  rows: ScheduleDay[]
  selectedDay: number
  onSelectDay: (day: number) => void
}

export default function Calendar({ rows, selectedDay, onSelectDay }: Props) {
  const blanks = (dayOfWeek(rows[0]) + 6) % 7
  // เติมช่องว่างท้ายเดือนให้แถวสุดท้ายครบ 7 ช่อง ตารางจะต่อเนื่องเต็มสี่เหลี่ยม
  const trailing = (7 - ((blanks + rows.length) % 7)) % 7

  return (
    <div className="calendar">
      {calendarWeekdays.map((w) => (
        <div key={w} className="weekday">{w}</div>
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <div key={`blank-${i}`} className="blank" />
      ))}
      {rows.map((s, i) => (
        <button
          key={s.date}
          className={`day ${s.h ? 'hol' : ''} ${selectedDay === i + 1 ? 'active' : ''}`}
          onClick={() => onSelectDay(i + 1)}
        >
          <div className="datehead">
            <b>{i + 1}</b>
            <span className="holidayname">{s.label}</span>
          </div>
          <div className="tags">
            <span className="tag m">{`ช ${s.m.length}`}</span>
            <span className="tag a">บ 6</span>
            <span className="tag n">ด 5</span>
          </div>
        </button>
      ))}
      {Array.from({ length: trailing }, (_, i) => (
        <div key={`end-${i}`} className="blank" />
      ))}
    </div>
  )
}
