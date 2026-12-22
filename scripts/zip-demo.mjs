// Empaqueta la versión de doble clic: Forth-OS.zip → «Forth OS/Abrir Forth OS.html»
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, rmSync, statSync } from 'node:fs'

rmSync('release/demo', { recursive: true, force: true })
mkdirSync('release/demo/Forth OS', { recursive: true })
copyFileSync('dist-demo/index.html', 'release/demo/Forth OS/Abrir Forth OS.html')
rmSync('release/Forth-OS.zip', { force: true })
// bsdtar en Linux y en Mac; zip si no está
try {
  execFileSync('bsdtar', ['-a', '-cf', '../Forth-OS.zip', 'Forth OS'], { cwd: 'release/demo' })
} catch {
  execFileSync('zip', ['-r', '-q', '../Forth-OS.zip', 'Forth OS'], { cwd: 'release/demo' })
}
console.log(`✓ release/Forth-OS.zip (${(statSync('release/Forth-OS.zip').size / 1e6).toFixed(1)} MB): descomprimir y abrir «Abrir Forth OS.html»`)
