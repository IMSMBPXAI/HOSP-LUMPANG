// ทดสอบหน้าจัดการรายชื่อ V3: เทียบกับหน้าตารางเวรครบทุกวัน + ฟังก์ชันเดิมทั้งหมด
import { spawn } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { names: v713, schedule } = require('../lib/v713.cjs')
const SEARCH_TERM = v713[10].slice(0, 3)
const BASE = 'http://localhost:5174'
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S + '/e2e-profile7', { recursive: true, force: true })
const chrome = spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),
  ['--headless=new', '--remote-debugging-port=9342', '--user-data-dir=' + S + '/e2e-profile7', '--no-first-run', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let targets
for (let i = 0; i < 50 && !targets; i++) { await sleep(200); try { targets = await (await fetch('http://127.0.0.1:9342/json/list')).json() } catch { /* not up */ } }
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
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expression.slice(0, 140) + ' -> ' + r.result.exceptionDetails.exception?.description); return r.result.result.value }
const waitFor = async (expr, what) => { for (let i = 0; i < 150; i++) { try { if (await ev(expr)) return } catch { /* loading */ } await sleep(40) } throw new Error('timeout: ' + what) }
const shot = async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(S + '/' + file, Buffer.from(r.result.data, 'base64')) }
let ok = true
const check = (label, cond, detail = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + label + (detail ? '  [' + detail + ']' : '')); if (!cond) ok = false }

const SHIFT = { m: 'เวรเช้า', a: 'เวรบ่าย', n: 'เวรดึก' }
const TITLE = { เวรเช้า: 'm', เวรบ่าย: 'a', เวรดึก: 'n' }
const COLOR = { m: 'rgb(254, 240, 206)', a: 'rgb(222, 237, 249)', n: 'rgb(233, 227, 247)', off: 'rgb(232, 237, 241)' }
const collator = new Intl.Collator('th')
const sorted = (arr) => arr.every((x, i) => i === 0 || collator.compare(arr[i - 1], x) <= 0)
const idByName = Object.fromEntries(v713.map((n, i) => [n, 'nf-' + String(i + 1).padStart(2, '0')]))
const perDay = schedule.map((d) => { const o = new Map(); d.m.forEach((s, j) => o.set(s, ['m', (j % 3) + 1])); d.a.forEach((s, j) => o.set(s, ['a', (j % 3) + 1])); d.n.forEach((s, j) => o.set(s, ['n', j + 1])); return { date: d.date, o } })
function offText(slot, date) {
  let last = null
  for (const d of perDay) { if (d.date <= date && d.o.has(slot)) last = d.o.get(slot) }
  const v = last ?? perDay.find((d) => d.date > date && d.o.has(slot)).o.get(slot)
  return `${SHIFT[v[0]]} | มือ ${v[1]}`
}

await send('Runtime.enable'); await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false })

// ================= 1) อ่านกล่องเวรจากหน้าตารางเวรจริง ครบทุกวัน =================
await send('Page.navigate', { url: BASE + '/#schedule' })
await waitFor(`document.querySelectorAll('.shiftbox').length === 3`, 'schedule')
const sched = {}
for (let month = 0; month < 12; month++) {
  const days = schedule.filter((d) => Number(d.date.slice(5, 7)) === month + 1)
  await ev(`(() => { const s = document.querySelector('select[aria-label="เดือน"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${month}'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
  await waitFor(`document.querySelectorAll('.day').length === ${days.length} && document.querySelector('select[aria-label="เดือน"]').value === '${month}'`, 'month ' + month)
  for (let d = 1; d <= days.length; d++) {
    await ev(`[...document.querySelectorAll('.day')][${d - 1}].click()`)
    await waitFor(`document.querySelector('.panel h2') && [...document.querySelectorAll('h2')].some(h => h.textContent.startsWith('${d} '))`, 'day ' + d)
    sched[days[d - 1].date] = await ev(`(() => { const out = []; for (const box of document.querySelectorAll('.shiftbox')) { const title = box.querySelector('.sh').childNodes[0].textContent.trim(); for (const slot of box.querySelectorAll('.slot')) { const [hand, name] = [...slot.children].map(c => c.textContent); out.push([title, hand, name]) } } return out })()`)
  }
}
check('schedule page read for every day', Object.keys(sched).length === schedule.length, Object.keys(sched).length + ' days')

// ================= 2) หน้ารายชื่อ: ทุกวัน เทียบกับหน้าตารางเวร =================
const load = async () => { await send('Page.navigate', { url: BASE + '/roster.html' }); await waitFor(`document.querySelectorAll('#rows .row').length >= 63`, 'roster') }
await load()
const setDate = (date) => ev(`(() => { const Y = document.getElementById('hand-year'), M = document.getElementById('hand-month'), D = document.getElementById('hand-day'); if (Y.value !== '${date.slice(0, 4)}') { Y.value = '${date.slice(0, 4)}'; Y.onchange() } if (M.value !== '${date.slice(5, 7)}') { M.value = '${date.slice(5, 7)}'; M.onchange() } D.value = '${date.slice(8)}'; D.onchange() })()`)
const readRoster = () => ev(`(() => {
  const row = li => { const t = li.querySelector('.tag'); return { id: li.querySelector('button.edit').dataset.person, name: li.querySelector('.name-line').textContent, tag: t.textContent, bg: getComputedStyle(t).backgroundColor, btn: li.querySelector('button.edit').textContent } }
  const duty = {}; for (const k of ['m', 'a', 'n']) { const col = document.querySelector('.duty-' + k); if (!col) { duty[k] = { rows: [], head: '', headBg: '' }; continue } duty[k] = { rows: [...col.querySelectorAll('.row')].map(row), head: col.querySelector('.duty-head').textContent, headBg: getComputedStyle(col.querySelector('.duty-head')).backgroundColor } }
  const off = [...document.querySelectorAll('.off-list')].map(ul => [...ul.querySelectorAll('.row')].map(row))
  return { duty, off }
})()`)
const bad = { match: [], dup: [], sort: [], balance: [], color: [], offText: [], head: [] }
for (const d of schedule) {
  await setDate(d.date)
  const r = await readRoster()
  // ผู้ปฏิบัติงาน: ตรงกับกล่องเวรของหน้าตารางเวร (จับคู่ด้วย id)
  const want = sched[d.date].map(([title, hand, name]) => `${TITLE[title]}|${hand}|${idByName[name]}`).sort()
  const got = ['m', 'a', 'n'].flatMap((k) => r.duty[k].rows.map((x) => `${k}|${x.tag}|${x.id}`)).sort()
  if (JSON.stringify(want) !== JSON.stringify(got)) bad.match.push(d.date)
  // ไม่ซ้ำ ไม่ตกหล่น
  const all = [...['m', 'a', 'n'].flatMap((k) => r.duty[k].rows), ...r.off.flat()].map((x) => x.id)
  if (all.length !== 63 || new Set(all).size !== 63) bad.dup.push(d.date)
  // เรียง ก–ฮ ในแต่ละเวร และในส่วนไม่มีเวร
  if (!['m', 'a', 'n'].every((k) => sorted(r.duty[k].rows.map((x) => x.name))) || !sorted(r.off.flat().map((x) => x.name))) bad.sort.push(d.date)
  // สองคอลัมน์สมดุล
  const offN = r.off.flat().length
  if (r.off.length !== 2 || r.off[0].length !== Math.ceil(offN / 2)) bad.balance.push(d.date)
  // สี: มีเวร = สีตามเวร, ไม่มีเวร = เทา
  if (!['m', 'a', 'n'].every((k) => r.duty[k].rows.every((x) => x.bg === COLOR[k]) && r.duty[k].headBg === COLOR[k]) || !r.off.flat().every((x) => x.bg === COLOR.off)) bad.color.push(d.date)
  // ไม่มีเวร: ข้อความจากเวรล่าสุด/ครั้งถัดไป
  if (!r.off.flat().every((x) => x.tag === offText(Number(x.id.slice(3)) - 1, d.date))) bad.offText.push(d.date)
  if (!['m', 'a', 'n'].every((k) => r.duty[k].head === `${SHIFT[k]}${r.duty[k].rows.length} คน`)) bad.head.push(d.date)
}
check(`all ${schedule.length} days: on-duty names, shift and hand match the schedule page (by Nurse ID)`, bad.match.length === 0, bad.match.slice(0, 3).join(','))
check('all days: no duplicate or missing nurse between the two sections', bad.dup.length === 0, bad.dup.slice(0, 3).join(','))
check('all days: sorted ก–ฮ within each shift and in the off-duty section', bad.sort.length === 0, bad.sort.slice(0, 3).join(','))
check('all days: off-duty split into two balanced columns', bad.balance.length === 0, bad.balance.slice(0, 3).join(','))
check('all days: on-duty colored by shift, off-duty gray', bad.color.length === 0, bad.color.slice(0, 3).join(','))
check('all days: off-duty gray tag shows latest/next shift + hand', bad.offText.length === 0, bad.offText.slice(0, 3).join(','))
check('all days: shift column headers show real counts', bad.head.length === 0, bad.head.slice(0, 3).join(','))

// ================= 3) โครงหน้าตามสเปก =================
await setDate('2027-01-01')
const ui = await ev(`(() => {
  const h = document.getElementById('roster').getBoundingClientRect()
  const hd = document.querySelector('.hand-date')
  const hdr = hd.getBoundingClientRect()
  const q = document.getElementById('query').getBoundingClientRect()
  return {
    subhead: [...document.querySelector('.subhead').children].map(e => e.tagName + (e.id ? '#' + e.id : '')),
    selects: [...hd.querySelectorAll('select')].map(s => s.id),
    belowHeading: hdr.top >= h.bottom - 0.5,
    leftAligned: Math.abs(hdr.left - h.left) < 1,
    aboveSearch: hdr.bottom <= q.top + 0.5,
    sections: [...document.querySelectorAll('#rows h3')].map(h => h.textContent),
    text: document.body.textContent,
    listCount: !!document.getElementById('list-count'),
    buttons: [...document.querySelectorAll('#rows button.edit')].every(b => b.textContent === 'แก้ไข' && !b.querySelector('svg,img')),
    filters: ['query', 'shift-filter', 'filter'].every(i => !!document.getElementById(i)),
    metrics: [...document.querySelectorAll('#metrics .metric')].map(m => m.textContent),
    hero: [...document.querySelectorAll('.hero-actions button')].map(b => b.textContent)
  }
})()`)
check('date selectors sit below "รายชื่อทีม", left-aligned, above search', JSON.stringify(ui.subhead) === '["H2#roster"]' && JSON.stringify(ui.selects) === '["hand-day","hand-month","hand-year"]' && ui.belowHeading && ui.leftAligned && ui.aboveSearch, JSON.stringify({ subhead: ui.subhead, selects: ui.selects, belowHeading: ui.belowHeading, leftAligned: ui.leftAligned, aboveSearch: ui.aboveSearch }))
check('removed: "ตำแหน่งมือตามตารางเวรวันที่" and the 63 คน counter', !ui.text.includes('ตำแหน่งมือตามตารางเวรวันที่') && !ui.listCount)
check('section headings without counters', JSON.stringify(ui.sections) === '["ผู้ปฏิบัติงานในวันที่เลือก","ผู้ที่ไม่มีเวรในวันที่เลือก"]', ui.sections.join(' / '))
check('search + both filters kept; edit buttons say "แก้ไข" (no icon)', ui.filters && ui.buttons)
check('summary cards and hero buttons kept', JSON.stringify(ui.metrics) === '["63ทั้งหมด","20มือ 2","27มือ 1 และมือ 3","16เวรดึก"]' && JSON.stringify(ui.hero) === '["นำเข้าไฟล์","＋ เพิ่มรายชื่อ"]', ui.metrics.join(',') + ' / ' + ui.hero.join(','))
await shot('v3-roster.png')

// ================= 4) ตัวกรอง + ค้นหา =================
const setFilters = (sf, hf) => ev(`(() => { const a = document.getElementById('shift-filter'), b = document.getElementById('filter'); a.value = '${sf}'; b.value = '${hf}'; a.onchange() })()`)
const visible = async () => { const r = await readRoster(); return [...['m', 'a', 'n'].flatMap((k) => r.duty[k].rows.map((x) => ({ id: x.id, s: k, h: Number(x.tag.replace('มือ ', '')) }))), ...r.off.flat().map((x) => { const [sh, hh] = x.tag.split(' | '); return { id: x.id, s: Object.keys(SHIFT).find((k) => SHIFT[k] === sh), h: hh ? Number(hh.replace('มือ ', '')) : 0 } })] }
for (const date of ['2027-01-01', '2027-06-15']) {
  await setDate(date); await setFilters('', '')
  const all = await visible()
  const badF = []
  for (const sf of ['', 'm', 'a', 'n']) for (const hf of ['', '1', '2', '3', '4', '5']) {
    await setFilters(sf, hf)
    const got = (await visible()).map((x) => x.id).sort()
    const want = all.filter((x) => (!sf || x.s === sf) && (!hf || x.h === Number(hf))).map((x) => x.id).sort()
    if (JSON.stringify(got) !== JSON.stringify(want)) badF.push(`${sf || '*'}/${hf || '*'}`)
  }
  check(`${date}: 24 shift × hand filter combinations match the tags shown`, badF.length === 0, badF.join(',') || 'ok')
}
await setFilters('', '')
await ev(`(() => { const i = document.getElementById('query'); i.value = '${SEARCH_TERM}'; i.oninput() })()`)
const found = (await readRoster()); const foundNames = [...['m', 'a', 'n'].flatMap((k) => found.duty[k].rows), ...found.off.flat()].map((x) => x.name)
check('search filters both sections', foundNames.length > 0 && foundNames.every((n) => n.includes(SEARCH_TERM)), foundNames.length + ' matches')
await ev(`(() => { const i = document.getElementById('query'); i.value = 'ไม่มีชื่อนี้'; i.oninput() })()`)
check('search with no result shows a message', (await ev(`document.getElementById('rows').textContent`)) === 'ไม่พบรายชื่อที่ตรงกับการค้นหา')
await ev(`(() => { const i = document.getElementById('query'); i.value = ''; i.oninput() })()`)

// ================= 5) เปลี่ยนวันที่แล้วย้ายส่วนอัตโนมัติ =================
const sectionOf = async (pid) => ev(`(() => { const b = document.querySelector('[data-person="${pid}"]'); return b.closest('.duty-col') ? 'duty' : 'off' })()`)
const onJan1 = sched['2027-01-01'].map(([, , n]) => idByName[n])
const mover = onJan1.find((pid) => !sched['2027-01-02'].some(([, , n]) => idByName[n] === pid))
await setDate('2027-01-01'); const s1 = await sectionOf(mover)
await setDate('2027-01-02'); const s2 = await sectionOf(mover)
check('changing the date moves a nurse between the two sections', s1 === 'duty' && s2 === 'off', `${mover}: ${s1} → ${s2}`)

// ================= 6) ฟอร์มเพิ่ม/แก้ไข/ลบ + ข้อความที่เคยลบต้องไม่กลับมา =================
const removedTexts = ['แก้ไขชื่อหรือตำแหน่งของ', 'กรอกชื่อ เลือกประเภทเวรและตำแหน่งของพยาบาล', 'ตัวอย่างที่เลือก', 'ยังไม่ได้เลือก', 'ข้อมูลสมมติสำหรับทดลองเท่านั้น']
const metricsNow = () => ev(`[...document.querySelectorAll('#metrics strong')].map(s => s.textContent).join('/')`)
await ev(`document.getElementById('new').click()`); await sleep(100)
const addForm = await ev(`({ text: document.getElementById('editor').textContent, ph: document.getElementById('person').getAttribute('placeholder'), radios: document.querySelectorAll('input[name="shift"]').length, btn: [...document.querySelectorAll('#editor .actions button')].filter(b => !b.hidden).map(b => b.textContent) })`)
check('add form unchanged (no removed texts, no placeholder, 3 radios, save/cancel)', removedTexts.every((t) => !addForm.text.includes(t)) && !addForm.ph && addForm.radios === 3 && JSON.stringify(addForm.btn) === '["บันทึกรายชื่อ","ยกเลิก"]', JSON.stringify(addForm.btn))
await ev(`document.querySelector('input[name="shift"][value="n"]').click()`)
check('hand options follow shift (ดึก = มือ 1–5)', (await ev(`[...document.getElementById('hand').options].map(o => o.text).join('|')`)) === 'เลือกตำแหน่ง|มือ 1|มือ 2|มือ 3|มือ 4|มือ 5')
await ev(`document.querySelector('input[name="shift"][value="m"]').click(); document.getElementById('hand').value = '2'; document.getElementById('person').value = 'กกกใหม่'; document.getElementById('save').click()`); await sleep(150)
const rNew = await readRoster()
const newRow = rNew.off.flat().find((x) => x.name === 'กกกใหม่')
check('new nurse: listed under off-duty as "ยังไม่ได้จัดเวร" (no shift invented)', !!newRow && newRow.tag === 'ยังไม่ได้จัดเวร' && rNew.off.flat()[0].name === 'กกกใหม่', newRow && newRow.tag)
check('summary follows real data after add (64/21/27/16)', (await metricsNow()) === '64/21/27/16', await metricsNow())
const newId = newRow.id
await ev(`document.querySelector('[data-person="${newId}"]').click()`); await sleep(100)
const pre = await ev(`({ s: document.querySelector('input[name="shift"]:checked')?.value, h: document.getElementById('hand').value, n: document.getElementById('person').value, btn: [...document.querySelectorAll('#editor .actions button')].filter(b => !b.hidden).map(b => b.textContent), text: document.getElementById('editor').textContent })`)
check('edit form loads the selected nurse (shift/hand/name) with save/cancel/delete', pre.s === 'm' && pre.h === '2' && pre.n === 'กกกใหม่' && JSON.stringify(pre.btn) === '["บันทึกการแก้ไข","ยกเลิก","ลบรายชื่อ"]' && removedTexts.every((t) => !pre.text.includes(t)), JSON.stringify(pre))
await ev(`window.confirm = () => true; document.getElementById('remove').click()`); await sleep(150)
check('delete works and summary follows (63/20/27/16)', !(await ev(`!!document.querySelector('[data-person="${newId}"]')`)) && (await metricsNow()) === '63/20/27/16')
// แก้ชื่อคนที่มีตารางเวร แล้วดูที่หน้าตารางเวร (ข้อมูลชุดเดียวกัน)
const sharedId = idByName[sched['2027-01-01'][0][2]]
await ev(`document.querySelector('[data-person="${sharedId}"]').click()`); await sleep(100)
await ev(`document.getElementById('person').value = 'ชื่อแก้ทดสอบ'; document.getElementById('save').click()`); await sleep(150)
const stored = await ev(`JSON.parse(localStorage.getItem('nurseflow-staff-v1')).find(p => p.id === '${sharedId}')`)
check('edit saves to LocalStorage (same id, group unchanged)', stored.name === 'ชื่อแก้ทดสอบ' && stored.role === (Number(sharedId.slice(3)) <= 20 ? 1 : Number(sharedId.slice(3)) <= 47 ? 2 : 3), JSON.stringify(stored))
await send('Page.navigate', { url: BASE + '/#schedule' })
await waitFor(`document.querySelectorAll('.shiftbox').length === 3`, 'schedule again')
check('schedule page shows the edited name for 1 ม.ค. (shared data)', (await ev(`[...document.querySelectorAll('.shiftbox .slot')].map(s => s.lastChild.textContent)`)).includes('ชื่อแก้ทดสอบ'))

// ================= 7) นำเข้าไฟล์ (ของเดิม) =================
await load()
await ev(`(() => {
  document.getElementById('open-import').click()
  const csv = '\\uFEFFคำนำหน้า,ชื่อ-นามสกุล,ตำแหน่ง\\nนางสาว,นำเข้า หนึ่ง,Fixed มือ 2\\nนาย,นำเข้า สอง,เวรดึก\\n'
  const dt = new DataTransfer(); dt.items.add(new File([csv], 'test.csv', { type: 'text/csv' }))
  const input = document.getElementById('import-file'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
})()`)
await waitFor(`document.querySelectorAll('#import-body tr').length === 2 && !document.getElementById('import-commit').disabled`, 'import preview')
const preview = await ev(`[...document.querySelectorAll('#import-body tr')].map(tr => tr.querySelector('td:nth-child(5)').textContent)`)
await ev(`document.getElementById('import-commit').click()`); await sleep(200)
const imp = (await readRoster()).off.flat().filter((x) => x.name.includes('นำเข้า'))
check('import: preview + validation shown, 2 added as "ยังไม่ได้จัดเวร", summary 65/21/27/17', preview.every((s) => s === 'พร้อม') && imp.length === 2 && imp.every((x) => x.tag === 'ยังไม่ได้จัดเวร') && (await metricsNow()) === '65/21/27/17', `${preview.join(',')} / ${await metricsNow()}`)
await send('Page.reload'); await waitFor(`document.querySelectorAll('#rows .row').length === 65`, 'reload')
check('data persists after reload (LocalStorage)', (await readRoster()).off.flat().filter((x) => x.name.includes('นำเข้า')).length === 2)

// ================= 8) กรอบ Focus: คลิก = ขอบเทา, Tab = กรอบน้ำเงิน =================
const click = async (sel) => {
  const b = await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 })
  await sleep(100)
}
const ring = (sel) => ev(`(() => { const e = document.querySelector('${sel}'), s = getComputedStyle(e); return { focus: document.activeElement === e, outline: s.outlineStyle, border: s.borderTopColor } })()`)
const badFocus = []
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1400, deviceScaleFactor: 1, mobile: false })
for (const sel of ['#query', '#shift-filter', '#filter', '#hand-day', '#hand-month', '#hand-year']) {
  await load(); await click(sel)
  const r = await ring(sel)
  if (!(r.focus && r.outline === 'none' && r.border === 'rgb(154, 168, 184)')) badFocus.push(sel + JSON.stringify(r))
}
await load(); await click('#query')
await send('Input.insertText', { text: 'ก' })
for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
const typing = await ring('#query')
if (typing.outline !== 'none') badFocus.push('typing ' + JSON.stringify(typing))
await ev(`document.getElementById('new').click()`); await sleep(100)
for (const sel of ['#person', '#prefix']) { await click(sel); const r = await ring(sel); if (!(r.focus && r.outline === 'none')) badFocus.push(sel + JSON.stringify(r)) }
check('mouse click on inputs / dropdowns: no blue ring, gray border (also while typing)', badFocus.length === 0, badFocus.join(' ; '))
await load()
await click('#query')
for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
const tabbed = await ev(`(() => { const e = document.activeElement, s = getComputedStyle(e); return { id: e.id, outline: s.outlineStyle, color: s.outlineColor } })()`)
check('keyboard Tab still shows the blue focus ring', tabbed.id === 'shift-filter' && tabbed.outline === 'solid' && tabbed.color === 'rgb(53, 99, 169)', JSON.stringify(tabbed))

await load(); await ev(`document.getElementById('new').click()`); await sleep(100)
await click('.radio')
for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
const arrow = await ev(`(() => { const e = document.activeElement, s = getComputedStyle(e); return { v: e.value, mode: document.documentElement.dataset.input, outline: s.outlineStyle } })()`)
check('arrow keys after a mouse click bring the keyboard ring back', arrow.v === 'a' && arrow.mode === 'keyboard' && arrow.outline === 'solid', JSON.stringify(arrow))
await load()
await ev(`(() => { const i = document.getElementById('query'); i.value = '${SEARCH_TERM}'; i.oninput() })()`)
const status = await ev(`(() => { const s = document.getElementById('list-status'); return { t: s.textContent, want: 'พบ ' + document.querySelectorAll('#rows .row').length + ' จาก ' + people.length + ' คน', live: s.getAttribute('aria-live'), w: s.getBoundingClientRect().width } })()`)
check('screen-reader status announces results but is not visible', status.t === status.want && status.live === 'polite' && status.w <= 1, JSON.stringify(status))
check('shift column titles are headings linked to their lists', await ev(`['m','a','n'].every(k => { const h = document.getElementById('duty-title-' + k); return h && h.tagName === 'H4' && document.querySelector('.duty-' + k + ' ul').getAttribute('aria-labelledby') === h.id }) && !document.querySelector('#rows section')`))
await ev(`(() => { const i = document.getElementById('query'); i.value = ''; i.oninput() })()`)

// ================= 9) Responsive =================
const cols = (sel) => ev(`getComputedStyle(document.querySelector('${sel}')).gridTemplateColumns.split(' ').length`)
check('desktop: 3 shift columns + 2 off-duty columns', (await cols('.duty-grid')) === 3 && (await cols('.off-grid')) === 2)
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await load()
check('390px: columns stack to one, no horizontal overflow', (await cols('.duty-grid')) === 1 && (await cols('.off-grid')) === 1 && (await ev(`document.documentElement.scrollWidth <= innerWidth`)))
await shot('v3-390.png')

check('no JavaScript errors', errors.length === 0, errors.join(' || '))
ws.close(); chrome.kill()
console.log(ok ? 'ALL PASSED' : 'SOME CHECKS FAILED')
process.exit(ok ? 0 : 1)
