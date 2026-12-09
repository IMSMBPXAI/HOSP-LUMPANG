export default function Header() {
  return (
    <header>
      <div className="logo">✚</div>
      <div>
        <strong style={{ fontSize: 20 }}>NurseFlow</strong>
        <div className="muted">ห้องผ่าตัด</div>
      </div>
      <a className="header-link" href="/roster.html">
        จัดการรายชื่อพยาบาล
      </a>
    </header>
  )
}
