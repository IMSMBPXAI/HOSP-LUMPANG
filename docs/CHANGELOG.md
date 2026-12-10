# CHANGELOG

รูปแบบ: ใหม่สุดอยู่บน ตามลำดับ Commit บนสาขา `Ai` (ไม่มีรายชื่อบุคลากรจริง)

## ปรับปรุงสถานะเอกสารให้เป็นปัจจุบัน (10 ธ.ค. 2569)

- ตรวจไฟล์ `.md` ทั้งหมดและแก้ข้อความสถานะ Git ที่ล้าสมัย (ใน `AGENTS.md`, `CLAUDE.md`, `docs/REQUIREMENTS.md`, `docs/HANDOFF.md`, `docs/PROJECT_STATUS.md`, `docs/CHANGELOG.md`) ให้อ้างอิงงานและ commit ที่เสร็จแล้ว และชี้ไปที่คำสั่ง `git` สำหรับสถานะปัจจุบัน ไม่บันทึกสถานะชั่วคราว คงประวัติและรายละเอียดฟีเจอร์ไว้ครบ ไม่แตะโค้ด UI Logic หรือข้อมูลบุคลากร

## `b1e92a7` — ปรับปรุงสถานะเอกสารให้ตรงกับ Git

- แก้ข้อความสถานะใน `docs/PROJECT_STATUS.md` และ `docs/HANDOFF.md` ให้ตรงกับผล Push ของ `7c260f4`

## `7c260f4` — อัปเดตเอกสารระบบและสถานะงาน NurseFlow

- แก้เฉพาะไฟล์ `.md` 9 ไฟล์ (ไม่แตะโค้ด UI ข้อมูลบุคลากร หรือ Logic การจัดเวร)
- เพิ่มกฎถาวรใน `AGENTS.md` (ข้อ 10 + Definition of Done), `CLAUDE.md` (ข้อ 10) และ `docs/REQUIREMENTS.md` (R10.10): ทำงานเสร็จทุกครั้งต้องอัปเดตเอกสารที่เกี่ยวข้องก่อน Commit และ Push
- แก้ข้อความที่ล้าสมัยในตอนนั้น: `main` ไม่ได้อยู่ที่ commit แรกแล้ว (ถูก fast-forward ตาม `Ai`) · ตำแหน่งตัวเลือกวันที่ในหน้าจัดการรายชื่อ · Tailwind "ยังไม่ Commit" ใน REQUIREMENTS
- รันตรวจซ้ำบน `9c5c306`: `tsc`, `eslint`, `vite build` ผ่าน · e2e 5 ไฟล์ รวม 79/79 ผ่าน (รายละเอียดใน `docs/PROJECT_STATUS.md` ข้อ 2)

## `9c5c306` — ย้ายตัวเลือกวันที่หน้าจัดการรายชื่อมาไว้ใต้หัวข้อรายชื่อทีม

- แก้ `frontend/roster.html`: ตัวเลือก วัน/เดือน/ปี (`.hand-date`: `hand-day`, `hand-month`, `hand-year`) ย้ายออกจากแถวเดียวกับหัวข้อ "รายชื่อทีม" มาอยู่ใต้หัวข้อ ชิดซ้าย เหนือช่องค้นหา (`mt-3`, `justify-start`; `.filters` ปรับ `mt-[15px]` → `mt-2`) ไม่แตะ id ของ select และ Logic
- แก้ `tests/e2e/roster-page.mjs`: ข้อทดสอบตำแหน่งเปลี่ยนจาก "อยู่ข้างหัวข้อ" เป็น "อยู่ใต้หัวข้อ ชิดซ้าย เหนือช่องค้นหา" (ตรวจด้วยพิกัดจริง ความเข้มไม่ลดลง)
- Push ขึ้น `origin/Ai` และ `origin/main` แล้ว (`main` ถูก fast-forward จาก commit แรก `b16a91f`)
- **ยังไม่ได้รัน `ui-snapshot`/`ui-compare` หลัง commit นี้**

## `3256fe4` — อัปเดตเอกสารสถานะและส่งต่องานให้ตรงกับผลทดสอบล่าสุด

- แก้ `AGENTS.md`, `docs/CHANGELOG.md`, `docs/HANDOFF.md`, `docs/PROJECT_STATUS.md` ให้ตรงกับ `c3ddeff` และ `44f669f`

## (รายการเดิม) 10 ธ.ค. 2569 (หลัง `44f669f`) — อัปเดตเอกสารสถานะและส่งต่อ

- อัปเดต `AGENTS.md`, `docs/PROJECT_STATUS.md`, `docs/CHANGELOG.md`, `docs/HANDOFF.md` ให้ตรงกับสถานะ Git และผลทดสอบล่าสุดหลัง Commit `c3ddeff` และ `44f669f` พร้อม Push ขึ้น `origin/Ai`

## `44f669f` — ยกเลิก Scrollbar ภายในกล่องเวรและปรับความสูง 3 กล่องให้เท่ากัน

- แก้ `frontend/src/components/ShiftBox.tsx` เอา `max-h-[270px] overflow-auto` ออก และใช้ `flex h-full flex-col` + `grow` ให้กล่องเวรเช้า–บ่าย–ดึกสูงตามเนื้อหาและขอบล่างตรงกันบน Desktop
- ตรวจบนเบราว์เซอร์จริง (`1400`, `1280`, `601`, `600`, `390`), ผ่าน `tsc`/`eslint`/`vite build`, e2e ทั้ง 5 ไฟล์ (79 ข้อ) และ `ui-compare` (`after-shiftbox` vs `baseline` พบความต่างเฉพาะ `ShiftBox`/`DayDetail` และพิกัดที่ขยับลงเท่านั้น)

## `c3ddeff` — ย้ายสไตล์ทั้ง Frontend เป็น Tailwind CSS v4

- เพิ่ม `tailwindcss` + `@tailwindcss/vite` ^4.3.5; plugin ใน `vite.config.ts`
- `src/index.css` เป็นจุดเข้า Tailwind + `@theme` (ไม่ใช้ Preflight) + `@custom-variant` (`mouse`, `lte-*`, `cq-lte-*`) + `@utility select-chevron` + base 2 กฎ
- แปลงคอมโพเนนต์ React เป็น utility: App, Sidebar, Toolbar, Calendar, DayDetail, ShiftBox, RosterTable + ไฟล์ใหม่ `components/ui.ts`; `index.html` เพิ่มคลาสบน `<body>`
- แปลง `frontend/roster.html` ทั้งไฟล์เป็น utility (Markup, JS ที่สร้าง DOM, ฟอร์ม, หน้าต่างนำเข้า) คงคลาส hook เดิม ลิงก์ `index.css`; ยังเก็บ `@font-face` ไว้
- ลบ `src/legacy.css` (สำเนา CSS เดิมชั่วคราว)
- เพิ่มชุดตรวจหน้าตา `tests/tools/ui-snapshot.mjs`, `ui-compare.mjs`; เทียบ 61 สถานะไม่พบความต่าง (สไตล์/ภาพ/JavaScript Error)
- ปรับ `tests/e2e/holiday-text.mjs` ให้ตรวจด้วยคลาส hook ที่ยังคงอยู่ (ความเข้มเท่าเดิม)
- ผ่าน `tsc`, `eslint`, `vite build`, e2e ทั้ง 5 ไฟล์ (schedule-page 26, roster-page 36, calendar 8, holiday-text 4, schedule-search 5)
- เพิ่มเอกสารส่งต่อ: `AGENTS.md`, `docs/HANDOFF.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `CHANGELOG.md`; เขียน `PROJECT_STATUS.md` ใหม่
- งานนี้ Commit เป็น `c3ddeff` · รอตัดสินใจลบ `@font-face` (HANDOFF ข้อ 3.6)

## `0f33bf7` — อัปเดต PROJECT_STATUS หลัง Commit ปฏิทิน Typography เอกสาร และชุดทดสอบ

## `288d1a5` — เพิ่มเอกสารโปรเจกต์และกู้คืนชุดทดสอบเบราว์เซอร์

- `CLAUDE.md`, `docs/PROJECT_STATUS.md`, `tests/` (e2e 5 ไฟล์, tools 4 ไฟล์, lib, README)

## `07ea758` — ปฏิทินตารางต่อเนื่อง และ Typography เดียวกัน

- ปฏิทินเป็นตารางต่อเนื่อง 7 คอลัมน์ เส้นคั่นเทาอ่อน ช่องเท่ากัน เติมช่องว่างต้น/ท้ายเดือน
- ฟอนต์ชุดเดียวกันสองหน้า line-height 1.55 ขนาด 26/18/14/13/12/10 น้ำหนัก 700/600/400
- ชื่อวันสำคัญมุมขวาบนกล่องรายละเอียดวัน

## `6bb034c` — เมนูซ้าย และหน้าจัดการรายชื่อตามเวร (Push แล้ว)

- Sidebar 212px แทน Header (2 เมนู จำเมนูใน hash ใช้ iframe)
- หน้าจัดการรายชื่อ: ผู้ปฏิบัติงาน 3 คอลัมน์ ผู้ไม่มีเวร 2 คอลัมน์ วัน/เดือน/ปี ตัวกรอง ประเภทเวร + ตำแหน่ง ฟอร์ม (radio เวร + มือ) การ์ดสรุปจากข้อมูลจริง กรอบโฟกัสเมาส์/คีย์บอร์ด หน้าต่างนำเข้าไฟล์
- ตารางรายบุคคลเรียง ก–ฮ + ค้นหา; Excel คงลำดับเดิม
- เอาข้อความท้ายหน้า บรรทัดสรุปวันหยุด Legend ป้าย "ข้อมูลสมมติ…" แถบตัวอย่าง ออก; ปุ่มเขียน "Excel"; เดือน/ปีขอบเทา
- ทดลองโทนสีเขียวหัวเป็ดแล้วย้อนกลับตามคำขอ

## `1c8946e` — ข้อมูลอ้างอิง V7.13 และหน้าจัดการรายชื่อ

- บุคลากร 63 คน (20/27/16) ตารางเวรทดลอง 365 วัน ปี 2570 จาก V7.13; Nurse ID `nf-01…nf-63`
- `roster.html` ใช้ข้อมูลร่วมกันผ่าน localStorage `nurseflow-staff-v1` และ Vite plugin
- ลบไฟล์ V7.10

## `b16a91f` — โครงเริ่มต้น Frontend (React + TypeScript + Vite)
