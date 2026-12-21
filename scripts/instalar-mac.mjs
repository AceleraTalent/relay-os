// Compila Forth OS para este Mac y la instala en /Applications, reemplazando la versión anterior.
// Uso: npm run mac:instalar  (solo en macOS). Los datos de la app (userData) no se tocan.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

if (process.platform !== 'darwin') {
  console.error('Esto solo funciona en un Mac.')
  process.exit(1)
}

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts })
const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
const APP = 'Forth OS.app'
const destino = join('/Applications', APP)

console.log(`\n› Compilando Forth OS para ${arch}…`)
run('npx', ['vite', 'build'])
run('node', ['scripts/main.mjs'])
rmSync('release', { recursive: true, force: true })
run('npx', ['electron-builder', '--mac', 'dir', `--${arch}`, '--publish', 'never'])

const carpeta = readdirSync('release').find((d) => d.startsWith('mac') && existsSync(join('release', d, APP)))
if (!carpeta) {
  console.error('No encontré la app compilada en release/.')
  process.exit(1)
}
const origen = join('release', carpeta, APP)

console.log('\n› Cerrando la versión abierta, si hay una…')
try {
  execFileSync('osascript', ['-e', 'tell application "Forth OS" to quit'], { stdio: 'ignore' })
} catch {}
try {
  execFileSync('pkill', ['-x', 'Forth OS'], { stdio: 'ignore' })
} catch {}

console.log(`› Instalando en ${destino}…`)
rmSync(destino, { recursive: true, force: true })
run('ditto', [origen, destino])
// Sin firma de Apple: firma local (ad hoc) y sin cuarentena, para que abra sin avisos
run('xattr', ['-cr', destino])
run('codesign', ['--force', '--deep', '--sign', '-', destino])

run('codesign', ['--verify', '--deep', destino])
console.log('\n✓ Forth OS quedó instalada en Aplicaciones.')
if (!process.env.FORTH_NO_ABRIR) run('open', [destino])
