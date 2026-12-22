import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { agentes } from './servidor/agentes.ts'

// `npm run demo` (modo «demo»): un solo HTML con todo adentro —código, fuentes y la pintura—
// que se abre con doble clic, sin servidor ni Claude Code. Los agentes se simulan en el navegador.
export default defineConfig(({ mode }) =>
  mode === 'demo'
    ? {
        base: './',
        plugins: [
          react(),
          viteSingleFile(),
          {
            name: 'fondo-adentro',
            transformIndexHtml: (html: string) =>
              html.replace(
                '</head>',
                `<style>.hypr__fondo{background-image:radial-gradient(120% 90% at 50% 40%,transparent 55%,rgba(10,6,2,.35)),url(data:image/jpeg;base64,${readFileSync('public/fondo.jpg').toString('base64')})!important}</style></head>`,
              ),
          },
        ],
        define: { 'import.meta.env.VITE_DEMO': '"1"' },
        publicDir: false,
        build: { outDir: 'dist-demo', assetsInlineLimit: 100_000_000 },
      }
    : { plugins: [react(), agentes()] },
)
