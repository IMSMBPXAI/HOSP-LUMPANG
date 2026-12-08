import { useRef, useState } from 'react'
import Calendar from './components/Calendar'
import DayDetail from './components/DayDetail'
import Footnote from './components/Footnote'
import Header from './components/Header'
import Legend from './components/Legend'
import RosterTable from './components/RosterTable'
import Toolbar from './components/Toolbar'
import { years } from './data/calendar'
import { exportMonthToExcel } from './lib/exportExcel'
import { rowsOfMonth } from './lib/shift'
import type { Mode } from './types'

// ใช้โหมดหยุดเท่ากันเป็นค่าแสดงผลชั่วคราว
const mode: Mode = 'balanced'

export default function App() {
  const [year, setYear] = useState(years[0])
  const [month, setMonth] = useState(0)
  const [day, setDay] = useState(1)
  const [query, setQuery] = useState('')
  const sheetRef = useRef<HTMLDivElement>(null)

  const rows = rowsOfMonth(month)

  const changeMonth = (next: number) => {
    setMonth(next)
    setDay(1)
  }

  // เลือกวันในปฏิทินแล้วเลื่อนตารางรายบุคคลไปที่คอลัมน์ของวันนั้น (155 = ความกว้างคอลัมน์ชื่อ)
  const selectDay = (next: number) => {
    setDay(next)
    const sheet = sheetRef.current
    const column = sheet?.querySelector<HTMLElement>(`[data-col="${next}"]`)
    if (sheet && column) sheet.scrollLeft = Math.max(0, column.offsetLeft - 155)
  }

  return (
    <>
      <Header />
      <main>
        <h1>ตารางเวรห้องผ่าตัด</h1>
        <section className="panel">
          <Toolbar
            month={month}
            year={year}
            onMonthChange={changeMonth}
            onYearChange={setYear}
            onExport={() => void exportMonthToExcel(rows, month, year, mode)}
          />
          <Calendar rows={rows} selectedDay={day} onSelectDay={selectDay} />
          <Legend />
        </section>
        <DayDetail day={day} month={month} year={year} schedule={rows[day - 1]} />
        <RosterTable
          rows={rows}
          selectedDay={day}
          mode={mode}
          query={query}
          onQueryChange={setQuery}
          scrollRef={sheetRef}
        />
        <Footnote />
      </main>
    </>
  )
}
