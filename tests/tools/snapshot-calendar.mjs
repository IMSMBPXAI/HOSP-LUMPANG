// บันทึก/ตรวจปฏิทินของหน้าตารางเวร: ข้อมูลต่อวัน + รายละเอียดเวรที่กดแล้วขึ้น + เรขาคณิตของตาราง
// ใช้: node snap-calendar.mjs <ชื่อไฟล์.json>
import { spawn } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const OUT = process.argv[2]
process.argv.splice(2)
const require = createRequire(import.meta.url)
const { schedule } = require('../lib/v713.cjs')
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S + '/cal-prof', { recursive: true, force: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const chrome = spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), ['--headless=new', '--remote-debugging-port=9350', '--user-data-dir=' + S + '/cal-prof', 'about:blank'], { stdio: 'ignore' })
let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = await (await fetch('http://127.0.0.1:9350/json/list')).json() } catch { /* */ } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 100) + ' -> ' + r.result.exceptionDetails.exception?.description); return r.result.result.value }
const waitFor = async (e) => { for (let i = 0; i < 150; i++) { try { if (await ev(e)) return } catch { /* */ } await sleep(40) } throw new Error('timeout ' + e) }
await send('Runtime.enable'); await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://localhost:5174/#schedule' }); await waitFor(`document.querySelectorAll('.day').length > 0`)
const months = []
for (let m = 0; m < 12; m++) {
  const days = schedule.filter((d) => Number(d.date.slice(5, 7)) === m + 1)
  await ev(`(() => { const s = document.querySelector('select[aria-label="เดือน"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${m}'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
  await waitFor(`document.querySelector('select[aria-label="เดือน"]').value === '${m}' && document.querySelectorAll('.day').length === ${days.length}`)
  const cells = await ev(`[...document.querySelectorAll('.day')].map(b => ({ date: b.querySelector('.datehead b').textContent, name: b.querySelector('.holidayname').textContent, tags: [...b.querySelectorAll('.tag')].map(t => t.textContent + '/' + t.className + '/' + getComputedStyle(t).backgroundColor + '/' + getComputedStyle(t).color).join('|'), hol: b.classList.contains('hol'), bg: getComputedStyle(b).backgroundColor }))`)
  const geo = await ev(`(() => {
    const cal = document.querySelector('.calendar'), cr = cal.getBoundingClientRect()
    const all = [...cal.children].map(c => { const r = c.getBoundingClientRect(); return { cls: c.className, x: Math.round(r.x - cr.x), y: Math.round(r.y - cr.y), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 } })
    return { count: all.length, headers: [...cal.querySelectorAll('.weekday')].map(e => e.textContent), cells: all }
  })()`)
  // รายละเอียดเวรของทุกวัน (กดแล้วอ่านกล่องรายละเอียด)
  const details = []
  for (let d = 1; d <= days.length; d++) {
    await ev(`[...document.querySelectorAll('.day')][${d - 1}].click()`)
    await waitFor(`[...document.querySelectorAll('h2')].some(h => h.textContent.startsWith('${d} '))`)
    details.push(await ev(`(() => { const h = [...document.querySelectorAll('h2')].find(h => h.textContent.startsWith('${d} ')); const row = h.parentElement; return { head: h.textContent, note: row.children[1] ? row.children[1].textContent : '', boxes: [...document.querySelectorAll('.shiftbox')].map(b => b.textContent).join('||'), active: [...document.querySelectorAll('.day')].map((x, i) => x.classList.contains('active') ? i + 1 : 0).filter(Boolean).join(), activeBg: getComputedStyle(document.querySelector('.day.active')).backgroundColor } })()`))
  }
  months.push({ month: m, cells, geo, details })
}
const toolbar = await ev(`({ selects: [...document.querySelectorAll('select')].map(s => s.getAttribute('aria-label')), buttons: [...document.querySelectorAll('.panel button:not(.day)')].map(b => (b.getAttribute('aria-label') || '') + ':' + b.textContent) })`)
writeFileSync(S + '/' + OUT, JSON.stringify({ months, toolbar, errors }))
console.log('saved', OUT, months.map((m) => m.cells.length).join(','), 'errors', errors.length)
ws.close(); chrome.kill(); process.exit(0)
