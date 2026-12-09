// โหลดรายชื่อ (names) ตารางเวร (schedule) และ extraMorning จาก docs/NurseFlow_2570_V7_13.html ตอนรัน
// ไม่เก็บข้อมูลบุคลากรไว้ในชุดทดสอบ ใช้ตัวแปรสภาพแวดล้อม NURSEFLOW_V713 เพื่อชี้ไปไฟล์อื่นได้
const fs = require('fs'), vm = require('vm'), path = require('path')
const file = process.env.NURSEFLOW_V713 || path.join(__dirname, '..', '..', 'docs', 'NurseFlow_2570_V7_13.html')
const html = fs.readFileSync(file, 'utf8')
const line = html.split('\n')[3]
const decl = line.slice(0, line.indexOf(';const dateIndex'))
const ctx = {}
vm.runInNewContext(decl.replace(/^const /, 'var ') + ';this.r={names,schedule,extraMorning}', ctx)
module.exports = ctx.r
