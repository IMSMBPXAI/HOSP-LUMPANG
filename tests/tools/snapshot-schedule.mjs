// บันทึกตารางเวรรายบุคคลทั้ง 12 เดือน + ไฟล์ Excel ทุกเดือน จากหน้าตารางเวรที่พอร์ต 5174
// ใช้: node snap-schedule.mjs <ชื่อไฟล์ผลลัพธ์.json> [ชื่อที่จะตั้งให้ nf-30 ก่อนเก็บ]
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const OUT = process.argv[2]
const RENAME = process.argv[3]
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
const prof = S + '/snap-prof', dl = S + '/snap-dl-' + OUT.replace('.json', '')
rmSync(prof, { recursive: true, force: true }); rmSync(dl, { recursive: true, force: true }); mkdirSync(dl)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const chrome = spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'), ['--headless=new', '--remote-debugging-port=9345', '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' })
let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = await (await fetch('http://127.0.0.1:9345/json/list')).json() } catch { /* */ } }
const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r))
let id = 0; const p = new Map(); const errors = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text) })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(e.slice(0, 100) + ' -> ' + r.result.exceptionDetails.exception?.description); return r.result.result.value }
const waitFor = async (e) => { for (let i = 0; i < 150; i++) { try { if (await ev(e)) return } catch { /* */ } await sleep(50) } throw new Error('timeout ' + e) }
await send('Runtime.enable'); await send('Page.enable')
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl.replace(/\//g, '\\') })
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false })
if (RENAME) {
  await send('Page.navigate', { url: 'http://localhost:5174/roster.html' }); await waitFor(`document.querySelectorAll('#rows .row').length >= 63`)
  await ev(`document.querySelector('[data-person="nf-30"]').click()`); await sleep(150)
  await ev(`document.getElementById('person').value = '${RENAME}'; document.getElementById('save').click()`); await sleep(200)
}
await send('Page.navigate', { url: 'http://localhost:5174/#schedule' }); await waitFor(`document.querySelectorAll('tbody tr').length >= 63`)
const months = []
for (let m = 0; m < 12; m++) {
  await ev(`(() => { const s = document.querySelector('select[aria-label="เดือน"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${m}'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
  await waitFor(`document.querySelector('select[aria-label="เดือน"]').value === '${m}'`)
  await sleep(100)
  const rows = await ev(`[...document.querySelectorAll('tbody tr')].map(tr => { const c = [...tr.children]; return { name: c[0].textContent, codes: c.slice(1, -2).map(td => td.textContent + '/' + td.querySelector('.tag').className).join(' '), work: c[c.length - 2].textContent, off: c[c.length - 1].textContent } })`)
  const before = readdirSync(dl).length
  await ev(`[...document.querySelectorAll('button')].find(b => b.textContent === 'Excel').click()`)
  const file = `NurseFlow_2570_${String(m + 1).padStart(2, '0')}.xlsx`
  for (let i = 0; i < 100 && !readdirSync(dl).includes(file); i++) await sleep(100)
  // อ่านไฟล์ Excel: แตก zip แล้วอ่านค่าแต่ละแถว
  const dir = dl + '/x' + m
  execFileSync('powershell', ['-NoProfile', '-Command', `Copy-Item -LiteralPath '${dl}/${file}' -Destination '${dl}/${m}.zip'; Expand-Archive -LiteralPath '${dl}/${m}.zip' -DestinationPath '${dir}' -Force`])
  const sheet = readFileSync(dir + '/xl/worksheets/' + readdirSync(dir + '/xl/worksheets').find((f) => f.endsWith('.xml')), 'utf8')
  let shared = []
  try { shared = [...readFileSync(dir + '/xl/sharedStrings.xml', 'utf8').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((x) => [...x[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((y) => y[1]).join('')) } catch { /* inline strings */ }
  const xrows = [...sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => [...r[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>|<c([^>]*)\/>/g)].map((c) => {
    const attrs = c[1] || c[3] || '', body = c[2] || ''
    const v = (body.match(/<v>([^<]*)<\/v>/) || [])[1], is = (body.match(/<t[^>]*>([^<]*)<\/t>/) || [])[1]
    return / t="s"/.test(attrs) ? shared[Number(v)] : is ?? v ?? ''
  }))
  months.push({ month: m, rows, excel: xrows.slice(2).map((r) => ({ name: r[0], cells: r.slice(1).join(' ') })), excelFileCount: readdirSync(dl).length - before })
}
writeFileSync(S + '/' + OUT, JSON.stringify({ months, errors }))
console.log('saved', OUT, months.map((m) => m.rows.length + '/' + m.excel.length).join(' '), 'errors:', errors.length)
ws.close(); chrome.kill(); process.exit(0)
