// วัด Typography จริงของหน้าตารางเวร + หน้าจัดการรายชื่อ (ฟอนต์ที่เรนเดอร์จริง ขนาด น้ำหนัก ความสูงบรรทัด)
// ใช้: node typo-measure.mjs <ชื่อไฟล์.json>
import { spawn } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
const OUT = process.argv[2]
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S + '/typo-prof', { recursive: true, force: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const chrome = spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), ['--headless=new', '--remote-debugging-port=9352', '--user-data-dir=' + S + '/typo-prof', 'about:blank'], { stdio: 'ignore' })
let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = await (await fetch('http://127.0.0.1:9352/json/list')).json() } catch { /* */ } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 100) + ' -> ' + r.result.exceptionDetails.exception?.description); return r.result.result.value }
const waitFor = async (e) => { for (let i = 0; i < 150; i++) { try { if (await ev(e)) return } catch { /* */ } await sleep(40) } throw new Error('timeout ' + e) }
await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable'); await send('CSS.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false })

// อ่านค่าจากทุกองค์ประกอบที่ระบุ: ขนาด/น้ำหนัก/ความสูงบรรทัด/ตระกูลแรกในรายการ (ต้องเป็น sel ที่มีอยู่จริง)
const read = (list) => ev(`(() => { const out = {}; for (const [label, sel] of ${JSON.stringify(list)}) { const e = document.querySelector(sel); if (!e) { out[label] = 'MISSING'; continue } const s = getComputedStyle(e); out[label] = [s.fontSize, s.fontWeight, s.lineHeight === 'normal' ? 'normal' : (parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(2), s.fontFamily.split(',')[0].replace(/"/g, ''), (e.textContent || e.value || '').trim().slice(0, 18)].join(' | ') } return out })()`)
const platform = async (sel) => { const doc = await send('DOM.getDocument', { depth: 0 }); const n = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel }); if (!n.result.nodeId) return 'MISSING'; const f = await send('CSS.getPlatformFontsForNode', { nodeId: n.result.nodeId }); return f.result.fonts.map((x) => x.familyName + (x.isCustomFont ? '(embedded)' : '(system)')).join(',') }

const sidebar = [['sidebar brand name', '.brand strong'], ['sidebar brand sub', '.brand .muted'], ['sidebar menu item', '.nav a:not([aria-current])'], ['sidebar menu active', '.nav a[aria-current]']]
const result = {}

// ================= หน้าตารางเวร =================
await send('Page.navigate', { url: 'http://localhost:5174/#schedule' }); await waitFor(`document.querySelectorAll('tbody tr').length > 0`)
await ev(`document.querySelectorAll('.day')[0].click()`); await sleep(200)
result.schedule = await read([
  ...sidebar,
  ['page title h1', 'h1'], ['panel title h2 (detail)', '.panel + .panel h2'], ['panel title h2 (table)', '.panel:last-of-type h2'],
  ['toolbar select', 'select[aria-label="เดือน"]'], ['toolbar button Excel', 'button:not(.day):not([aria-label^="เดือน"])'], ['arrow button', 'button[aria-label="เดือนก่อน"]'],
  ['calendar weekday', '.weekday'], ['calendar date number', '.day .datehead b'], ['calendar holiday name', '.holidayname'], ['calendar tag', '.day .tag'],
  ['shift box head', '.sh'], ['shift box head count', '.sh span'], ['team label', '.team'], ['hand label', '.slot span:first-child'], ['nurse name in box', '.slot span:last-child'],
  ['day note (right)', '.panel + .panel .row .muted'], ['search input', 'input.search'], ['table header', 'th:nth-child(2)'], ['table name', 'td.name'], ['table tag', 'td .tag'],
])
result.scheduleFont = await platform('td.name')
result.scheduleFontH1 = await platform('h1')

// ================= หน้าจัดการรายชื่อ (ในแอป: มี Sidebar) =================
await send('Page.navigate', { url: 'about:blank' }); await sleep(150)
await send('Page.navigate', { url: 'http://localhost:5174/#roster' }); await sleep(2500)
const D = `document.querySelector('.roster-frame').contentDocument`
const inFrame = (list) => ev(`(() => { const d = ${D}; const out = {}; for (const [label, sel] of ${JSON.stringify(list)}) { const e = d.querySelector(sel); if (!e) { out[label] = 'MISSING'; continue } const s = d.defaultView.getComputedStyle(e); out[label] = [s.fontSize, s.fontWeight, s.lineHeight === 'normal' ? 'normal' : (parseFloat(s.lineHeight) / parseFloat(s.fontSize)).toFixed(2), s.fontFamily.split(',')[0].replace(/"/g, ''), (e.textContent || e.value || '').trim().slice(0, 18)].join(' | ') } return out })()`)
result.rosterSidebar = await read(sidebar)
// เปิดหน้ารายชื่อตรง ๆ เพื่อให้ได้ platform font ของเนื้อหา
await send('Page.navigate', { url: 'http://localhost:5174/roster.html' }); await waitFor(`document.querySelectorAll('#rows .row').length >= 63`)
const roster = [
  ['page title h1', 'h1'], ['hero button นำเข้าไฟล์', '#open-import'], ['hero button เพิ่มรายชื่อ', '#new'],
  ['summary number', '.metric strong'], ['summary label', '.metric span'],
  ['panel title h2', '#roster'], ['date select', '#hand-day'], ['search input', '#query'], ['filter select', '#shift-filter'],
  ['section heading', '.roster-section'], ['shift head name', '.duty-head span:first-child'], ['shift head count', '.duty-count'],
  ['nurse name', '#rows .duty-list .name-line'], ['hand tag (on duty)', '#rows .tag.shift-m'], ['off-duty name', '#rows .off-list .name-line'], ['off-duty tag', '#rows .tag.shift-off'], ['row edit button', '#rows .edit'],
]
result.roster = await read(roster)
result.rosterFont = await platform('#rows .name-line')
result.rosterFontH1 = await platform('h1')
// ฟอร์มเพิ่ม + ข้อความแจ้งเตือน
await ev(`document.getElementById('new').click()`); await sleep(150)
await ev(`document.getElementById('save').click()`); await sleep(150)
result.addForm = await read([
  ['form title', '#form-title'], ['label คำนำหน้า', '#form label[for="prefix"]'], ['label hint (ไม่บังคับ)', '#form label[for="prefix"] .muted'], ['label ชื่อ', '#form label[for="person"]'], ['legend ประเภทเวร', '.shift-field legend'], ['radio option', '.radio'], ['label ตำแหน่ง', '#form label[for="hand"]'],
  ['prefix select', '#prefix'], ['name input', '#person'], ['hand select', '#hand'], ['button บันทึก', '#save'], ['button ยกเลิก', '#cancel'], ['message', '#message'],
])
await ev(`document.getElementById('cancel').click()`); await sleep(100)
await ev(`document.querySelector('[data-person="nf-41"]').click()`); await sleep(150)
result.editForm = await read([['button ลบรายชื่อ', '#remove'], ['button บันทึกการแก้ไข', '#save']])
await ev(`document.getElementById('save').click()`); await sleep(200)
result.feedback = await read([['roster feedback', '#roster-feedback']])
// หน้าต่างนำเข้าไฟล์
await ev(`(() => {
  document.getElementById('open-import').click()
  const csv = '\\uFEFFคำนำหน้า,ชื่อ-นามสกุล,ตำแหน่ง\\nนางสาว,ทดสอบ หนึ่ง,Fixed มือ 2\\n'
  const dt = new DataTransfer(); dt.items.add(new File([csv], 't.csv', { type: 'text/csv' }))
  const i = document.getElementById('import-file'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }))
})()`)
await waitFor(`document.querySelectorAll('#import-body tr').length === 1`); await sleep(200)
result.importDialog = await read([
  ['dialog title', '#import-title'], ['dialog description', '.import-dialog p.muted'], ['dialog label', '.import-dialog label[for="import-file"]'], ['file input', '#import-file'], ['button ตัวอย่าง CSV', '#import-example'], ['button ปิด', '#close-import'],
  ['status', '#import-status'], ['table header', '.imp-scroll th'], ['table cell', '.imp-scroll td:nth-child(6)'], ['table status cell', '.imp-scroll td:nth-child(5)'], ['table name input', '.imp-scroll td:nth-child(3) input'], ['table role select', '.imp-scroll td:nth-child(4) select'], ['table prefix select', '.imp-scroll td:nth-child(2) select'], ['button เพิ่มรายชื่อที่เลือก', '#import-commit'],
])
writeFileSync(S + '/' + OUT, JSON.stringify({ ...result, errors }, null, 1))
console.log('saved', OUT, 'errors', errors.length)
ws.close(); chrome.kill(); process.exit(0)
