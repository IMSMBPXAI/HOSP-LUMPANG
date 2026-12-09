import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { staffSeed } from './src/data/nurses.ts'

// ส่งข้อมูลบุคลากรชุดเดียวกับหน้าตารางเวร (src/data/nurses.ts) ให้หน้าจัดการรายชื่อ
// หน้า roster.html อ่านค่าจาก window.NURSEFLOW_STAFF เป็นข้อมูลตั้งต้น
function rosterStaff(): Plugin {
  return {
    name: 'nurseflow-roster-staff',
    transformIndexHtml: {
      order: 'pre',
      handler(_html, ctx) {
        if (!ctx.path.endsWith('/roster.html')) return
        const json = JSON.stringify(staffSeed).replace(/</g, '\\u003c')
        return [{ tag: 'script', children: `window.NURSEFLOW_STAFF=${json};`, injectTo: 'head-prepend' }]
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), rosterStaff()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        roster: resolve(import.meta.dirname, 'roster.html'),
      },
    },
  },
})
