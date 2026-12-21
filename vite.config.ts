import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { agentes } from './servidor/agentes.ts'

export default defineConfig({
  plugins: [react(), agentes()],
})
