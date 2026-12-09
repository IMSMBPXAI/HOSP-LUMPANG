import { useEffect, useRef, useState } from 'react'
import Calendar from './components/Calendar'
import DayDetail from './components/DayDetail'
import RosterTable from './components/RosterTable'
import Sidebar, { type View } from './components/Sidebar'
import Toolbar from './components/Toolbar'
import { panel } from './components/ui'
import { years } from './data/calendar'
import { exportMonthToExcel } from './lib/exportExcel'
import { rowsOfMonth } from './lib/shift'
import { readNames } from './lib/staff'
import type { Mode } from './types'

// ใช้โหมดหยุดเท่ากันเป็นค่าแสดงผลชั่วคราว
const mode: Mode = 'balanced'

// เมนูที่เปิดอยู่เก็บใน URL (#schedule / #roster) เพื่อให้รีเฟรชหรือกดย้อนกลับแล้วยังอยู่เมนูเดิม
const viewFromHash = (): View => (location.hash === '#roster' ? 'roster' : 'schedule')

export default function App() {
  const [view, setView] = useState<View>(viewFromHash)
  const [names, setNames] = useState(readNames)
  const [year, setYear] = useState(years[0])
  const [month, setMonth] = useState(0)
  const [day, setDay] = useState(1)
  const [query, setQuery] = useState('')
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onHashChange = () => {
      const next = viewFromHash()
      // กลับมาหน้าตารางเวร: อ่านรายชื่อใหม่ เผื่อมีการแก้ไขในหน้าจัดการรายชื่อ
      if (next === 'schedule') setNames(readNames())
      setView(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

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
    <div className={`app flex min-h-screen ${view === 'roster' ? 'roster-view h-screen' : ''} lte-860:flex-col`}>
      <Sidebar view={view} />
      <div className={`content min-w-0 flex-1${view === 'roster' ? ' flex lte-860:min-h-0' : ''}`}>
        {view === 'roster' ? (
          <iframe className="roster-frame block w-full flex-1 border-0" src="/roster.html" title="จัดการรายชื่อพยาบาล" />
        ) : (
          <main className="px-6 pt-6 pb-10 lte-600:p-3">
            <h1 className="mt-0 mb-4.5 text-title lte-600:text-title-sm">ตารางเวรห้องผ่าตัด</h1>
            <section className={`panel ${panel}`}>
              <Toolbar
                month={month}
                year={year}
                onMonthChange={changeMonth}
                onYearChange={setYear}
                onExport={() => void exportMonthToExcel(names, rows, month, year, mode)}
              />
              <Calendar rows={rows} selectedDay={day} onSelectDay={selectDay} />
            </section>
            <DayDetail day={day} month={month} year={year} schedule={rows[day - 1]} names={names} />
            <RosterTable
              names={names}
              rows={rows}
              selectedDay={day}
              mode={mode}
              query={query}
              onQueryChange={setQuery}
              scrollRef={sheetRef}
            />
          </main>
        )}
      </div>
    </div>
  )
}
