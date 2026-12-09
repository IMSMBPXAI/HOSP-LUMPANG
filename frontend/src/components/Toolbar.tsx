import { months, years } from '../data/calendar'
import { button, headRow, periodSelect } from './ui'

interface Props {
  month: number
  year: number
  onMonthChange: (month: number) => void
  onYearChange: (year: number) => void
  onExport: () => void
}

export default function Toolbar({ month, year, onMonthChange, onYearChange, onExport }: Props) {
  return (
    <div className={`row ${headRow}`}>
      <div>
        <button className={button} aria-label="เดือนก่อน" disabled={month === 0} onClick={() => onMonthChange(month - 1)}>‹</button>{' '}
        <select className={`period-select ${periodSelect}`} aria-label="เดือน" value={month} onChange={(e) => onMonthChange(Number(e.target.value))}>
          {months.map((name, i) => (
            <option key={name} value={i}>{name}</option>
          ))}
        </select>{' '}
        <select className={`period-select ${periodSelect}`} aria-label="ปี" value={year} onChange={(e) => onYearChange(Number(e.target.value))}>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>{' '}
        <button className={button} aria-label="เดือนถัดไป" disabled={month === 11} onClick={() => onMonthChange(month + 1)}>›</button>
      </div>
      <button className={button} onClick={onExport} aria-label="นำออก Excel">Excel</button>
    </div>
  )
}
