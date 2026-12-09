import { spawn } from 'node:child_process'
import { writeFileSync, rmSync } from 'node:fs'
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S+'/shot-w',{recursive:true,force:true})
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const chrome=spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),['--headless=new','--remote-debugging-port=9344','--user-data-dir='+S+'/shot-w','about:blank'],{stdio:'ignore'})
let t;for(let i=0;i<50&&!t;i++){await sleep(200);try{t=await (await fetch('http://127.0.0.1:9344/json/list')).json()}catch{}}
const ws=new WebSocket(t.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r))
let id=0;const p=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}})
const send=(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})
const ev=async e=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result.result?.value
const shot=async f=>{const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(S+'/'+f,Buffer.from(r.result.data,'base64'))}
for (const w of [1280,1366,1440,1920]) for (const edit of [false,true]) {
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:900,deviceScaleFactor:1,mobile:false})
  await send('Page.navigate',{url:'about:blank'});await sleep(200);await send('Page.navigate',{url:'http://localhost:5174/#roster'});await sleep(2200)
  const D=`document.querySelector('.roster-frame').contentDocument`
  if(edit){await ev(`${D}.querySelector('[data-person="nf-30"]').click()`);await sleep(300)}
  const m=await ev(`(()=>{const d=${D};const cols=s=>getComputedStyle(d.querySelector(s)).gridTemplateColumns.split(' ').length;const names=[...d.querySelectorAll('#rows .name-line')];const minW=Math.round(Math.min(...names.map(n=>n.getBoundingClientRect().width)));const wrapped=names.filter(n=>n.getBoundingClientRect().height>30).length;return {duty:cols('.duty-grid'),off:cols('.off-grid'),minNameWidth:minW,wrappedNames:wrapped}})()`)
  console.log(w+'px'+(edit?' +editor':'        '),JSON.stringify(m))
  if(w===1366&&edit) await shot('w1366-edit.png')
}
ws.close();chrome.kill();process.exit(0)
