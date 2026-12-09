import { spawn } from 'node:child_process'
import { rmSync } from 'node:fs'
const S = (process.env.NURSEFLOW_TMP || (await import('node:os')).tmpdir().replace(/\\/g, '/') + '/nurseflow-tests'); (await import('node:fs')).mkdirSync(S, { recursive: true })
rmSync(S+'/search-prof',{recursive:true,force:true})
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const chrome=spawn((process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'),['--headless=new','--remote-debugging-port=9346','--user-data-dir='+S+'/search-prof','about:blank'],{stdio:'ignore'})
let t;for(let i=0;i<50&&!t;i++){await sleep(200);try{t=await (await fetch('http://127.0.0.1:9346/json/list')).json()}catch{}}
const ws=new WebSocket(t.find(x=>x.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r))
let id=0;const p=new Map();const errors=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)})
const send=(method,params={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})
const ev=async e=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result.result?.value
await send('Runtime.enable')
await send('Page.navigate',{url:'http://localhost:5174/#schedule'});await sleep(2500)
const type=async q=>{await ev(`(()=>{const i=document.querySelector('input.search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'${q}');i.dispatchEvent(new Event('input',{bubbles:true}))})()`);await sleep(200);return ev(`[...document.querySelectorAll('tbody td.name')].map(td=>td.textContent)`)}
const base=await type(''),T1=base[10].slice(0,3),T2=base[25].slice(0,2)
const r1=await type(T1), r2=await type(T2), r3=await type('ไม่มีชื่อนี้'), r4=await type('')
let ok=true;const check=(l,c,d='')=>{console.log((c?'PASS ':'FAIL ')+l+(d?'  ['+d+']':''));if(!c)ok=false}
const sorted=a=>a.every((x,i)=>i===0||a[i-1].localeCompare(x,'th')<=0)
check('search by 3 letters shows only matching names, sorted',r1.length>0&&r1.every(n=>n.includes(T1))&&sorted(r1),r1.length+' matches')
check('search by 2 letters shows only matching names, sorted',r2.length>0&&r2.every(n=>n.includes(T2))&&sorted(r2),r2.length+' matches')
check('search with no match shows no rows',r3.length===0)
check('clearing search shows all 63 again, sorted',r4.length===63&&sorted(r4))
check('no JavaScript errors',errors.length===0,errors.join(' | '))
console.log(ok?'ALL PASSED':'SOME CHECKS FAILED')
ws.close();chrome.kill();process.exit(ok ? 0 : 1)
