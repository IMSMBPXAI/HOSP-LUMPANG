# Tailwind CSS v4 Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (งานนี้ทำเองในเซสชันเดียว ตามที่เจ้าของโปรเจกต์สั่งให้ลงมือต่อเนื่อง) Steps use checkbox (`- [ ]`) syntax.

**Goal:** เปลี่ยนวิธีเขียน Styling ของ Frontend ทั้งหมด (หน้าตารางเวร React + `frontend/roster.html` + Sidebar) จาก CSS เดิมเป็น Tailwind CSS v4 โดยหน้าตาและการทำงานเหมือนเดิมทุกประการ

**Architecture:** ไฟล์ CSS เดียว `frontend/src/index.css` เป็นจุดเข้าของ Tailwind (`@import "tailwindcss"` + `@theme` เก็บ Design Tokens: ฟอนต์ ขนาด สี) ใช้ร่วมกันทั้งแอป React (import ใน `main.tsx`) และ `roster.html` (`<link>`) ปรับ markup ให้ใช้ utility class แบบเต็มสตริง (สแกนเนอร์ของ Tailwind อ่านชื่อคลาสที่ประกอบแบบไดนามิกไม่ได้) โครงสร้าง DOM ไม่เปลี่ยน มีแค่ค่า `class` ที่เปลี่ยน เพื่อให้เทียบค่า style รายองค์ประกอบกับฐานได้

**Tech Stack:** Tailwind CSS v4, `@tailwindcss/vite`, Vite 8, React 19, TypeScript 6, Chrome headless (CDP) สำหรับชุดตรวจ

**Spec:** คำสั่งงานของเจ้าของโปรเจกต์ (เซสชัน 9 ธ.ค. 2569) + `CLAUDE.md` + `docs/PROJECT_STATUS.md`

## Global Constraints

- ห้ามออกแบบ UI ใหม่ ห้ามเปลี่ยน Requirement ข้อมูล Nurse ID กฎ 6–6–5 Logic (`src/lib/shift.ts` ห้ามแก้) Backend ฐานข้อมูล
- ฟอนต์ชุดเดียวกับหน้าตารางเวร `"IBM Plex Sans Thai","Noto Sans Thai",Tahoma,sans-serif` บรรทัดสูง 1.55 น้ำหนัก 700/600/400 ตาม `CLAUDE.md` ข้อ 8
- สีประจำเวร: เช้า `#fef0ce/#805715` บ่าย `#deedf9/#235e91` ดึก `#e9e3f7/#62448f` ไม่มีเวร `#e8edf1/#516071`
- ภาพหน้าจอและ JSON ของชุดตรวจมีชื่อบุคลากร เก็บในโฟลเดอร์ชั่วคราวเท่านั้น ห้ามอยู่ใน repo
- ไม่ Commit ไม่ Push ติดตั้ง Package ได้ครั้งเดียว (`tailwindcss`, `@tailwindcss/vite`)

## Review Focus

- Preflight ของ Tailwind ตั้ง `margin:0` ทุกองค์ประกอบ ทำให้ `<dialog>` (หน้าต่างนำเข้าไฟล์) เสียการจัดกึ่งกลางของเบราว์เซอร์ → ต้องกำหนด `m-auto` และตรวจตำแหน่งเทียบฐาน
- ชื่อคลาสที่ประกอบด้วย `+` (เช่น `'shift-'+k`, `'row'+(selected?' selected':'')`) จะไม่ถูกสร้างเป็น CSS → ต้องเขียนคลาสเต็มสตริง และตรวจสีป้ายครบทุกเวร
- `@max-*` ของ Container Query และ `max-*` ของ Tailwind อาจเป็น "น้อยกว่า" ไม่ใช่ "น้อยกว่าหรือเท่ากับ" ต่างจาก `max-width` เดิม → ตรวจที่ความกว้างขอบพอดี
- กรอบโฟกัส: เมาส์ = ขอบเทา, Tab/ลูกศร = กรอบน้ำเงิน (ใช้ `data-input` บน `<html>`) ต้องคงพฤติกรรม
- ตารางหน้าต่างนำเข้าไฟล์ถูกสร้างด้วย JavaScript และจัดสไตล์ด้วย selector ลูกหลาน (`.imp-scroll td:nth-child(4)`) → ใช้ arbitrary variant บนตัวห่อ ไม่แก้ตรรกะการนำเข้า

---

### Task 1: ชุดตรวจเปรียบเทียบหน้าตา (ทำก่อนแก้โค้ดจริง)

**Files:**
- Create: `tests/tools/ui-snapshot.mjs`, `tests/tools/ui-compare.mjs`
- Modify: `tests/README.md`

**Interfaces:**
- Produces: `node tests/tools/ui-snapshot.mjs <label>` เขียน `<tmp>/nurseflow-visual/<label>/` (ต่อสถานะ: `<state>.json` ค่า computed style ของทุกองค์ประกอบ + `<state>.png`) · `node tests/tools/ui-compare.mjs <labelA> <labelB>` พิมพ์ความต่างทางสไตล์/พิกเซล exit 1 ถ้ามีความต่าง

- [ ] เขียนชุดตรวจ ครอบคลุมหน้าตารางเวรและหน้าจัดการรายชื่อทุกสถานะ (ฟอร์ม หน้าต่างนำเข้า ข้อความแจ้งเตือน Hover/Focus จอกว้าง 1400/1280 จอ 768/390)
- [ ] จับค่าฐาน `before` จากโค้ดปัจจุบัน และรันเทียบ `before` กับ `before` ต้องไม่พบความต่าง (ผ่านโดยสร้างขึ้น)
- [ ] **Red:** จงใจฉีด CSS ผิดตอนจับภาพ ชุดเทียบต้องรายงานความต่างและ exit 1 (พิสูจน์ว่าตรวจจับได้จริง)

### Task 2: ติดตั้งและตั้งค่า Tailwind

**Files:** Modify `frontend/package.json`, `frontend/vite.config.ts`, `frontend/index.html`, `frontend/roster.html` (`<link>`), `frontend/src/index.css` (เป็นจุดเข้า Tailwind + `@theme`)

- [ ] `npm install -D tailwindcss @tailwindcss/vite` (ครั้งเดียว) และเพิ่ม `tailwindcss()` ใน `vite.config.ts`
- [ ] ตัดสินใจเรื่อง Preflight หลังอ่านไฟล์ `preflight.css` จริง แล้วตั้ง Design Tokens
- [ ] **Red:** จับภาพ `after-setup` เทียบกับ `before` ก่อนย้าย markup ต้องเห็นความต่างที่เกิดจาก Preflight

### Task 3: ย้ายหน้าตารางเวร + Sidebar (React)

**Files:** Modify `frontend/src/App.tsx`, `components/{Sidebar,Toolbar,Calendar,DayDetail,ShiftBox,RosterTable}.tsx`, `frontend/index.html`

- [ ] แทนที่ `className` เดิมด้วย utility class เต็มสตริง ตรวจเทียบ `before` จนไม่มีความต่าง ลบกฎ CSS เดิมของส่วนนั้นเมื่อผ่าน

### Task 4: ย้ายหน้าจัดการรายชื่อ (static markup + JS ที่สร้างองค์ประกอบ + หน้าต่างนำเข้า)

**Files:** Modify `frontend/roster.html`

- [ ] ลบ `@font-face` ที่ฝังไว้และไม่ถูกใช้ (ตรวจแล้วว่าไม่มีกฎใดอ้างถึงฟอนต์นั้น) แล้วแปลง markup ทีละส่วน: การ์ดสรุป → หัวกรอบ/ตัวกรอง → รายชื่อ 2 ส่วน → ฟอร์ม → หน้าต่างนำเข้า
- [ ] ตรวจเทียบ `before` จนไม่มีความต่าง

### Task 5: ทำความสะอาด CSS และตรวจก่อนส่งงาน

- [ ] ลบ CSS เดิมที่ไม่ใช้ เหลือเฉพาะที่จำเป็นพร้อมเหตุผล
- [ ] รัน: ชุดตรวจเปรียบเทียบ, `tests/e2e/*` ทั้ง 5 ไฟล์, `npx tsc -b`, `npx eslint .`, `vite build`, ตรวจ JavaScript Error ในเบราว์เซอร์
- [ ] รีวิวโค้ด, อัปเดต `CLAUDE.md`, `docs/PROJECT_STATUS.md`, `tests/README.md`
