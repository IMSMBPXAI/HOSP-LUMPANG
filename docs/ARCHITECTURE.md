# ARCHITECTURE — โครงสร้างโค้ดและการไหลของข้อมูล

## 1. โครงสร้างโฟลเดอร์

```
C:\costume\NurseFlow
  CLAUDE.md, AGENTS.md            ข้อกำหนดถาวร
  docs/                           เอกสาร + ข้อมูลอ้างอิง (V7.13, OR-Nursing-Roster-Split) + superpowers/plans
  tests/  e2e/ tools/ lib/ README.md
  frontend/
    index.html, roster.html       สองหน้า (build 2 จุดเข้า)
    vite.config.ts                plugins + ฉีดข้อมูลเข้า roster.html
    src/
      main.tsx → App.tsx          เมนูซ้าย + เนื้อหา เก็บเมนูใน URL hash (#schedule / #roster)
      index.css                   จุดเข้า Tailwind + @theme tokens + custom variants + @utility
      components/                 Sidebar, Toolbar, Calendar, DayDetail, ShiftBox, RosterTable, ui.ts
      data/                       schedule.ts, nurses.ts, calendar.ts  (ห้ามแก้มือ)
      lib/                        shift.ts (ห้ามแก้), staff.ts, hands.ts, exportExcel.ts
```

## 2. ข้อมูล (Single Source of Truth)

- `data/schedule.ts` — `ScheduleDay {date, h, label, m, a, n, offBalanced}` 365 วันจาก 2027-01-01; `m/a/n` = รายการ slot ที่ทำเวรเช้า/บ่าย/ดึก; `h` ธงวันหยุด; `label` ชื่อวันสำคัญ
- `data/nurses.ts` — `staffSeed` 63 รายการ `{id 'nf-01'…, slot, prefix, name, role}`
- `data/calendar.ts` — ชื่อเดือน/วัน/ปี
- `lib/shift.ts` — `shiftCode()` ฯลฯ ตรรกะรหัสเวร (`ช บ ด 0`, `draft`) ย้ายตรงตัวจากต้นฉบับ
- `lib/hands.ts` — `assignmentsByDate()` เวร+มือรายวัน (สตริง 2 ตัวอักษรต่อ slot ต่อวัน) สำหรับ `roster.html`; มือ = ตำแหน่งในทีม (เช้า/บ่าย `(j%3)+1`, ดึก `j+1`)
- `lib/staff.ts` — อ่าน/เขียนรายชื่อจาก localStorage `nurseflow-staff-v1` (ไม่มี = `staffSeed`)

## 3. การไหลของข้อมูลสองหน้า

1. `vite.config.ts` plugin `rosterStaff()` ฉีด `window.NURSEFLOW_STAFF` (seed) และ `window.NURSEFLOW_ASSIGN` (จาก `hands.ts`) เข้า `roster.html` ตอน dev/build
2. `roster.html` อ่าน/เขียน localStorage; แก้รายชื่อที่นี่
3. หน้าตารางเวรเรียก `readNames` ทุกครั้งที่กลับเมนู จึงเห็นชื่อใหม่ในช่อง (slot) เดิม
4. จับคู่ด้วย Nurse ID เสมอ

## 4. หน้า React (ตารางเวร)

`App.tsx` ถือสถานะ (เดือน วันที่เลือก คำค้น เมนู) · `Calendar` ตารางต่อเนื่อง 7 คอลัมน์ + ป้ายเวร · `DayDetail` + `ShiftBox` รายละเอียดวัน (`ShiftBox` ไม่มี Scrollbar ภายใน: `flex h-full flex-col` + `grow`) · `RosterTable` ตารางรายบุคคล (เรียง ก–ฮ ด้วย `localeCompare('th') || index`) เลื่อนไปคอลัมน์วันที่เลือก · `Toolbar` ปุ่ม/เดือน/ปี/Excel · `exportExcel.ts` เขียน `.xlsx` ด้วย `write-excel-file` ตามลำดับเดิม

## 5. `roster.html`

HTML เดี่ยว (Tailwind utility + JS ในไฟล์) แสดงใน iframe ของ `App` — ลิงก์ `/src/index.css` และเหลือ `<style>` เฉพาะ `@font-face` ฝัง ~739 KB ที่ยังไม่มีกฎใช้ (รอเจ้าของยืนยันลบ); สคริปต์ 3 ก้อน: กฎคำนำหน้า, หลัก ~10 KB, นำเข้าไฟล์ ~13 KB — คงคลาส hook เดิม (`row`, `tag`, `name-line`, `duty-*`, `off-list`, `is-editing`) ไว้ให้ JS/e2e
- โครงกรอบ "รายชื่อทีม" (หลัง `9c5c306`): `<h2 id="roster">` ใน `.subhead` → `.hand-date` (select `hand-day`/`hand-month`/`hand-year`) อยู่ใต้หัวข้อชิดซ้าย → `.filters` (ค้นหา + ตัวกรองเวร/ตำแหน่ง) → `#rows`
- `assignmentOf(p)` → `{shift, hand, when: 'same'|'latest'|'next'|'new'}`; ผู้ปฏิบัติงานเมื่อ `when==='same'`; `displayAssignment` ซ่อน `new`
- เรียงด้วย `Intl.Collator('th')`
- โหมดอินพุต: ตั้ง `data-input="mouse|keyboard"` บน `<html>` (เมาส์ = ขอบเทา, Tab/ลูกศร = กรอบน้ำเงิน)
- Container Query (860/720px) บน `#rows`; Media Query 760/390
- หน้าต่างนำเข้า `<dialog>`: parse xlsx/docx/csv ในเบราว์เซอร์ ตรวจซ้ำ แสดงตัวอย่าง

## 6. ชุดทดสอบ (`tests/`)

- `e2e/*.mjs` — ขับ Chrome ผ่าน CDP ที่ 5174 (ดู `tests/README.md`) ห้ามมีข้อมูลบุคคล/คีย์; อ่านข้อมูลจาก `docs/` ตอนรัน (`tests/lib/v713.cjs`)
- `tools/layout-widths|measure-typography|snapshot-calendar|snapshot-schedule.mjs` — วัด/บันทึก
- `tools/ui-snapshot.mjs`, `ui-compare.mjs` — ชุดตรวจเปรียบเทียบหน้าตา 61 สถานะ (HANDOFF ข้อ 4)
- ผลลัพธ์เขียนใต้โฟลเดอร์ชั่วคราวของระบบ (`NURSEFLOW_TMP`, `CHROME_PATH`, `NURSEFLOW_URL` ปรับได้)

## 7. สถาปัตยกรรม Tailwind (ใช้จริงแล้ว)

- Tailwind v4 + `@tailwindcss/vite`; `index.css`: `@layer theme, base, components, utilities;` นำเข้า `theme.css` + `utilities.css` (ไม่มี Preflight) `@source "../roster.html"`, `@source not "./data"`
- `@theme` ล้างค่าตั้งต้น (`--color-*`, `--text-*`, `--radius-*`) แล้วนิยามโทเคนโปรเจกต์ (ดู DESIGN_SYSTEM.md)
- `@custom-variant mouse (html[data-input="mouse"] &)`; breakpoint เป็น `@media (width <= Npx)` ผ่าน `lte-860/600/560/760/390` และ `cq-lte-860/720` (เพราะ `max-[Npx]` ของ Tailwind เป็น `< N`)
- `@utility select-chevron` สำหรับลูกศร `<select>` ของ `roster.html`
- คลาสใช้ซ้ำ: `components/ui.ts`; ต้องเป็นสตริงคลาสเต็ม (สแกนเนอร์อ่านซอร์สตรง ๆ)
- โครงสร้าง DOM เดิม ค่า computed style เดิมทุกองค์ประกอบ — ตรวจด้วยชุด `ui-*` แล้ว 61 สถานะไม่พบความต่าง
- รายละเอียดการตัดสินใจ/จุดที่ต้องระวัง: HANDOFF ข้อ 3

## 8. โครงสร้างอนาคต (ยังไม่เริ่ม)

OR-Tools คำนวณตาราง → FastAPI → Supabase (แทน localStorage/ข้อมูลทดลอง) ต้องคงกฎ 6–6–5, กลุ่ม, ความเท่าเทียม ยังไม่มี schema
