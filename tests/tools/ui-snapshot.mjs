// จับ "ภาพรวมหน้าตา" ของเว็บทั้งสองหน้า เพื่อเทียบก่อน/หลังเปลี่ยนวิธีเขียน Styling (เช่น ย้ายเป็น Tailwind)
//   - ค่า computed style ของ "ทุกองค์ประกอบ" ต่อสถานะ (ตำแหน่ง ขนาด สี ฟอนต์ เส้นขอบ ระยะห่าง ฯลฯ) → <state>.json
//   - ภาพหน้าจอเต็มหน้า → <state>.png
// ไม่เก็บข้อความบนหน้า (ไม่มีชื่อบุคลากรใน JSON) แต่ภาพหน้าจอมีชื่อ จึงเขียนลงโฟลเดอร์ชั่วคราวเท่านั้น ห้ามนำเข้า repo
//
// ใช้:  node tests/tools/ui-snapshot.mjs <label> [--tamper "<css>"]
//   <label>    ชื่อชุดภาพ เช่น before / after → <tmp>/nurseflow-visual/<label>/
//   --tamper   ฉีด CSS ผิดตอนจับภาพ ใช้พิสูจน์ว่าชุดเทียบตรวจจับความต่างได้จริง (ไม่ใช้ตอนทำงานปกติ)
// ต้องเปิด Dev Server พอร์ต 5174 ไว้ (ดู tests/README.md)
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'

const label = process.argv[2]
if (!label) { console.error('ต้องระบุ label เช่น: node tests/tools/ui-snapshot.mjs before'); process.exit(2) }
const tamper = process.argv.includes('--tamper') ? process.argv[process.argv.indexOf('--tamper') + 1] : ''
const BASE = process.env.NURSEFLOW_URL || 'http://localhost:5174'
const TMP = (process.env.NURSEFLOW_TMP || os.tmpdir().replace(/\\/g, '/') + '/nurseflow-tests')
const OUT = TMP + '/nurseflow-visual/' + label
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const PROFILE = TMP + '/ui-snapshot-profile'
rmSync(PROFILE, { recursive: true, force: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  // --disable-lcd-text / --font-render-hinting=none: ทำให้ขอบตัวอักษรเรนเดอร์นิ่ง (ไม่งั้นข้อความหนาในหน้าต่าง Modal ต่างกันเล็กน้อยทุกครั้งที่จับ)
  ['--headless=new', '--remote-debugging-port=9355', '--user-data-dir=' + PROFILE, '--no-first-run', '--hide-scrollbars=false', '--disable-lcd-text', '--font-render-hinting=none', 'about:blank'], { stdio: 'ignore' })
let targets
for (let i = 0; i < 60 && !targets; i++) { await sleep(200); try { targets = await (await fetch('http://127.0.0.1:9355/json/list')).json() } catch { /* ยังไม่พร้อม */ } }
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
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.result.exceptionDetails) throw new Error(expression.slice(0, 120) + ' -> ' + r.result.exceptionDetails.exception?.description)
  return r.result.result.value
}
const waitFor = async (expr, what) => { for (let i = 0; i < 200; i++) { try { if (await ev(expr)) return } catch { /* กำลังโหลด */ } await sleep(50) } throw new Error('timeout: ' + what) }

// ---------- ฟังก์ชันที่รันในหน้าเว็บ: เก็บค่า style ของทุกองค์ประกอบ ----------
function pageSnapshot() {
  const SIMPLE = ['display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'float', 'overflow-x', 'overflow-y', 'visibility', 'opacity', 'box-sizing',
    'min-width', 'max-width', 'min-height', 'max-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'box-shadow', 'color',
    'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration-line', 'text-transform', 'text-overflow', 'text-indent',
    'white-space', 'overflow-wrap', 'word-break', 'vertical-align',
    'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items', 'align-self', 'align-content', 'justify-content', 'justify-self', 'justify-items', 'order', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
    'cursor', 'pointer-events', 'appearance', 'accent-color', 'container-type', 'transform', 'clip', 'clip-path',
    'transition-property', 'transition-duration', 'transition-timing-function',
    'border-collapse', 'border-spacing', 'table-layout', 'width-used', 'height-used']
  const SIDES = ['top', 'right', 'bottom', 'left']
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'BASE'])
  const names = [...SIMPLE.filter((n) => !n.endsWith('-used')), ...SIDES.map((s) => 'border-' + s), 'outline', 'background-image', 'list-style', 'font-family']
  const rows = []
  const values = (el, cs) => {
    const v = []
    for (const p of SIMPLE) if (!p.endsWith('-used')) v.push(cs.getPropertyValue(p))
    // เส้นขอบ: ถ้าความกว้างเป็น 0 ไม่สนใจรูปแบบ/สี (Tailwind Preflight ตั้ง border-style: solid ให้ทุกองค์ประกอบ แต่มองไม่เห็น)
    for (const s of SIDES) {
      const w = cs.getPropertyValue('border-' + s + '-width')
      v.push(parseFloat(w) > 0 ? [w, cs.getPropertyValue('border-' + s + '-style'), cs.getPropertyValue('border-' + s + '-color')].join(' ') : '0')
    }
    v.push(cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? [cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.outlineOffset].join(' ') : 'none')
    v.push(cs.backgroundImage === 'none' ? 'none' : ['image', cs.backgroundPositionX, cs.backgroundPositionY, cs.backgroundSize, cs.backgroundRepeat].join(' '))
    v.push(cs.display === 'list-item' ? cs.listStyleType : '-')
    v.push(cs.fontFamily.replace(/["']/g, '').replace(/\s*,\s*/g, ','))
    return v
  }
  const walk = (el, path) => {
    if (SKIP.has(el.tagName)) return
    const cs = getComputedStyle(el)
    if (cs.display === 'none') { rows.push([path, 'display:none']); return }
    const r = el.getBoundingClientRect()
    rows.push([path, [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10).join(','), ...values(el, cs)])
    let i = 0
    for (const c of el.children) walk(c, path + '/' + c.tagName.toLowerCase() + ':' + (++i))
  }
  walk(document.documentElement, 'html')
  return { props: ['rect', ...names], rows }
}

// ---------- ตัวช่วย ----------
await send('Runtime.enable'); await send('Page.enable')
// เคอร์เซอร์ที่กะพริบทำให้ภาพไม่นิ่ง ปิดไว้ทุกครั้ง (ไม่กระทบค่า style ที่เทียบ)
await send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{caret-color:transparent!important}';document.head.append(s)})` })
if (tamper) await send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(tamper)};document.head.append(s)})` })

const manifest = []
let curW = 1400, curH = 1000
async function viewport(w, h = 1000) { curW = w; curH = h; await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(250) }
async function capture(name, { full = true, repaint = false } = {}) {
  // สถานะที่มีหน้าต่าง Modal: หน้าต่างสูงขึ้นหลังเติมข้อมูลจึงขยับเศษพิกเซล Chrome อาจใช้ภาพตัวอักษรเก่าส่วนบน บังคับให้วาดใหม่ทั้งหมดด้วยการเปลี่ยนขนาดวิวพอร์ตแล้วคืนค่า
  if (repaint) { await send('Emulation.setDeviceMetricsOverride', { width: curW + 1, height: curH, deviceScaleFactor: 1, mobile: false }); await sleep(200); await send('Emulation.setDeviceMetricsOverride', { width: curW, height: curH, deviceScaleFactor: 1, mobile: false }) }
  await sleep(450) // รอ transition / การเรนเดอร์ให้นิ่ง
  const snap = await ev(`(${pageSnapshot.toString()})()`)
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify(snap))
  let clip
  const lm = await send('Page.getLayoutMetrics')
  const vp = lm.result.cssVisualViewport
  if (full) { const c = lm.result.cssContentSize; clip = { x: 0, y: 0, width: Math.ceil(c.width), height: Math.min(Math.ceil(c.height), 6000), scale: 1 } }
  else clip = { x: 0, y: 0, width: vp.clientWidth, height: vp.clientHeight, scale: 1 }
  // ถ่ายซ้ำจนได้ภาพสองครั้งติดกันที่เหมือนกันทุกไบต์ (กันภาพที่ Chrome ยังวาดไม่เสร็จ) ถ้าไม่นิ่งภายใน 10 ครั้งให้บันทึกครั้งสุดท้ายและเตือน
  let prev = null, data = null, stable = false
  for (let i = 0; i < 10 && !stable; i++) {
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, clip })
    data = shot.result.data; stable = data === prev; prev = data
    if (!stable) await sleep(250)
  }
  if (!stable) console.log('  WARNING: screenshot never stabilised:', name)
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'))
  manifest.push(name)
  console.log('captured', name.padEnd(28), snap.rows.length, 'elements')
}
async function goto(url, ready) {
  await send('Page.navigate', { url: 'about:blank' }); await sleep(120)
  await send('Page.navigate', { url }); await waitFor(ready, url); await ev('document.fonts.ready.then(() => true)')
}
async function hover(selectorExpr) {
  const p = await ev(`(() => { const e = ${selectorExpr}; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y })
  await sleep(150)
}
async function unhover() { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }); await sleep(100) }
const key = async (k, code, vk) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk }) }

// ================= หน้าตารางเวร (React) =================
const SCH = `${BASE}/#schedule`
const schReady = `document.querySelectorAll('table tbody tr').length >= 63`
const schSelect = (aria, value) => ev(`(() => { const s = document.querySelector('select[aria-label="${aria}"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${value}'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
const schDay = (n) => ev(`[...document.querySelectorAll('main section:first-of-type button')].filter((b) => /^\\d/.test(b.textContent.trim()))[${n - 1}].click()`)
const dayButton = (n) => `[...document.querySelectorAll('main section:first-of-type button')].filter((b) => /^\\d/.test(b.textContent.trim()))[${n - 1}]`
const schType = (q) => ev(`(() => { const i = document.querySelector('input[aria-label="ค้นหาชื่อพยาบาล"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '${q}'); i.dispatchEvent(new Event('input', { bubbles: true })) })()`)

await viewport(1400); await goto(SCH, schReady)
await capture('sch-1400-jan')
await schSelect('เดือน', 3); await sleep(150); await schDay(13); await capture('sch-1400-apr13')
await schSelect('เดือน', 1); await sleep(150); await schDay(28); await capture('sch-1400-feb28')
await schSelect('เดือน', 11); await sleep(150); await schDay(31); await capture('sch-1400-dec31')
await schSelect('เดือน', 0); await sleep(150); await schDay(20)
const firstNames = await ev(`[...document.querySelectorAll('tbody td:first-child')].map((td) => td.textContent)`)
await schType(firstNames[10].slice(0, 3)); await capture('sch-1400-search'); await schType('')
await ev(`(() => { const c = document.querySelector('table').parentElement; c.scrollTop = 220; c.scrollLeft = 330 })()`); await capture('sch-1400-table-scrolled')
await ev(`(() => { const c = document.querySelector('table').parentElement; c.scrollTop = 0; c.scrollLeft = 0 })()`)
await hover(`document.querySelector('button[aria-label="นำออก Excel"]')`); await capture('sch-hover-excel', { full: false })
await hover(dayButton(9)); await capture('sch-hover-day', { full: false })
await hover(`document.querySelector('nav a:nth-of-type(2)')`); await capture('sch-hover-nav', { full: false })
// ลำดับความสำคัญของสไตล์ที่ซับซ้อน: ชี้เมาส์บนเมนูที่เปิดอยู่, ปุ่มที่ปิดใช้งาน, วันที่เลือก, วันหยุด และวันหยุดที่ถูกเลือก
await hover(`document.querySelector('nav a:nth-of-type(1)')`); await capture('sch-hover-nav-current', { full: false })
await hover(`document.querySelector('button[aria-label="เดือนก่อน"]')`); await capture('sch-hover-prev-disabled', { full: false })
await hover(dayButton(20)); await capture('sch-hover-day-active', { full: false })
await hover(dayButton(2)); await capture('sch-hover-day-holiday', { full: false })
await schDay(3); await hover(dayButton(3)); await capture('sch-hover-day-active-holiday', { full: false })
await schDay(20)
await unhover()
await key('Tab', 'Tab', 9); await ev(`${dayButton(9)}.focus()`); await capture('sch-focus-day-keyboard', { full: false })
await ev(`document.querySelector('select[aria-label="เดือน"]').focus()`); await capture('sch-focus-month-select', { full: false })
await ev(`document.querySelector('button[aria-label="นำออก Excel"]').focus()`); await capture('sch-focus-excel-keyboard', { full: false })
await ev(`document.activeElement.blur()`)
// จอแคบและสถานะขอบเขตของ breakpoint (860 เมนูซ้าย→แถบบน, 600 ปฏิทิน/กล่อง, 560 เมนูแคบ)
for (const w of [861, 860, 768, 601, 600, 561, 560, 390]) { await viewport(w, 900); await goto(SCH, schReady); await capture('sch-' + w) }
await viewport(390, 900); await goto(SCH, schReady); await schSelect('เดือน', 3); await sleep(150); await schDay(13); await capture('sch-390-apr13')

// ================= หน้าจัดการรายชื่อทั้งในแอป (มี Sidebar + iframe) =================
for (const w of [1400, 861, 860, 390]) {
  await viewport(w, 900); await goto(`${BASE}/#roster`, `(() => { const f = document.querySelector('iframe'); return f && f.contentDocument && f.contentDocument.querySelectorAll('#rows .row').length >= 63 })()`)
  await capture('app-roster-' + w, { full: false })
}

// ================= หน้าจัดการรายชื่อ (roster.html ตรง ๆ) =================
const ROS = `${BASE}/roster.html`
const rosReady = `document.querySelectorAll('#rows .row').length >= 63`
const rosDate = (m, d) => ev(`(() => { const M = document.getElementById('hand-month'), D = document.getElementById('hand-day'); M.value = '${m}'; M.onchange(); D.value = '${d}'; D.onchange() })()`)
const rosFilters = (sf, hf) => ev(`(() => { const a = document.getElementById('shift-filter'), b = document.getElementById('filter'); a.value = '${sf}'; b.value = '${hf}'; a.onchange() })()`)
const importCsv = () => ev(`(() => {
  document.getElementById('open-import').click()
  const csv = '\\uFEFFคำนำหน้า,ชื่อ-นามสกุล,ตำแหน่ง\\nนางสาว,ทดสอบ หนึ่ง,Fixed มือ 2\\nนาย,ทดสอบ สอง,เวรดึก\\n,ทดสอบ สาม,พยาบาลมือห้า\\n'
  const dt = new DataTransfer(); dt.items.add(new File([csv], 't.csv', { type: 'text/csv' }))
  const i = document.getElementById('import-file'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true }))
})()`)

await viewport(1400, 900); await goto(ROS, rosReady)
await capture('ros-1400-default')
await rosDate('04', '13'); await rosFilters('n', ''); await capture('ros-1400-apr13-night'); await rosFilters('', ''); await rosDate('01', '01')
await ev(`document.getElementById('new').click()`); await capture('ros-1400-add-open')
// ตั้งข้อความแจ้งเตือนตรง ๆ (ไม่กดบันทึก เพราะจะเกิดบอลลูน "โปรดกรอกฟิลด์นี้" ของ Chrome ที่โผล่ไม่สม่ำเสมอและไม่ใช่ส่วนของหน้าเว็บ)
await ev(`document.getElementById('message').textContent = 'กรุณากรอกชื่อ เลือกประเภทเวรและตำแหน่ง'`); await capture('ros-1400-add-message')
await ev(`document.querySelector('input[name="shift"][value="m"]').click(); document.getElementById('hand').value = '2'`); await capture('ros-1400-add-radio-checked')
await key('Tab', 'Tab', 9); await ev(`document.querySelector('input[name="shift"][value="m"]').focus()`); await capture('ros-focus-keyboard-radio', { full: false })
await ev(`document.activeElement.blur()`)
await ev(`document.getElementById('cancel').click()`)
await ev(`document.querySelector('button[data-person]').click()`); await capture('ros-1400-edit-open')
await hover(`document.getElementById('remove')`); await capture('ros-hover-remove', { full: false })
await hover(`document.getElementById('cancel')`); await capture('ros-hover-cancel', { full: false })
await unhover()
await ev(`document.getElementById('person').value = 'ชื่อทดสอบ'; document.getElementById('save').click()`); await capture('ros-1400-saved-feedback')
await ev(`(() => { const i = document.getElementById('query'); i.value = 'ไม่มีชื่อนี้'; i.oninput() })()`); await capture('ros-1400-empty-search')
await ev(`(() => { const i = document.getElementById('query'); i.value = ''; i.oninput() })()`)
await ev(`document.getElementById('open-import').click()`); await capture('ros-1400-import-empty', { full: false, repaint: true }); await ev(`document.getElementById('close-import').click()`)
// หน้าต่างนำเข้าไฟล์ถูกจัดกึ่งกลางแนวตั้ง: ที่ความสูง 900px ตำแหน่งตกที่ครึ่งพิกเซลพอดี (181.5) Chrome ปัดเศษไม่คงที่ จึงใช้ความสูง 905px สำหรับสถานะนี้
await viewport(1400, 905)
await importCsv(); await waitFor(`document.querySelectorAll('#import-body tr').length === 3`, 'import preview'); await capture('ros-1400-import-preview', { full: false, repaint: true })
await ev(`document.getElementById('close-import').click()`)
await viewport(1400, 900)
await hover(`document.querySelector('button[data-person]')`); await capture('ros-hover-edit', { full: false })
await hover(`document.getElementById('new')`); await capture('ros-hover-primary', { full: false })
await unhover()
await key('Tab', 'Tab', 9); await ev(`document.getElementById('query').focus()`); await capture('ros-focus-keyboard-query', { full: false })
await ev(`document.getElementById('shift-filter').focus()`); await capture('ros-focus-keyboard-select', { full: false })
await ev(`document.dispatchEvent(new Event('pointerdown', { bubbles: true })); document.getElementById('filter').focus()`); await capture('ros-focus-mouse-select', { full: false })
await ev(`document.activeElement.blur()`)

await viewport(1280, 900); await goto(ROS, rosReady)
await ev(`document.querySelector('button[data-person]').click()`); await capture('ros-1280-edit-open')
// จอแคบและสถานะขอบเขตของ breakpoint (760 รายชื่อ, 390 เล็ก) และของ Container Query (กรอบรายชื่อกว้าง 860 / 720 พอดี = วิวพอร์ต 946 / 806)
for (const w of [1366, 947, 946, 807, 806, 761, 760, 768, 391, 390]) { await viewport(w, 900); await goto(ROS, rosReady); await capture('ros-' + w) }
await viewport(390, 900); await goto(ROS, rosReady)
await ev(`document.querySelector('button[data-person]').click()`); await capture('ros-390-edit-open')
await ev(`document.getElementById('cancel').click()`)
await importCsv(); await waitFor(`document.querySelectorAll('#import-body tr').length === 3`, 'import preview'); await capture('ros-390-import-preview', { full: false, repaint: true })

writeFileSync(`${OUT}/manifest.json`, JSON.stringify({ label, tamper, states: manifest, errors }))
console.log(`\nsaved ${manifest.length} states to ${OUT}  (JavaScript errors: ${errors.length})`)
ws.close(); chrome.kill(); process.exit(errors.length ? 1 : 0)
