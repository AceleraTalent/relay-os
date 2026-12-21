# Forth OS (relay-os)

El sistema operativo de una empresa operada con agentes de IA: el mapa de agentes de Relay Brain, pero con los agentes **trabajando de verdad** con Claude. Ves cuáles están trabajando, cuánto cuesta cada uno y apruebas lo que proponen.

Es una demo para un video tutorial y no está pensada para producción. Inspirada en el escritorio de [FounderOS](https://github.com/Bennettxai/FounderOS) (BusinessOS), pero sin Go, Postgres, Redis ni API keys: un solo comando y tu plan de Claude.

![El escritorio de Forth OS](docs/escritorio.png)

Un escritorio tipo Mac: barra de menú, íconos, ventanas que se arrastran, dock, una terminal de agentes y **Forth**, el asistente (el orbe), al que le pides cosas en la barra de abajo: «arranca el día», «abre la bandeja» o cualquier pregunta, que responde Claude con lo que hicieron los agentes. ⌘E abre la **vista espacial**: los 30 agentes en una esfera que gira.

![Vista espacial](docs/vista-espacial.png)

## La app de Mac

Cada push a `main` compila el `.dmg` en GitHub Actions: pestaña **Actions** → «App de Mac» → la última ejecución → **Artifacts** → `Forth-OS-mac-…` (trae `arm64` para chip Apple y `x64` para Intel). No va firmada: la primera vez se abre con clic derecho → Abrir.

## Arrancar desde el código

Requisitos: Node 22 o más nuevo y [Claude Code](https://claude.com/claude-code) instalado, con la sesión iniciada (`claude` en la terminal).

```bash
npm install
npm run app        # la app de escritorio (Electron)
npm start          # la versión web: http://localhost:5173
npm run mac        # en un Mac: genera el .dmg en release/
```

## Qué hace

- **Ejecutar un agente**: en su ficha, «Ejecutar ahora» corre `claude -p` con su SOP y sus notas del cerebro, y la respuesta aparece mientras se escribe.
- **Agentes en vivo**: el nodo late en el mapa, sale un haz del cerebro hasta él y la consola muestra lo que va escribiendo.
- **Gasto**: medidor de hoy, panel con la semana, la proyección al mes, el desglose por área y los agentes que más gastan. Es el costo equivalente en la API que reporta Claude Code; con un plan de Claude se descuenta de tu límite de uso, no se cobra aparte.
- **Arrancar el día**: un agente por área trabajando a la vez (seis en unos 8 s).
- **Bandeja de aprobación**: lo que un agente no puede decidir solo espera aquí a que una persona lo apruebe o lo rechace.
- **Forth y la terminal**: órdenes («corre lead scorer», «vista espacial») o preguntas, que responde `claude -p` con el equipo, lo que hicieron hoy y el gasto como contexto (`/api/preguntar`).

## Cómo está hecho

| Archivo | Qué es |
| --- | --- |
| `servidor/agentes.ts` | La API (`/api/agente/<id>` lanza `claude -p` y transmite NDJSON; `/api/preguntar`, `/api/ejecuciones`, `/api/decision`, `/api/estado`), usada por Vite y por Electron |
| `electron/main.ts` | La app de escritorio: servidor local y PATH de la shell para encontrar `claude` |
| `src/escritorio/` | El escritorio: `Mac.tsx` (menú, íconos, dock, Forth), `Ventana.tsx`, `ventanas.ts`, `Terminal.tsx`, `Espacial.tsx`, `forth.ts` (órdenes y preguntas) y `mac.css` |
| `src/ui/Escritorio.tsx` | Las terminales de agentes en vivo (ventana «Agentes») |
| `.github/workflows/mac.yml` | Compila el `.dmg` en una máquina macOS de GitHub |
| `servidor/ejemplo.json` | Una semana de ejecuciones reales, para que la demo abra llena |
| `datos/` | Lo que pasa en tu máquina: ejecuciones y decisiones (fuera de git) |
| `src/agentes.ts` | Store de ejecuciones, cálculo del gasto y la rutina del día |
| `src/ui/Consola.tsx`, `src/ui/Salida.tsx` | Consola en vivo y salida de cada agente |
| `src/data/org.ts`, `src/data/brain.ts` | La organización y el cerebro de ejemplo (de Relay Brain) |

Variables opcionales: `RELAY_MODELO` (por defecto `haiku`) y `RELAY_DATOS` (carpeta del historial).

Para empezar de cero, borra la carpeta `datos/` (en la app: `~/Library/Application Support/relay-os/datos` en Mac).

El tutorial paso a paso para grabar está en [TUTORIAL.md](TUTORIAL.md). Cada paso tiene su tag (`paso-0` … `paso-6`).

Foto de fondo: «Tunnel View, Yosemite Valley» de David Iliff ([Diliff](https://commons.wikimedia.org/wiki/File:Tunnel_View,_Yosemite_Valley,_Yosemite_NP_-_Diliff.jpg)), licencia [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
