import { Fragment } from 'react'
import { shiftColor } from './ui'

interface Props {
  title: string
  colorClass: 'm' | 'a' | 'n'
  members: number[]
  names: string[]
}

export default function ShiftBox({ title, colorClass, members, names }: Props) {
  // เวรเช้าและบ่ายแบ่งทีมละ 3 คน ส่วนเวรดึกไม่แบ่งทีม
  const hasTeams = colorClass !== 'n'

  return (
    <div className="shiftbox flex h-full flex-col overflow-hidden rounded-box border border-line-shiftbox">
      <div className={`sh ${colorClass} p-2.5 font-semibold ${shiftColor[colorClass]}`}>
        {title} <span className="float-right">{members.length} คน</span>
      </div>
      {/* ไม่จำกัดความสูง/ไม่เลื่อนภายใน: กล่องสูงตามเนื้อหา และยืดเต็มความสูงแถว grid เพื่อให้ 3 กล่องขอบล่างตรงกัน */}
      <div className="grow">
        {members.map((i, j) => (
          <Fragment key={i}>
            {hasTeams && j % 3 === 0 && <div className="team bg-surface-team px-2.5 py-[5px] text-small text-ink-team">ทีม {Math.floor(j / 3) + 1}</div>}
            <div className="slot flex justify-between gap-[7px] border-b border-line-soft px-2.5 py-[7px]">
              <span className="muted text-small text-muted">มือ {hasTeams ? (j % 3) + 1 : j + 1}</span>
              <span>{names[i]}</span>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}
