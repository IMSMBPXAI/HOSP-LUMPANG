import { Fragment } from 'react'
import { names } from '../data/nurses'

interface Props {
  title: string
  colorClass: 'm' | 'a' | 'n'
  members: number[]
}

export default function ShiftBox({ title, colorClass, members }: Props) {
  // เวรเช้าและบ่ายแบ่งทีมละ 3 คน ส่วนเวรดึกไม่แบ่งทีม
  const hasTeams = colorClass !== 'n'

  return (
    <div className="shiftbox">
      <div className={`sh ${colorClass}`}>
        {title} <span style={{ float: 'right' }}>{members.length} คน</span>
      </div>
      <div style={{ maxHeight: 270, overflow: 'auto' }}>
        {members.map((i, j) => (
          <Fragment key={i}>
            {hasTeams && j % 3 === 0 && <div className="team">ทีม {Math.floor(j / 3) + 1}</div>}
            <div className="slot">
              <span className="muted">มือ {hasTeams ? (j % 3) + 1 : j + 1}</span>
              <span>{names[i]}</span>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  )
}
