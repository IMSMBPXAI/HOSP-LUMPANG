import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { staffSeed } from './src/data/nurses.ts'
import { assignmentsByDate } from './src/lib/hands.ts'

// ส่งข้อมูลบุคลากรชุดเดียวกับหน้าตารางเวร (src/data/nurses.ts) ให้หน้าจัดการรายชื่อ
// หน้า roster.html อ่านค่าจาก window.NURSEFLOW_STAFF เป็นข้อมูลตั้งต้น
// และอ่านประเภทเวร/ตำแหน่งมือรายวันจากตารางเวร (window.NURSEFLOW_ASSIGN) เพื่อแสดงใต้ชื่อ
function rosterStaff(): Plugin {
  return {
    name: 'nurseflow-roster-staff',
    transformIndexHtml: {
      order: 'pre',
      handler(_html, ctx) {
        if (!ctx.path.endsWith('/roster.html')) return
        const json = JSON.stringify(staffSeed).replace(/</g, '\\u003c')
        const assign = JSON.stringify(assignmentsByDate())
        return [
          {
            tag: 'script',
            children: `window.NURSEFLOW_STAFF=${json};window.NURSEFLOW_ASSIGN=${assign};`,
            injectTo: 'head-prepend',
          },
        ]
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), rosterStaff()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        roster: resolve(import.meta.dirname, 'roster.html'),
      },
    },
  },
})
