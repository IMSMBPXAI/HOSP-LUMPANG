// เทียบชุดภาพหน้าตาสองชุดที่จับด้วย ui-snapshot.mjs (เช่น before กับ after)
//   1) ค่า computed style ของทุกองค์ประกอบ เทียบตามตำแหน่งในโครงสร้าง DOM (ไม่ใช้ชื่อคลาส เพราะชื่อคลาสเปลี่ยนได้)
//   2) ภาพหน้าจอทีละพิกเซล (วาดลง canvas ใน Chrome) ภาพที่ต่างจะบันทึกเป็นภาพ diff
// ใช้:  node tests/tools/ui-compare.mjs <labelA> <labelB> [--no-pixels]
// exit code 0 = ไม่มีความต่าง, 1 = มีความต่าง
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'

const [A, B] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
if (!A || !B) { console.error('ใช้: node tests/tools/ui-compare.mjs <labelA> <labelB> [--no-pixels]'); process.exit(2) }
const skipPixels = process.argv.includes('--no-pixels')
const TMP = (process.env.NURSEFLOW_TMP || os.tmpdir().replace(/\\/g, '/') + '/nurseflow-tests')
const dirA = `${TMP}/nurseflow-visual/${A}`, dirB = `${TMP}/nurseflow-visual/${B}`
const diffDir = `${TMP}/nurseflow-visual/diff-${A}-vs-${B}`
rmSync(diffDir, { recursive: true, force: true }); mkdirSync(diffDir, { recursive: true })
const mA = JSON.parse(readFileSync(`${dirA}/manifest.json`, 'utf8')), mB = JSON.parse(readFileSync(`${dirB}/manifest.json`, 'utf8'))

// ตัวเลขต่างกันไม่เกิน 0.06px ถือว่าเท่ากัน (ปัดเศษของหน่วย rem/px) ส่วนอื่นต้องเหมือนทุกตัวอักษร
const NUM = /-?\d+(?:\.\d+)?/g
function same(a, b) {
  if (a === b) return true
  if (typeof a !== 'string' || typeof b !== 'string') return false
  if (a.replace(NUM, '#') !== b.replace(NUM, '#')) return false
  const x = a.match(NUM) ?? [], y = b.match(NUM) ?? []
  return x.length === y.length && x.every((n, i) => Math.abs(Number(n) - Number(y[i])) <= 0.06)
}

let totalElementDiffs = 0, statesWithDiff = 0
const missing = mA.states.filter((s) => !mB.states.includes(s)).concat(mB.states.filter((s) => !mA.states.includes(s)))
if (missing.length) console.log('สถานะที่มีไม่ครบสองชุด:', missing.join(', '))
for (const state of mA.states.filter((s) => mB.states.includes(s))) {
  const a = JSON.parse(readFileSync(`${dirA}/${state}.json`, 'utf8')), b = JSON.parse(readFileSync(`${dirB}/${state}.json`, 'utf8'))
  const byProp = new Map(); let diffElements = 0; const structural = []
  const mapB = new Map(b.rows.map((r) => [r[0], r]))
  const mapA = new Map(a.rows.map((r) => [r[0], r]))
  for (const [path, row] of mapA) if (!mapB.has(path)) structural.push('ไม่มีในชุดหลัง: ' + path)
  for (const path of mapB.keys()) if (!mapA.has(path)) structural.push('เพิ่มในชุดหลัง: ' + path)
  for (const [path, ra] of mapA) {
    const rb = mapB.get(path); if (!rb) continue
    if (ra[1] === 'display:none' || rb[1] === 'display:none') { if (ra[1] !== rb[1]) { diffElements++; (byProp.get('display') ?? byProp.set('display', { n: 0, ex: [] }).get('display')).n++ } continue }
    let any = false
    for (let i = 1; i < ra.length; i++) {
      if (!same(ra[i], rb[i])) {
        any = true
        const prop = a.props[i - 1]
        const e = byProp.get(prop) ?? byProp.set(prop, { n: 0, ex: [] }).get(prop)
        e.n++; if (e.ex.length < 2) e.ex.push(`${path}  ${ra[i]}  →  ${rb[i]}`)
      }
    }
    if (any) diffElements++
  }
  if (diffElements || structural.length) {
    statesWithDiff++; totalElementDiffs += diffElements + structural.length
    console.log(`\n✗ ${state}: ${diffElements} องค์ประกอบต่าง${structural.length ? `, โครงสร้างต่าง ${structural.length}` : ''}`)
    for (const s of structural.slice(0, 3)) console.log('    ' + s)
    for (const [prop, e] of [...byProp].sort((x, y) => y[1].n - x[1].n).slice(0, 8)) console.log(`    ${prop} (${e.n}):  ${e.ex[0]}`)
  }
}
console.log(`\nสไตล์: เทียบ ${mA.states.length} สถานะ → ต่างกัน ${statesWithDiff} สถานะ (${totalElementDiffs} องค์ประกอบ)`)

// ---------- เทียบพิกเซล ----------
let pixelStatesWithDiff = 0
if (!skipPixels) {
  const PROFILE = TMP + '/ui-compare-profile'; rmSync(PROFILE, { recursive: true, force: true })
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9356', '--user-data-dir=' + PROFILE, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
  let targets; for (let i = 0; i < 60 && !targets; i++) { await sleep(200); try { targets = await (await fetch('http://127.0.0.1:9356/json/list')).json() } catch { /* */ } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r))
  let id = 0; const pending = new Map()
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  async function comparePng(b64a, b64b) {
    const fn = `async (a, b) => {
      const load = (s) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + s })
      const [ia, ib] = await Promise.all([load(a), load(b)])
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] }
      const W = ia.width, H = ia.height
      const draw = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H) }
      const da = draw(ia), db = draw(ib)
      let diff = 0, raw = 0, maxCh = 0, x0 = W, y0 = H, x1 = -1, y1 = -1
      const out = new ImageData(W, H)
      const THR = 2
      const chDiff = (d1, o1, d2, o2) => Math.max(Math.abs(d1[o1] - d2[o2]), Math.abs(d1[o1 + 1] - d2[o2 + 1]), Math.abs(d1[o1 + 2] - d2[o2 + 2]))
      // พิกเซลที่ต่างจะ "ยอมให้" ถ้ามีพิกเซลข้างเคียง (±1px) ในอีกภาพที่สีตรงกันทั้งสองทิศทาง
      // (เป็นการยอมให้ขอบตัวอักษรเลื่อน 1px จากการเรนเดอร์ของ Chrome เช่น หน้าต่าง Modal ที่ตำแหน่งเป็นเศษพิกเซล)
      // ส่วนสี ขนาด ขอบ เงา พื้นหลังที่เปลี่ยนจะไม่มีพิกเซลข้างเคียงที่ตรงกัน จึงยังถูกจับ ส่วนการขยับของเลย์เอาต์ถูกจับจากการเทียบค่าทุกองค์ประกอบ
      const nearMatch = (d1, p, d2) => {
        const px = p % W, py = (p / W) | 0
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx, ny = py + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          if (chDiff(d1, p * 4, d2, (ny * W + nx) * 4) <= THR) return true
        }
        return false
      }
      for (let p = 0; p < W * H; p++) {
        const o = p * 4, m = chDiff(da.data, o, db.data, o)
        if (m > THR) {
          raw++
          if (nearMatch(da.data, p, db.data) && nearMatch(db.data, p, da.data)) { const g = 255 - (255 - da.data[o]) * 0.25; out.data[o] = g; out.data[o + 1] = g; out.data[o + 2] = g; out.data[o + 3] = 255; continue }
          diff++; maxCh = Math.max(maxCh, m); const px = p % W, py = (p / W) | 0; x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); out.data[o] = 255; out.data[o + 1] = 0; out.data[o + 2] = 0; out.data[o + 3] = 255
        } else { const g = 255 - (255 - da.data[o]) * 0.25; out.data[o] = g; out.data[o + 1] = g; out.data[o + 2] = g; out.data[o + 3] = 255 }
      }
      let png = null
      if (diff) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(out, 0, 0); png = c.toDataURL('image/png').split(',')[1] }
      return { size: [W, H, W, H], diff, raw, maxCh, box: diff ? [x0, y0, x1, y1] : null, png }
    }`
    const r = await send('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(b64a)}, ${JSON.stringify(b64b)})`, awaitPromise: true, returnByValue: true })
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description)
    return r.result.result.value
  }
  for (const state of mA.states.filter((s) => mB.states.includes(s))) {
    const fa = `${dirA}/${state}.png`, fb = `${dirB}/${state}.png`
    if (!existsSync(fa) || !existsSync(fb)) continue
    const r = await comparePng(readFileSync(fa).toString('base64'), readFileSync(fb).toString('base64'))
    if (r.size[0] !== r.size[2] || r.size[1] !== r.size[3]) { pixelStatesWithDiff++; console.log(`✗ ภาพ ${state}: ขนาดต่างกัน ${r.size[0]}×${r.size[1]} → ${r.size[2]}×${r.size[3]}`); continue }
    if (r.diff) { pixelStatesWithDiff++; writeFileSync(`${diffDir}/${state}.png`, Buffer.from(r.png, 'base64')); console.log(`✗ ภาพ ${state}: ต่างจริง ${r.diff} พิกเซล (ต่างดิบ ${r.raw}, ต่างสูงสุด ${r.maxCh}/255) กรอบ x${r.box[0]}-${r.box[2]} y${r.box[1]}-${r.box[3]}`) }
  }
  console.log(`พิกเซล: เทียบ ${mA.states.length} ภาพ → ต่างกัน ${pixelStatesWithDiff} ภาพ${pixelStatesWithDiff ? `  (ภาพ diff อยู่ที่ ${diffDir})` : ''}`)
  ws.close(); chrome.kill()
}
const bad = statesWithDiff + pixelStatesWithDiff + missing.length
console.log(bad ? '\nSOME DIFFERENCES FOUND' : '\nNO DIFFERENCES')
process.exit(bad ? 1 : 0)
