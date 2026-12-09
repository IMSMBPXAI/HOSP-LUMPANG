import { spawn } from 'node:child_process'
import { rmSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S+'/cal2-prof',{recursive:true,force:true});rmSync(S+'/cal2-dl',{recursive:true,force:true});mkdirSync(S+'/cal2-dl')
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const chrome=spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),['--headless=new','--remote-debugging-port=9351','--user-data-dir='+S+'/cal2-prof','about:blank'],{stdio:'ignore'})
let t;for(let i=0;i<50&&!t;i++){await sleep(200);try{t=await (await fetch('http://127.0.0.1:9351/json/list')).json()}catch{}}
const ws=new WebSocket(t.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r))
let id=0;const p=new Map();const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)})
const send=(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(e.slice(0,80)+' '+r.result.exceptionDetails.exception?.description);return r.result.result.value}
const waitFor=async e=>{for(let i=0;i<150;i++){try{if(await ev(e))return}catch{}await sleep(40)}throw new Error('timeout '+e)}
const shot=async f=>{const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(S+'/'+f,Buffer.from(r.result.data,'base64'))}
let ok=true;const check=(l,c,d='')=>{console.log((c?'PASS ':'FAIL ')+l+(d?'  ['+d+']':''));if(!c)ok=false}
await send('Runtime.enable');await send('Page.enable')
await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:(S+'/cal2-dl').split('/').join(String.fromCharCode(92))})
await send('Emulation.setDeviceMetricsOverride',{width:1400,height:1000,deviceScaleFactor:1,mobile:false})
await send('Page.navigate',{url:'http://localhost:5174/#schedule'});await waitFor(`document.querySelectorAll('.day').length>0`)
// ปุ่มเดือนก่อน/ถัดไปและตัวเลือกเดือน/ปียังทำงาน
await ev(`document.querySelector('button[aria-label="เดือนถัดไป"]').click()`);await sleep(150)
check('next-month arrow: February (28 days), selected day resets to 1',(await ev(`document.querySelectorAll('.day').length`))===28&&(await ev(`document.querySelector('.day.active .datehead b').textContent`))==='1')
await ev(`document.querySelector('button[aria-label="เดือนก่อน"]').click()`);await sleep(150)
check('previous-month arrow: back to January (31 days)',(await ev(`document.querySelectorAll('.day').length`))===31)
check('year select still offers 2570',(await ev(`[...document.querySelector('select[aria-label="ปี"]').options].map(o=>o.text).join()`))==='2570')
// คลิกเมาส์ไม่ควรมีกรอบน้ำเงินค้างบนช่อง; กด Tab แล้วเห็นกรอบโฟกัสที่อยู่ในช่อง
await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9})
await ev(`document.querySelectorAll('.day')[9].focus()`)
const f=await ev(`(()=>{const e=document.activeElement,s=getComputedStyle(e);const r=e.getBoundingClientRect(),c=document.querySelector('.calendar').getBoundingClientRect();return{cls:e.className,style:s.outlineStyle,w:s.outlineWidth,off:s.outlineOffset,color:s.outlineColor,inside:r.left>=c.left&&r.right<=c.right}})()`)
check('keyboard focus on a day cell: visible ring drawn inside the cell',f.cls.startsWith('day')&&f.style==='solid'&&parseFloat(f.w)>=2&&parseFloat(f.off)<0&&f.color==='rgb(53, 99, 169)',JSON.stringify(f))
await shot('cal-focus.png')
// ปุ่ม Excel ยังดาวน์โหลดได้
await ev(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Excel').click()`)
for(let i=0;i<60&&!readdirSync(S+'/cal2-dl').includes('NurseFlow_2570_01.xlsx');i++)await sleep(100)
check('Excel button still downloads the month file',readdirSync(S+'/cal2-dl').includes('NurseFlow_2570_01.xlsx'))
// เปลี่ยนเดือนเป็นเดือนที่เริ่มกลางสัปดาห์ แล้วดูภาพ
await ev(`(()=>{const s=document.querySelector('select[aria-label="เดือน"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'3');s.dispatchEvent(new Event('change',{bubbles:true}))})()`);await sleep(250)
await ev(`document.querySelectorAll('.day')[12].click()`);await sleep(200)
await ev(`scrollTo(0,0)`);await shot('cal-april.png')
// จอแคบ
for(const w of [768,390]){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:900,deviceScaleFactor:1,mobile:true})
  await send('Page.navigate',{url:'about:blank'});await sleep(150)
  await send('Page.navigate',{url:'http://localhost:5174/#schedule'});await waitFor(`document.querySelectorAll('.day').length>0`);await sleep(300)
  const m=await ev(`(()=>{const c=document.querySelector('.calendar').getBoundingClientRect();return{overflow:document.documentElement.scrollWidth>innerWidth,cols:getComputedStyle(document.querySelector('.calendar')).gridTemplateColumns.split(' ').length,w:Math.round(c.width),tagOverflow:[...document.querySelectorAll('.day')].some(d=>d.scrollWidth>d.clientWidth+1)}})()`)
  check(w+'px: 7 columns, no horizontal overflow, tags fit inside cells',!m.overflow&&m.cols===7&&!m.tagOverflow,JSON.stringify(m))
  await shot('cal-'+w+'.png')
}
check('no JavaScript errors',errors.length===0,errors.join(' | '))
console.log(ok?'ALL PASSED':'SOME CHECKS FAILED')
ws.close();chrome.kill();process.exit(ok ? 0 : 1)
