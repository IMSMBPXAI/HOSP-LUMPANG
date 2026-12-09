import { spawn } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
const { schedule } = require('../lib/v713.cjs')
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S+'/hol-prof',{recursive:true,force:true})
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const chrome=spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),['--headless=new','--remote-debugging-port=9347','--user-data-dir='+S+'/hol-prof','about:blank'],{stdio:'ignore'})
let t;for(let i=0;i<50&&!t;i++){await sleep(200);try{t=await (await fetch('http://127.0.0.1:9347/json/list')).json()}catch{}}
const ws=new WebSocket(t.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r))
let id=0;const p=new Map();const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)})
const send=(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description);return r.result.result.value}
const waitFor=async e=>{for(let i=0;i<150;i++){try{if(await ev(e))return}catch{}await sleep(40)}throw new Error('timeout '+e)}
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1400,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://localhost:5174/#schedule'});await waitFor(`document.querySelectorAll('.day').length>0`)
const bad=[];let shown=0,blank=0;const styles=new Set()
for(let m=0;m<12;m++){
  const days=schedule.filter(d=>Number(d.date.slice(5,7))===m+1)
  await ev(`(()=>{const s=document.querySelector('select[aria-label="เดือน"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'${m}');s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await waitFor(`document.querySelector('select[aria-label="เดือน"]').value==='${m}'&&document.querySelectorAll('.day').length===${days.length}`)
  for(let d=1;d<=days.length;d++){
    await ev(`[...document.querySelectorAll('.day')][${d-1}].click()`)
    await waitFor(`[...document.querySelectorAll('h2')].some(h=>h.textContent.startsWith('${d} '))`)
    const r=await ev(`(()=>{const h=[...document.querySelectorAll('h2')].find(h=>h.textContent.startsWith('${d} '));const row=h.parentElement;const span=row.children[1];const s=getComputedStyle(span);const cal=[...document.querySelectorAll('.day')][${d-1}].querySelector('.holidayname').textContent;return{text:span.textContent,cal,color:s.color,size:s.fontSize,cls:span.className,pos:row.lastElementChild===span}})()`)
    const want=days[d-1].label
    // ตรวจว่ามี hook class "muted" อยู่ (คลาส styling อื่นต่อท้ายได้) สี/ขนาด/ตำแหน่งถูกตรวจแยกด้านล่าง
    if(r.text!==want||r.text!==r.cal||/วันธรรมดา|วันหยุดปฏิทิน/.test(r.text)||!r.pos||!r.cls.split(/\s+/).includes('muted'))bad.push(days[d-1].date+' '+JSON.stringify(r))
    if(r.text){shown++;styles.add(r.color+' '+r.size)}else blank++
  }
}
let ok=true;const check=(l,c,d='')=>{console.log((c?'PASS ':'FAIL ')+l+(d?'  ['+d+']':''));if(!c)ok=false}
check('all 365 days: top-right text = the calendar\'s holiday name for that day (same data), no "วันธรรมดา"/"วันหยุดปฏิทิน"',bad.length===0,bad.slice(0,3).join(' ; ')||`${shown} with a name, ${blank} blank`)
check('holiday name uses the calendar\'s muted red and the old 12px size',[...styles].every(s=>s==='rgb(156, 64, 77) 12px')&&styles.size===1,[...styles].join(','))
const wk=schedule.filter(d=>!d.label&&[0,6].includes(new Date(d.date+'T12:00:00').getDay())).length
check('ordinary weekends and weekdays are blank',blank===365-18&&wk>0,`${wk} plain weekend days blank`)
await ev(`(()=>{const s=document.querySelector('select[aria-label="เดือน"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'3');s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
await sleep(200);await ev(`[...document.querySelectorAll('.day')][12].click()`);await sleep(200)
const r=await send('Page.captureScreenshot',{format:'png',clip:{x:200,y:560,width:1200,height:120,scale:1}});writeFileSync(S+'/holiday-detail.png',Buffer.from(r.result.data,'base64'))
check('no JavaScript errors',errors.length===0,errors.join(' | '))
console.log(ok?'ALL PASSED':'SOME CHECKS FAILED')
ws.close();chrome.kill();process.exit(ok ? 0 : 1)
