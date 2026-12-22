// La app de escritorio: un servidor local con la misma API que usa Vite, y una ventana de vidrio.
import { app, BrowserWindow, screen, shell } from 'electron'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { homedir } from 'node:os'
import { delimiter, extname, join, normalize } from 'node:path'
import { api, configurar } from '../servidor/agentes.ts'

const MAC = process.platform === 'darwin'

// Una app abierta desde el Finder no hereda el PATH de la terminal: lo pedimos a la shell
// de la persona y sumamos los lugares donde suele instalarse Claude Code.
function prepararPath() {
  const extra = [join(homedir(), '.local/bin'), join(homedir(), '.claude/local'), join(homedir(), '.npm-global/bin'), '/opt/homebrew/bin', '/usr/local/bin']
  let desdeShell = ''
  try {
    desdeShell = execFileSync(process.env.SHELL || (MAC ? '/bin/zsh' : '/bin/bash'), ['-ilc', 'printf "%s" "$PATH"'], { timeout: 4000, encoding: 'utf8' })
  } catch {
    /* sin shell: nos quedamos con los lugares conocidos */
  }
  const partes = [...desdeShell.split(delimiter), ...(process.env.PATH || '').split(delimiter), ...extra].filter(Boolean)
  process.env.PATH = [...new Set(partes)].join(delimiter)
  const claude = process.env.PATH.split(delimiter).map((d) => join(d, 'claude')).find((f) => existsSync(f))
  return claude || 'claude'
}

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
}

function servidor(raiz: string): Promise<number> {
  const srv = createServer((req, res) =>
    api(req, res, () => {
      // Archivos de la interfaz ya compilada; cualquier otra ruta devuelve index.html
      const ruta = normalize(decodeURIComponent((req.url || '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '')
      let f = join(raiz, ruta)
      if (!existsSync(f) || ruta === '/' || ruta === '\\') f = join(raiz, 'index.html')
      res.setHeader('Content-Type', TIPOS[extname(f)] || 'application/octet-stream')
      res.end(readFileSync(f))
    }),
  )
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok((srv.address() as AddressInfo).port)))
}

async function abrir() {
  const claude = prepararPath()
  const base = app.getAppPath()
  configurar({ claude, datos: join(app.getPath('userData'), 'datos'), ejemplo: join(base, 'servidor', 'ejemplo.json') })
  const puerto = await servidor(join(base, 'dist'))

  // Forth OS ocupa la pantalla completa, como un sistema operativo: su barra de menú reemplaza
  // la del Mac. Se sale con el botón rojo de la barra o ⌘Q.
  const { x, y, width, height } = screen.getPrimaryDisplay().workArea
  const win = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 1000,
    minHeight: 640,
    title: 'Forth OS',
    show: false,
    frame: false,
    backgroundColor: '#1a1410',
    ...(MAC ? { simpleFullscreen: true } : { autoHideMenuBar: true }),
  })
  win.once('ready-to-show', () => {
    if (MAC) win.setSimpleFullScreen(true)
    else win.maximize()
    win.show()
  })
  // Los enlaces externos se abren en el navegador
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.loadURL(`http://127.0.0.1:${puerto}/?app=${MAC ? 'mac' : 'escritorio'}`)
}

app.whenReady().then(abrir)
app.on('window-all-closed', () => app.quit())
