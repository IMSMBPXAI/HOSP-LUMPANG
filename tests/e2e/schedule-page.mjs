// End-to-end check of NurseFlow sidebar layout via Chrome DevTools Protocol
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { names: v713 } = require('../lib/v713.cjs')
const BASE = 'http://localhost:5174'
const scratch = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(scratch, { recursive: true })
const profile = scratch + '/e2e-profile2'
const dl = scratch + '/e2e-download2'
rmSync(profile, { recursive: true, force: true }); rmSync(dl, { recursive: true, force: true }); mkdirSync(dl)

const chrome = spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
  ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=' + profile, '--no-first-run', '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets
for (let i = 0; i < 50 && !targets; i++) { await sleep(200); try { targets = await (await fetch('http://127.0.0.1:9334/json/list')).json() } catch { /* not up yet */ } }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const pending = new Map(); const errors = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '))
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expression + ' -> ' + JSON.stringify(r.result.exceptionDetails.exception?.description)); return r.result.result.value }
const waitFor = async (expr, what) => { for (let i = 0; i < 100; i++) { try { if (await ev(expr)) return } catch { /* loading */ } await sleep(100) } throw new Error('timeout: ' + what) }
const shot = async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(scratch + '/' + file, Buffer.from(r.result.data, 'base64')) }
let ok = true
const check = (label, cond, detail = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + label + (detail ? '  [' + detail + ']' : '')); if (!cond) ok = false }
const F = `document.querySelector('.roster-frame').contentWindow`
const active = `[...document.querySelectorAll('.nav a')].filter(a => a.getAttribute('aria-current') === 'page').map(a => a.textContent).join()`

await send('Runtime.enable'); await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl.replace(/\//g, '\\') })

// 1) หน้าตารางเวรพร้อมเมนูซ้าย
await send('Page.navigate', { url: BASE + '/' })
await waitFor(`document.querySelectorAll('tbody tr').length > 0`, 'schedule')
const menu = await ev(`[...document.querySelectorAll('.nav a')].map(a => a.textContent)`)
check('sidebar: exactly 2 menu items', JSON.stringify(menu) === JSON.stringify(['ตารางเวร', 'จัดการรายชื่อพยาบาล']), menu.join(' | '))
check('sidebar: logo + NurseFlow at top', await ev(`(() => { const b = document.querySelector('.sidebar').firstElementChild; return b.classList.contains('brand') && b.textContent.includes('NurseFlow') && !!b.querySelector('.logo') })()`))
check('header button removed', await ev(`!document.querySelector('header') && !document.querySelector('.header-link')`))
check('active: ตารางเวร', (await ev(active)) === 'ตารางเวร')
const sw = await ev(`document.querySelector('.sidebar').getBoundingClientRect().width`)
check('sidebar width 200–220px', sw >= 200 && sw <= 220, sw + 'px')
const cw = await ev(`Math.round(document.querySelector('.content').getBoundingClientRect().width)`)
const avail = await ev(`document.documentElement.clientWidth`)
check('content fills remaining width', cw === avail - sw, cw + 'px of ' + (avail - sw))
const rowNames = await ev(`[...document.querySelectorAll('tbody td.name')].map(td => td.textContent)`)
check('schedule: 63 rows = the same 63 names, sorted ก–ฮ', JSON.stringify(rowNames) === JSON.stringify([...v713].sort((a, b) => a.localeCompare(b, 'th'))))
check('schedule: sidebar stays when page scrolls', await ev(`(() => { scrollTo(0, 600); const t = document.querySelector('.sidebar').getBoundingClientRect().top; const y = scrollY; scrollTo(0, 0); return y > 0 && Math.abs(t) < 1 })()`))
await shot('layout-schedule.png')

// 2) เปิดเมนูจัดการรายชื่อ
await ev(`document.querySelectorAll('.nav a')[1].click()`)
await waitFor(`location.hash === '#roster' && ${F}.document.querySelectorAll('#metrics .metric').length > 0`, 'roster in frame')
check('active: จัดการรายชื่อพยาบาล', (await ev(active)) === 'จัดการรายชื่อพยาบาล')
check('sidebar still shown on roster', await ev(`!!document.querySelector('.sidebar') && !document.querySelector('main')`))
const metrics = await ev(`[...${F}.document.querySelectorAll('#metrics .metric')].map(m => m.querySelector('strong').textContent)`)
check('roster: metrics 63/20/27/16', metrics.join('/') === '63/20/27/16', metrics.join('/'))
const fh = await ev(`Math.round(document.querySelector('.roster-frame').getBoundingClientRect().height)`)
check('roster frame fills window height', fh === 1000, fh + 'px')
check('roster: no page-level scrollbar', await ev(`document.documentElement.scrollHeight <= innerHeight`))
await shot('layout-roster.png')
await ev(`(() => { const w = ${F}; w.document.querySelector('[data-person="nf-41"]').click(); w.document.getElementById('person').value = 'ชื่อทดสอบ แก้ไข'; w.document.getElementById('save').click() })()`)
await ev(`(() => { const w = ${F}; w.confirm = () => true; w.document.querySelector('[data-person="nf-02"]').click(); w.document.getElementById('remove').click() })()`)
check('roster: edit + delete saved', await ev(`(() => { const d = JSON.parse(localStorage.getItem('nurseflow-staff-v1')); return d.length === 62 && d.find(p => p.id === 'nf-41').name === 'ชื่อทดสอบ แก้ไข' })()`))

// 3) กลับเมนูตารางเวร: รายชื่อต้องอัปเดตโดยไม่โหลดหน้าใหม่
await ev(`window.__noReload = true; document.querySelectorAll('.nav a')[0].click()`)
await waitFor(`location.hash === '#schedule' && document.querySelectorAll('tbody tr').length > 0`, 'back to schedule')
check('switch did not reload page (SPA)', await ev(`window.__noReload === true`))
const after = await ev(`[...document.querySelectorAll('tbody td.name')].map(td => td.textContent)`)
check('schedule: edited/deleted names shown, still 63 rows, sorted ก–ฮ', after.includes('ชื่อทดสอบ แก้ไข') && after.includes('(ลบออกจากรายชื่อ)') && !after.includes(v713[40]) && after.length === 63 && after.every((x, i) => i === 0 || after[i - 1].localeCompare(x, 'th') <= 0), after.length + ' rows')
check('active: ตารางเวร again', (await ev(active)) === 'ตารางเวร')

// 4) Excel
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent === 'Excel').click()`)
let files = []
for (let i = 0; i < 50 && !files.includes('NurseFlow_2570_01.xlsx'); i++) { await sleep(200); files = readdirSync(dl) }
check('excel: file downloaded', files.includes('NurseFlow_2570_01.xlsx'), files.join(','))

// 6) Hash on reload
await send('Page.navigate', { url: BASE + '/#roster' })
await waitFor(`!!document.querySelector('.roster-frame')`, 'reload roster')
check('reload keeps roster menu', (await ev(active)) === 'จัดการรายชื่อพยาบาล')

// 7) Narrow screen
for (const w of [768, 390]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: true })
  await send('Page.navigate', { url: BASE + '/#schedule' })
  await waitFor(`document.querySelectorAll('tbody tr').length > 0`, 'narrow ' + w)
  const top = await ev(`(() => { const s = document.querySelector('.sidebar').getBoundingClientRect(); return { w: Math.round(s.width), h: Math.round(s.height) } })()`)
  check(`${w}px: sidebar becomes top bar`, top.w === w && top.h < 120, JSON.stringify(top))
  check(`${w}px: no horizontal page overflow`, await ev(`document.documentElement.scrollWidth <= innerWidth`))
  await shot(`layout-${w}.png`)
  await send('Page.navigate', { url: BASE + '/#roster' })
  await waitFor(`${F}.document.querySelectorAll('#metrics .metric').length > 0`, 'narrow roster ' + w)
  const fr = await ev(`(() => { const s = document.querySelector('.sidebar').getBoundingClientRect(), f = document.querySelector('.roster-frame').getBoundingClientRect(); return Math.round(s.height + f.height) })()`)
  check(`${w}px: roster frame fills below top bar`, fr === 800, fr + 'px')
}
await shot('layout-390-roster.png')

check('no JavaScript errors', errors.length === 0, errors.join(' || '))
ws.close(); chrome.kill()
console.log(ok ? 'ALL PASSED' : 'SOME CHECKS FAILED')
process.exit(ok ? 0 : 1)
