export type View = 'schedule' | 'roster'

const menu: { view: View; label: string }[] = [
  { view: 'schedule', label: 'ตารางเวร' },
  { view: 'roster', label: 'จัดการรายชื่อพยาบาล' },
]

export default function Sidebar({ view }: { view: View }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="logo">✚</div>
        <div>
          <strong style={{ fontSize: 20 }}>NurseFlow</strong>
          <div className="muted">ห้องผ่าตัด</div>
        </div>
      </div>
      <nav className="nav" aria-label="เมนูหลัก">
        {menu.map((item) => (
          <a key={item.view} href={`#${item.view}`} aria-current={view === item.view ? 'page' : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
    </aside>
  )
}
