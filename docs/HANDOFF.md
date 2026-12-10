# HANDOFF — ส่งต่องาน NurseFlow

อัปเดต: 10 ธ.ค. 2569 (2026-12-10) งานโค้ดล่าสุด `9c5c306` (ย้ายตัวเลือกวันที่หน้าจัดการรายชื่อมาไว้ใต้หัวข้อ "รายชื่อทีม") ต่อจาก **Tailwind CSS Migration (`c3ddeff`) และงานยกเลิก Scrollbar ภายในกล่องเวร (`44f669f`)** ตามด้วย commit เอกสาร `7c260f4`, `b1e92a7`
เอกสารนี้เขียนจากการตรวจผลจริง: ชุดตรวจหน้าตา 61 สถานะ, การตรวจกล่องเวรบนเบราว์เซอร์จริง, e2e 5 ไฟล์, TypeScript, ESLint, Build และ JavaScript Error

## 0. สรุป 30 วินาที

- **สถานะ Git (ตรวจ 10 ธ.ค. 2569):** งานโค้ดล่าสุด `9c5c306` · commit เอกสาร `7c260f4` ("อัปเดตเอกสารระบบและสถานะงาน NurseFlow") และ `b1e92a7` ("ปรับปรุงสถานะเอกสารให้ตรงกับ Git") Push ขึ้น `origin/Ai` และ `origin/main` สำเร็จแล้ว (ตรวจด้วย `git ls-remote`) — สถานะ Git ปัจจุบันให้ตรวจด้วย `git log`/`git branch -vv`/`git status` เสมอ เพราะอาจมี commit ใหม่กว่า
- **`9c5c306`:** ตัวเลือก วัน/เดือน/ปีในหน้าจัดการรายชื่อ (`.hand-date`) ย้ายมาไว้ใต้หัวข้อ "รายชื่อทีม" ชิดซ้าย เหนือช่องค้นหา · ปรับข้อทดสอบใน `roster-page.mjs` ให้ตรวจตำแหน่งนี้ด้วยพิกัดจริง
- **ผลตรวจรอบล่าสุดบน `9c5c306`:** `tsc`/`eslint`/`vite build` ผ่าน · e2e **79/79 ผ่าน** (schedule-page 26, roster-page 36, calendar 8, holiday-text 4, schedule-search 5) · ยังไม่ได้รัน `ui-snapshot`/`ui-compare` หลัง commit นี้
- **กฎถาวรใหม่:** ทำงานเสร็จทุกครั้งต้องอัปเดตเอกสารที่เกี่ยวข้องก่อน Commit และ Push (AGENTS.md ข้อ 10, CLAUDE.md ข้อ 10, REQUIREMENTS R10.10)

- **Tailwind CSS Migration (`c3ddeff`) และงานแก้ Scrollbar กล่องเวร (`44f669f`) เสร็จแล้ว** — ทั้งแอป React (ตารางเวร) และ `frontend/roster.html` (หน้าจัดการรายชื่อ)
- **ชุดตรวจหน้าตา:**
  - หลัง `c3ddeff`: เทียบ `baseline` กับ `after-roster3` ครบ **61 สถานะ → ต่าง 0 องค์ประกอบ, ภาพต่าง 0 ภาพ, JavaScript Error 0**
  - หลัง `44f669f`: เทียบ `baseline` กับ `after-shiftbox` ครบ 61 สถานะ → `ros-*` / `app-roster-*` 35 สถานะต่าง 0, `sch-*` 26 สถานะต่างเฉพาะส่วน `ShiftBox`/`DayDetail` และพิกัดแนวตั้งที่ขยับลง (0 ความต่างนอกขอบเขต, JavaScript Error 0)
- **e2e ผ่านทั้งหมดหลัง `44f669f`:** `schedule-page` 26 ข้อ, `calendar` 8, `schedule-search` 5, `holiday-text` 4, `roster-page` 36 (รวม 79 ข้อ, exit 0 ทุกไฟล์)
- **`npx tsc -b`, `npx eslint .`, `vite build` ผ่าน** (exit 0)
- `@font-face` ฝังใน `roster.html` (~739 KB) **ยังคงไว้** รอเจ้าของโปรเจกต์ตัดสินใจ · `src/legacy.css` ถูกลบแล้ว
- ไม่มี Backend / Supabase / FastAPI / OR-Tools และไม่มีการคำนวณตารางเวรใหม่

## 1. ลำดับการอ่านและเอกสารทั้งหมด

| ไฟล์ | เนื้อหา |
|---|---|
| `AGENTS.md` | คู่มือ Agent: กฎ วิธีรัน วิธีทำงานกับเจ้าของโปรเจกต์ (`CLAUDE.md` ซ้ำกันสำหรับ Claude Code) |
| `docs/HANDOFF.md` | ไฟล์นี้: สถานะงานและวิธีทำต่อ |
| `docs/PROJECT_STATUS.md` | สถานะ: ทำเสร็จ/ยังไม่ทำ ผลทดสอบ ปัญหาค้าง |
| `docs/REQUIREMENTS.md` | ข้อกำหนดทั้งหมดตั้งแต่เริ่มโปรเจกต์ (มีรหัส R-xxx) |
| `docs/ARCHITECTURE.md` | โครงสร้างโค้ด การไหลของข้อมูล ชุดทดสอบ สถาปัตยกรรม Tailwind |
| `docs/DESIGN_SYSTEM.md` | ดีไซน์ที่อนุมัติ: โทเคน สี ตัวอักษร ขนาด ส่วนประกอบ |
| `docs/CHANGELOG.md` | ประวัติการเปลี่ยนแปลง |
| `docs/superpowers/plans/2026-12-09-tailwind-migration.md` | แผน Tailwind Migration (บันทึกประวัติการตัดสินใจ) |
| `tests/README.md` | วิธีรันชุดทดสอบ |

## 2. สภาพแวดล้อม

- Windows 11 · โปรเจกต์ `C:\costume\NurseFlow` · สาขา git `Ai` · Node v24.20.0 · Chrome ที่ `C:\Program Files\Google\Chrome\Application\chrome.exe` (ตั้ง `CHROME_PATH` ถ้าอยู่ที่อื่น)
- Dev Server **5174** เป็นของโปรเจกต์หลัก (ตอนเริ่มเซสชัน 10 ธ.ค. ไม่ได้รันอยู่ ต้องเปิดเองก่อนรันชุดทดสอบ; ตรวจด้วย `curl` ได้ HTTP 200 หลังเปิด) · Server **5173** เป็นสำเนาเก่า `C:\NurseFlow` **ห้ามแตะ ห้ามปิด** (ตอนตรวจครั้งนั้นไม่ตอบสนอง) · ถ้า 5174 ไม่รัน: `cd frontend` แล้ว `npx vite --port 5174 --strictPort`
- `node_modules` ติดตั้งแล้วใน `frontend/` (รวม `tailwindcss` กับ `@tailwindcss/vite` ^4.3.5) · `npm audit` แจ้งช่องโหว่ระดับปานกลาง 4 รายการจากไลบรารี Excel เดิม (`write-excel-file`) ไม่เกี่ยวกับ Tailwind (อย่ารัน `npm audit fix --force`)
- ข้อควรระวังเชลล์: Git Bash กลืนแบ็กสแลช/เครื่องหมายคำพูดใน `node -e` ที่ซับซ้อน → เขียนสคริปต์ลงไฟล์ · ไฟล์ในโปรเจกต์บางไฟล์เป็น CRLF (การแทนที่สตริงที่มี `\n` ล้มเหลวเงียบ ๆ → ใช้เครื่องมือแก้ไฟล์)

## 3. Tailwind CSS Migration (`c3ddeff`) และงานแก้ Scrollbar กล่องเวร (`44f669f`) — เสร็จแล้ว

### 3.1 ขอบเขตที่ทำ

เปลี่ยน Styling ทั้ง Frontend เป็น Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`) ทั้งหน้าตารางเวร หน้าจัดการรายชื่อ ฟอร์ม หน้าต่างนำเข้า Sidebar Layout และ Responsive โดย **หน้าตา/ข้อมูล/การทำงานเหมือนเดิมทุกประการ** — ยืนยันด้วย computed style ของทุกองค์ประกอบและภาพ 61 สถานะ

### 3.2 การตัดสินใจสำคัญ (อย่าเปลี่ยนโดยไม่ตรวจซ้ำ)

1. **ไม่นำเข้า Preflight** — ใช้เฉพาะ `tailwindcss/theme.css` + `tailwindcss/utilities.css` เพราะ Preflight เปลี่ยน `<dialog>`, `::file-selector-button`, `::placeholder`, Radio/Checkbox, ปุ่ม และ margin ของเบราว์เซอร์ ซึ่งดีไซน์เดิมพึ่งพาค่าตั้งต้นเหล่านี้
2. **Base CSS เหลือ 2 กฎ** ใน `src/index.css`: `box-sizing:border-box` และ `button,select,input{font:inherit;color:inherit}`
3. **ไฟล์ CSS เดียว** `frontend/src/index.css` ใช้ทั้ง React (import) และ `roster.html` (`<link rel="stylesheet" href="/src/index.css">`)
4. `@source "../roster.html"` และ `@source not "./data"` (ไม่สแกนไฟล์ข้อมูลตัวเลขขนาดใหญ่)
5. `@theme` ล้างค่าตั้งต้น (`--color-*`, `--text-*`, `--radius-*`) แล้วนิยามโทเคนของโปรเจกต์ (ดู `docs/DESIGN_SYSTEM.md`) · เพิ่ม `--color-sidebar-hover: rgb(255 255 255 / 0.1)` เพื่อให้ computed style ตรงเดิม (ไม่ใช้ `bg-white/10` ที่กลายเป็น `color-mix`)
6. **Breakpoint ต้องเป็น "น้อยกว่าหรือเท่ากับ"** — Tailwind `max-[Npx]` คือ `width < N` จึงใช้ `@custom-variant`:
   - `lte-860`, `lte-600`, `lte-560` → `@media (width <= Npx)` (React)
   - `lte-760`, `lte-390` → `@media (width <= Npx)` (`roster.html`)
   - `cq-lte-860`, `cq-lte-720` → `@container (width <= Npx)` (`#rows`)
   ตรวจขอบเขตด้วยสถานะ `sch-861/860`, `sch-601/600`, `sch-561/560`, `ros-947/946`, `ros-807/806`, `ros-761/760`, `ros-391/390`
7. **ลูกศร `<select>`** ของ `roster.html` อยู่ใน `@utility select-chevron` (appearance, padding-right 28px, background data URL) เพื่อคงค่าทุกค่า
8. **คงชื่อคลาส hook เดิม** ที่ JS/ชุดทดสอบใช้ (`row`, `tag`, `name-line`, `duty-*`, `off-list`, `is-editing`, ฯลฯ) คู่กับ utility — ไม่มี CSS ซ้ำซ้อนและไม่ต้องแก้ selector ของ e2e
9. **โครงสร้าง DOM ไม่เปลี่ยน** เปลี่ยนเฉพาะ `class`/`style` เพื่อให้ชุดตรวจเทียบตามพาธใน DOM ได้

### 3.3 ไฟล์ที่แก้/เพิ่ม (`c3ddeff` และ `44f669f`)

| ไฟล์ | สถานะ |
|---|---|
| `frontend/package.json`, `package-lock.json` | เพิ่ม devDependencies `tailwindcss`, `@tailwindcss/vite` ^4.3.5 |
| `frontend/vite.config.ts` | เพิ่ม `tailwindcss()` ใน plugins |
| `frontend/src/index.css` | จุดเข้า Tailwind + `@theme` + custom variants + `select-chevron` + base 2 กฎ |
| `frontend/index.html` | `<body class="m-0 bg-page font-sans text-body leading-[1.55] text-ink">` |
| `frontend/src/App.tsx` | แปลง layout/iframe/main เป็น utility |
| `frontend/src/components/{Sidebar,Toolbar,Calendar,DayDetail,ShiftBox,RosterTable}.tsx` | แปลงเป็น utility (Logic เดิม) |
| `frontend/src/components/ui.ts` | ไฟล์ใหม่: ชุดคลาสที่ใช้ซ้ำ (สตริงคลาสเต็มเสมอ) |
| `frontend/roster.html` | แปลง Markup + JS ที่สร้าง DOM + CSS เดิมทั้งหมดเป็น utility; เหลือ `@font-face` 4 ชุด; เพิ่ม link `index.css` และ `<body>` |
| `tests/tools/ui-snapshot.mjs`, `ui-compare.mjs` | ไฟล์ใหม่: ชุดตรวจหน้าตา 61 สถานะ |
| `tests/e2e/holiday-text.mjs` | ปรับ selector ให้ตรงคลาส hook ใหม่ (การตรวจเข้มเท่าเดิม) |
| `AGENTS.md`, `docs/*.md` | อัปเดตสถานะ/สถาปัตยกรรม/ดีไซน์/ประวัติ |

`frontend/src/legacy.css` (สำเนา CSS เดิมชั่วคราว) ถูกลบแล้ว — ต้นฉบับอยู่ใน git history ที่ HEAD

### 3.4 จุดสำคัญเฉพาะ `roster.html`

- `@font-face` 4 ชุด (~739 KB base64) **ยังอยู่** — ยังไม่มีกฎใช้ (`:root` ใช้ `IBM Plex Sans Thai…` ชุดเดียวกับทั้งระบบ) แต่รอเจ้าของยืนยันก่อนลบ
- สีป้ายเวร: JS เดิมส่ง `shift-m|a|n|off|t0` → แปลงเป็น `bg-shift-* text-shift-*-ink` (และ `t0` คงพื้นโปร่ง/ขอบเทา) ชุดตรวจยืนยันสีตรงเดิม
- แถวรายชื่อ: `grid-cols-[minmax(0,1fr)_auto_auto]`, `gap-2.5` (10px), `px-3 py-[7px]`, `border-t border-line-soft` — **ไม่ใช้ `first:border-t-0`** เพราะ CSS เดิม `#rows .row` (ID) ชนะ `.duty-list .row:first-child` ทำให้ทุกแถวมีเส้นบน 1px
- ป้ายใน `.off-list`: `[justify-self:start]` (ค่าดิบ `start` ไม่ใช่ `flow-start` ของ utility)
- `#roster-layout`: `[align-items:start]` (ไม่ใช่ `items-start` ที่ได้ `flow-start`) และ transition แบบ 3 ค่าให้ computed ตรงเดิม
- `<select>`: `leading-[normal]` + `[&>option]:leading-[1.55]` (ค่าเดิม select = `normal`, option = 1.55)
- Radio/Checkbox: ต้องมี `bg-white` และ `text-body leading-[1.55]` เพื่อให้ได้พื้นขาว/ขนาดตัวอักษรเดิม
- คง `[hidden]`, `empty:*`, `[&.is-editing]:*`, `backdrop:bg-backdrop`, `motion-reduce:transition-none` ให้พฤติกรรมเดิม

### 3.5 ผลตรวจล่าสุด (หลัง `44f669f`, 10 ธ.ค. 2569)

| รายการ | ผล |
|---|---|
| `node tests/tools/ui-snapshot.mjs after-shiftbox` | 61 สถานะ, JavaScript Error 0 |
| `node tests/tools/ui-compare.mjs baseline after-shiftbox` | 35 สถานะ (`ros-*`, `app-roster-*`) ต่าง 0 · 26 สถานะ (`sch-*`) ต่างเฉพาะ `ShiftBox`/`DayDetail` และพิกัดลงล่าง (+7px/+14–15px) · 0 ความต่างนอกขอบเขต |
| ตรวจ `ShiftBox` จริง (`1400`, `1280`, `601`, `600`, `390`) | ไม่มี Scrollbar ภายใน, ครบ `6/6/5` คน, Desktop สูงเท่ากัน `321px`, Mobile ไม่ล้น |
| `node tests/e2e/schedule-page.mjs` | ผ่าน 26 ข้อ, exit 0 |
| `node tests/e2e/calendar.mjs` | ผ่าน 8 ข้อ, exit 0 |
| `node tests/e2e/schedule-search.mjs` | ผ่าน 5 ข้อ, exit 0 |
| `node tests/e2e/holiday-text.mjs` | ผ่าน 4 ข้อ, exit 0 |
| `node tests/e2e/roster-page.mjs` | ผ่าน 36 ข้อ, exit 0 |
| `npx tsc -b` / `npx eslint .` / `vite build` | ผ่านทั้งหมด, exit 0 |

### 3.5.1 งานหลัง Migration: `9c5c306` (10 ธ.ค. 2569)

- ไฟล์ที่แก้: `frontend/roster.html` (ย้าย `.hand-date` ออกจาก `.subhead` มาเป็นแถวใต้หัวข้อ: `mt-3`, `justify-start`; `.filters` ปรับ `mt-[15px]` → `mt-2`) และ `tests/e2e/roster-page.mjs` (ข้อทดสอบ "date selectors sit below …" ตรวจ `belowHeading`, `leftAligned`, `aboveSearch` ด้วยพิกัด)
- id ของ select (`hand-day`, `hand-month`, `hand-year`) และ Logic ไม่เปลี่ยน
- ผลที่ตรวจแล้ว: `roster-page.mjs` ผ่าน 36/36 · ยังไม่ได้เทียบภาพ/สไตล์ด้วย `ui-compare` (ถ้ารัน จะเห็นความต่างที่ตั้งใจเฉพาะบริเวณหัวกรอบ "รายชื่อทีม" ในสถานะ `ros-*` / `app-roster-*`)

### 3.6 สิ่งที่ยังค้างเฉพาะ Migration

1. **ลบ `@font-face` ใน `roster.html`** (~739 KB) — ต้องได้รับอนุญาตจากเจ้าของก่อน เพราะเป็นฟอนต์ฝังของต้นฉบับ แม้ปัจจุบันไม่มีกฎใช้

### 3.7 ถ้าต้องสร้างค่าฐานใหม่ (เมื่อโฟลเดอร์ชั่วคราวถูกลบ)

`git worktree add <path> 0f33bf7` → `npm ci` ใน `<path>/frontend` → เปิด Vite อีกพอร์ตในนั้น → `NURSEFLOW_URL=http://localhost:<พอร์ต> node tests/tools/ui-snapshot.mjs baseline` (ใช้ `tests/tools` ของโปรเจกต์หลัก) ค่าฐานเดิมจับจากโค้ดที่ Commit ก่อนแตะ Tailwind

## 4. ชุดตรวจเปรียบเทียบหน้าตา (`tests/tools/ui-snapshot.mjs`, `ui-compare.mjs`)

- `ui-snapshot.mjs <label>` เปิด Chrome headless (พอร์ตดีบัก 9355) ไล่ **61 สถานะ** ของทั้งสองหน้า (ตารางเวร: ต่างเดือน/วัน ค้นหา เลื่อนตาราง ชี้เมาส์ โฟกัส จอ 1400/861/860/768/601/600/561/560/390; หน้าจัดการรายชื่อในแอปมี Sidebar; `roster.html` ตรง ๆ: ฟอร์ม ข้อความ ตัวกรอง หน้าต่างนำเข้า ฯลฯ จอ 1400/1366/1280/947/946/807/806/768/761/760/391/390) เก็บ `<tmp>/nurseflow-visual/<label>/<state>.json` (computed style ของทุกองค์ประกอบ ~110 พร็อพเพอร์ตีและพิกัดกล่อง ไม่มีข้อความ) และ `.png`
- `ui-compare.mjs <A> <B>` เทียบ JSON ตามพาธใน DOM (ตัวเลขต่างไม่เกิน 0.06px ถือว่าเท่ากัน) และเทียบภาพทีละพิกเซลใน Chrome (พอร์ต 9356) exit code 1 เมื่อมีความต่าง ตัวเลือก `--no-pixels`
- **ค่าฐาน:** `C:\Users\carto\AppData\Local\Temp\nurseflow-tests\nurseflow-visual\baseline` (61 สถานะ จับจากโค้ดที่ Commit `0f33bf7`) ตรวจแล้วว่านิ่ง: จับซ้ำ 4 ครั้งไม่พบความต่าง และพิสูจน์ว่าตรวจจับได้จริง (ฉีด CSS ผิด → exit 1) · **ภาพมีชื่อบุคลากร ห้ามนำเข้า repo**
- **การตัดสินใจเพื่อให้นิ่ง (อย่าเอาออก):** ปิด LCD text + font hinting · ปิดเคอร์เซอร์กะพริบ · ถ่ายภาพซ้ำจนสองครั้งติดกันเหมือนกัน · บังคับวาดใหม่ในสถานะ Modal · ใช้วิวพอร์ตสูง 905px ในสถานะหน้าต่างนำเข้าไฟล์ 1400px · ไม่กดปุ่มบันทึกในฟอร์มว่าง · เทียบภาพแบบยอมการเลื่อน 1 พิกเซล
- **การทำให้ค่า style เทียบกันได้:** เส้นขอบกว้าง 0 ไม่เทียบสไตล์/สี, outline ที่ไม่มีไม่เทียบรายละเอียด, ลบเครื่องหมายคำพูด/ช่องว่างในชื่อฟอนต์
- ข้อควรระวัง: Chrome ที่เพิ่งปิดอาจทำให้การจับภาพครั้งถัดไปล้มชั่วคราว (หน่วง 4 วินาทีระหว่างรอบ) · ตัวแปร `NURSEFLOW_URL`, `NURSEFLOW_TMP`, `CHROME_PATH` ใช้ได้

## 5. ชุดทดสอบ e2e (`tests/e2e/`)

- ผลล่าสุด **บน `9c5c306`** (10 ธ.ค. 2569, Dev Server 5174, Chrome headless): ผ่านทั้งหมด exit 0 รวม 79/79 — `schedule-page` 26 ข้อ, `roster-page` 36, `calendar` 8, `holiday-text` 4, `schedule-search` 5
- ชุดทดสอบตรวจพฤติกรรม/ข้อมูล/aria/ข้อความ ไม่ได้ผูกกับชื่อคลาส Tailwind (ใช้ hook class เดิม) · ห้ามลดความเข้มของการตรวจเพื่อให้ผ่าน
- วิธีรัน: เปิด Dev Server 5174 ก่อน แล้ว `node tests/e2e/<ไฟล์>.mjs` ทีละไฟล์ (อ่าน `tests/README.md`)

## 6. เรื่องที่รอเจ้าของโปรเจกต์ตัดสินใจ

1. (ตัดสินใจแล้ว) `main` ถูก fast-forward ให้ตรง `Ai` (ไม่ Force Push) · ไม่มีงานค้างเรื่องนี้
2. ลบ `@font-face` ที่ฝังใน `roster.html` (~739 KB ที่ไม่ได้ใช้) หรือไม่
3. ไฟล์ Design Preview 2 ไฟล์ (`docs/NurseFlow_Roster_Design_Preview_V3.html`, `docs/NurseFlow_Calendar_Design_Preview.html`) ยังไม่มีในโฟลเดอร์ — หน้ารายชื่อและปฏิทินทำตามคำอธิบายเป็นข้อความ
4. ฟอนต์: เครื่องนี้ไม่มี IBM Plex Sans Thai/Noto Sans Thai → แสดง Tahoma (น้ำหนัก 600 = 700) จะฝังฟอนต์ไทยเข้าแอปหรือไม่
5. Excel เรียงตามลำดับเดิมของ V7.13 ไม่ตรงกับตารางที่เรียง ก–ฮ (เคยทำให้ตรงแล้วถูกสั่งย้อนกลับ)
6. `gen.cjs` (ตัวสร้าง `schedule.ts`/`nurses.ts` จาก V7.13) อยู่ในโฟลเดอร์ชั่วคราวของเซสชันเดิม ไม่อยู่ใน repo และล้าสมัยเล็กน้อย
7. ยืนยันปฏิทิน 2570 / วันสำคัญ / นโยบายวันหยุด (`balanced` หรือ `base`) กับโรงพยาบาล
8. เริ่ม OR-Tools / FastAPI / Supabase เมื่อสั่ง (ต้องคงกฎ 6–6–5 กลุ่ม 20/27/16 และความเท่าเทียม)

## 7. สิ่งที่ห้ามพลาดเมื่อทำต่อ

- ห้ามแก้ `src/lib/shift.ts`, `src/data/schedule.ts`, `src/data/nurses.ts`
- ห้าม Commit/Push ถ้าไม่ได้สั่ง · ห้ามใส่ชื่อบุคลากรในเอกสาร/ชุดทดสอบ
- ห้ามย้อนงานที่ยังไม่ Commit โดยไม่ถามก่อน
- **ก่อน Commit/Push ทุกครั้งต้องอัปเดตเอกสารที่เกี่ยวข้องให้ตรงกับหลักฐานจริง** (กฎถาวร) แล้วจึงส่งงาน
- รายงานผลตามจริง: Migration ถือว่าเสร็จเพราะชุดตรวจ 61 สถานะไม่พบความต่าง และ e2e ผ่านทั้งหมดแล้ว ห้ามอ้างว่าเสร็จโดยไม่ได้รันซ้ำเมื่อแก้โค้ด
