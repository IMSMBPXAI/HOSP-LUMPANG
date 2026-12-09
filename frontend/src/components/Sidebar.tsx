export type View = 'schedule' | 'roster'

const menu: { view: View; label: string }[] = [
  { view: 'schedule', label: 'ตารางเวร' },
  { view: 'roster', label: 'จัดการรายชื่อพยาบาล' },
]

const navLink =
  'block whitespace-nowrap rounded-control px-3 py-[9px] text-sidebar-link no-underline hover:bg-sidebar-hover hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lte-560:px-[9px] lte-560:py-[7px] lte-560:text-table'

export default function Sidebar({ view }: { view: View }) {
  return (
    <aside className="sidebar sticky top-0 z-10 flex h-screen w-[212px] flex-none flex-col gap-6 bg-navy px-3.5 py-[18px] text-white lte-860:h-auto lte-860:w-auto lte-860:flex-row lte-860:flex-wrap lte-860:items-center lte-860:gap-x-3 lte-860:gap-y-2 lte-860:py-2.5">
      <div className="brand flex items-center gap-3 px-1">
        <div className="logo grid size-10 flex-none place-items-center rounded-logo bg-white text-logo text-navy lte-560:size-8 lte-560:text-logo-sm">✚</div>
        <div>
          <strong className="text-brand">NurseFlow</strong>
          <div className="muted text-small text-sidebar-sub lte-560:hidden">ห้องผ่าตัด</div>
        </div>
      </div>
      <nav className="nav flex flex-col gap-1 lte-860:ml-auto lte-860:flex-row" aria-label="เมนูหลัก">
        {menu.map((item) => (
          <a key={item.view} href={`#${item.view}`} className={navLink} aria-current={view === item.view ? 'page' : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
    </aside>
  )
}
