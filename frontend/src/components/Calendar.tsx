import { calendarWeekdays } from '../data/calendar'
import { dayOfWeek } from '../lib/shift'
import type { ScheduleDay } from '../types'
import { shiftColor, tag } from './ui'

interface Props {
  rows: ScheduleDay[]
  selectedDay: number
  onSelectDay: (day: number) => void
}

const day =
  'day min-h-[84px] cursor-pointer overflow-hidden rounded-none border-0 px-2 py-1.5 text-left focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent lte-600:min-h-[72px] lte-600:p-1'

export default function Calendar({ rows, selectedDay, onSelectDay }: Props) {
  const blanks = (dayOfWeek(rows[0]) + 6) % 7
  // เติมช่องว่างท้ายเดือนให้แถวสุดท้ายครบ 7 ช่อง ตารางจะต่อเนื่องเต็มสี่เหลี่ยม
  const trailing = (7 - ((blanks + rows.length) % 7)) % 7

  return (
    <div className="calendar my-[15px] grid grid-cols-7 gap-px overflow-hidden rounded-box border border-line bg-line last:mb-0">
      {calendarWeekdays.map((w) => (
        <div key={w} className="weekday bg-surface-head px-1 py-2 text-center font-semibold text-ink-weekday">{w}</div>
      ))}
      {Array.from({ length: blanks }, (_, i) => (
        <div key={`blank-${i}`} className="blank bg-surface-blank" />
      ))}
      {rows.map((s, i) => (
        <button
          key={s.date}
          // วันที่เลือก = พื้นฟ้า, วันหยุด/วันสำคัญ = พื้นชมพูอ่อน (ชี้เมาส์แล้วไม่เปลี่ยน), วันธรรมดา = พื้นขาวและเปลี่ยนสีตอนชี้เมาส์
          className={`${day}${s.h ? ' hol' : ''}${selectedDay === i + 1 ? ' active' : ''} ${selectedDay === i + 1 ? 'bg-surface-selected' : s.h ? 'bg-surface-holiday' : 'bg-white hover:bg-surface-hover'}`}
          onClick={() => onSelectDay(i + 1)}
        >
          <div className="datehead flex items-baseline justify-between gap-1">
            <b className="text-date font-semibold">{i + 1}</b>
            <span className="holidayname overflow-hidden text-ellipsis whitespace-nowrap text-micro text-ink-holiday lte-600:hidden">{s.label}</span>
          </div>
          <div className="tags mt-1.5 flex flex-wrap gap-1">
            <span className={`tag m ${tag} ${shiftColor.m}`}>{`ช ${s.m.length}`}</span>
            <span className={`tag a ${tag} ${shiftColor.a}`}>บ 6</span>
            <span className={`tag n ${tag} ${shiftColor.n}`}>ด 5</span>
          </div>
        </button>
      ))}
      {Array.from({ length: trailing }, (_, i) => (
        <div key={`end-${i}`} className="blank bg-surface-blank" />
      ))}
    </div>
  )
}
