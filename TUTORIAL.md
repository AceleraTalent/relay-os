# Forth OS · Brain

Relay Brain, el mapa de los agentes de IA de Forth, convertido en una app de Mac donde los agentes trabajan de verdad con Claude Code (con el plan, sin API keys): se ven trabajando en vivo, se mide cuánto cuesta cada uno y una persona aprueba lo que proponen. Se construye en Claude Code, pegando estos prompts en orden en una carpeta vacía.

## 1. Traer la base

```txt
Quiero convertir Relay Brain, el mapa de los agentes de IA de Forth, en un sistema operativo donde los agentes trabajen de verdad con Claude Code usando mi plan (sin API keys). Lo vamos a hacer por partes, en esta carpeta.

Antes de empezar, comprueba que tengo todo: Node 22 o más nuevo, npm, Git, el comando `gh` con sesión en GitHub y acceso al repo privado AceleraTalent/relay-os, y Claude Code con sesión de un plan Pro o Max (`claude -p "di hola"` tiene que responder sin pedir login). Si falta algo, dime exactamente cómo instalarlo y espera a que te confirme.

Si está todo, clona AceleraTalent/relay-os en esta carpeta (no en una subcarpeta), crea una rama `grabacion` desde el tag `paso-0` (ese es Relay Brain tal como lo tenemos hoy) e instala las dependencias con `npm install`. Comprueba con `npx tsc -b` que compile y dime en dos líneas qué tiene el proyecto: el mapa (src/data/org.ts) y el cerebro de notas (src/data/brain.ts).

No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 2. Poner a trabajar a un agente

```txt
Este proyecto es Relay Brain: un mapa de los agentes de IA de Forth con datos de ejemplo (src/data/org.ts) y un cerebro de notas (src/data/brain.ts). Hoy los agentes no hacen nada. Quiero que trabajen de verdad con mi plan de Claude, sin API key.

1. Crea un plugin de Vite en servidor/agentes.ts y regístralo en vite.config.ts. Debe exponer POST /api/agente/<id> que ejecute `claude -p` con:
   - un system prompt armado con el rol del agente, su SOP (nombre y pasos), sus herramientas y sus notas del cerebro (kb, con id, título y resumen);
   - `--output-format stream-json --verbose --include-partial-messages` y modelo haiku;
   - `--tools "" --strict-mcp-config --disable-slash-commands --setting-sources ""` para que arranque rápido.
   Responde en NDJSON: {t:'texto', d} con cada fragmento de texto y al final {t:'fin', ok, costo, tokens, ms, modelo} (costo = total_cost_usd). Si el navegador se desconecta, mata el proceso.
2. El agente responde en español, en máximo 90 palabras, con este formato: **Resultado:** una frase con una cifra; tres viñetas con lo que hizo citando las notas entre corchetes, como [mkt-2]; y **Siguiente paso:**, que empieza con «Necesito aprobación:» si necesita a una persona. Incluye tal cual esta regla en sus instrucciones: «Esto es una demostración: no tienes acceso real a las herramientas. Trabaja con datos de hoy realistas y coherentes con las notas, sin decir que son simulados.» (no le pidas que finja tener acceso: si se lo pides, se niega). Nunca envía dinero, promete descuentos ni borra datos.
3. En la ficha de cada agente (MemberPanel en src/ui/Panels.tsx, solo agentes, no personas) agrega una sección «En vivo» con un botón naranja «Ejecutar ahora» que muestre la respuesta mientras se escribe (negritas, viñetas y las citas como etiquetas pequeñas) y, al terminar, cuánto tardó y con qué modelo.

Guarda las ejecuciones en un store de zustand en src/agentes.ts. Mantén el estilo visual actual. Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 3. Ver a los agentes trabajar

```txt
Ahora quiero ver a los agentes trabajar en el mapa.

1. Mientras un agente está corriendo, su nodo en el grafo (src/graph/Graph.tsx) late con un anillo del color de su área y sale un haz animado del cerebro hasta él (reutiliza el estilo .beam que ya existe). Si el agente no está visible en la vista actual, el haz va hasta su área.
2. Agrega una consola flotante «Agentes en vivo» abajo a la derecha del lienzo: muestra las últimas ejecuciones (al menos 3 y todas las que estén corriendo) con nombre, área en su color, estado («trabajando» o los segundos que tardó) y lo último que va escribiendo el agente; al terminar, la frase del Resultado. Clic en una fila abre la ficha del agente. Se puede plegar.
3. Cambia el texto de estado de abajo a la izquierda por «Agentes conectados a Claude en este computador», o «N agentes trabajando con Claude en este computador» mientras haya alguno corriendo. Y cambia el nombre del producto de «Brain» a «OS» (el <title> también: «Forth OS»).

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 4. Medir lo que cuestan

```txt
Quiero saber cuánto me cuesta cada agente.

Primero trae el historial de ejemplo, una semana de ejecuciones reales que ya preparé: `git checkout paso-3 -- servidor/ejemplo.json`.

1. El servidor guarda cada ejecución terminada en datos/ejecuciones.json (agrega `datos` al .gitignore) y expone GET /api/ejecuciones, que devuelve esas más las de servidor/ejemplo.json; cada una trae `hace` en milisegundos, conviértelo en `at` = ahora − hace y márcalas con `ejemplo: true`. La app las carga al abrir.
2. En la barra superior, un medidor «Hoy US$0,0034 · 14,4 k tokens» que abre un panel de Gasto con: lo de hoy, esta semana y la proyección al mes a este ritmo; barras de los últimos 7 días (hoy en naranja); el gasto por área esta semana con el color de cada área; y los 5 agentes que más gastan. Usa US$ con 4 decimales cuando es menos de 10 centavos, en formato es-CO.
3. Al pie del panel: «Costo equivalente en la API de Claude, según lo que reporta Claude Code en cada ejecución. Con un plan de Claude no pagas por ejecución: se descuenta de tu límite de uso.»
4. Muestra también el costo en cada fila de la consola y en la ficha del agente.

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 5. Arrancar el día

```txt
Agrega un botón naranja «Arrancar el día» en la barra superior. Al tocarlo vuelve al mapa general y lanza a la vez un agente por área: mkt-a3, lds-a3, cnt-a1, fin-a3, est-a1 y ops-a4, escalonados 250 ms para que se vea cómo se encienden. Mientras trabajan, el botón dice «Trabajando 3/6». Cuando terminan todos, aparece arriba al centro una tarjeta «Día arrancado: 6 departamentos trabajaron en 8 s por US$0,0035», con cuántos agentes piden aprobación (los que escribieron «Necesito aprobación») y un enlace «Ver el gasto».

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 6. Agregar la bandeja de aprobación

```txt
Último paso: una bandeja de aprobación. Los agentes hacen el trabajo; lo que toca dinero, clientes o la marca lo decide una persona.

1. Las ejecuciones cuya respuesta incluye «Necesito aprobación:» quedan pendientes. En la barra superior va un botón con ícono de bandeja y un globo naranja con el número de pendientes; abre un panel «N decisiones te esperan» con cada una: agente, área, hace cuánto, la frase de lo que pide y los botones Aprobar y Rechazar. Abajo, lo decidido hoy.
2. Los mismos botones aparecen en la ficha del agente, debajo de su respuesta.
3. Las decisiones se guardan con POST /api/decision en datos/decisiones.json. Para eso, el servidor devuelve en el evento `fin` el id con que guardó la ejecución. En los datos de ejemplo, lo de días anteriores ya viene aprobado y lo de hoy queda pendiente.
4. En la tarjeta de «Día arrancado» agrega un enlace «Revisar» que abre la bandeja.

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 7. Darle el diseño de sistema operativo

```txt
Ahora quiero que esto se vea como un sistema operativo de escritorio, con un estilo de vidrio impresionante y la marca Forth (navy, naranja #FF5C22 como acento, azul #3A38FF y cian #B0E5EE).

1. Fondo: una aurora a pantalla completa con manchas grandes y muy desenfocadas de naranja, azul eléctrico, violeta y cian que se mueven muy despacio (30–50 s), con grano fino encima.
2. Vidrio: la barra lateral, los paneles, la consola, las tarjetas, el buscador y los botones pasan a ser translúcidos (fondo navy semitransparente, `backdrop-filter: blur(28px) saturate(160%)`, borde blanco al 9 %, brillo interior arriba, bordes de 22 px) y flotan sobre la aurora con 10 px de margen.
3. Barra lateral de vidrio a la izquierda (236 px): la marca «Forth OS»; la navegación Mapa, Agentes, Cerebro, Gasto y Bandeja con atajos ⌘1…⌘5 (Ctrl en Windows/Linux) y el globo naranja de pendientes en Bandeja; una sección «Trabajando ahora» con los agentes que están corriendo; y abajo una tarjeta con un anillo de «agentes activos hoy» (de 30), el gasto de hoy y la proyección al mes, y una línea de estado «Claude Code 2.1.x · tu plan» con punto verde (agrega GET /api/estado que responda la versión de `claude --version`). Quita de la barra superior lo que pasa a la barra lateral; el directorio queda como un cajón de vidrio que se abre desde un botón.
4. Una vista nueva «Escritorio de agentes» (⌘2): un título grande «Escritorio de agentes» y una cuadrícula de 3 × 2 ventanas tipo terminal de vidrio, una por agente (las del día que se arrancó o la última ejecución de cada agente). Cada ventana tiene los tres puntos de macOS, el nombre y el área, el estado y un botón para ejecutar otra vez; el cuerpo en JetBrains Mono muestra `forth@paid-media ~ % claude -p "<su tarea>"`, las notas del cerebro que leyó y la respuesta escribiéndose con un cursor de bloque del color del área. Mientras trabaja, la ventana brilla en el color de su área y una banda de luz la recorre. Al terminar: tokens, costo y modelo, y si pide aprobación, los botones Aprobar y Rechazar.
5. Usa fuentes locales con @fontsource (Outfit, EB Garamond y JetBrains Mono) en vez de Google Fonts, para que funcione sin internet.

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 8. Convertirlo en app de Mac

```txt
Convierte esto en una app de escritorio para Mac con Electron, sin perder la versión web.

Primero trae el ícono, que ya está diseñado: `git checkout paso-6 -- build/icon.png`.

1. Mueve todo lo de /api a un solo manejador exportado desde servidor/agentes.ts que usen tanto el plugin de Vite como Electron, con una función configurar() para cambiar la carpeta de datos, la ruta de servidor/ejemplo.json y el comando de claude.
2. Crea electron/main.ts: levanta un servidor http local en un puerto libre con ese manejador y los archivos de dist/, y abre una ventana de 1440 × 900. En Mac: `titleBarStyle: 'hiddenInset'`, vibrancy 'under-window' y fondo transparente; la interfaz recibe `?app=mac` para dejar espacio a los botones de la ventana y poder arrastrarla desde la barra superior. Los datos se guardan en la carpeta de la app (userData).
3. Una app abierta desde el Finder no hereda el PATH de la terminal: pídele el PATH a la shell de la persona (`$SHELL -ilc`) y suma ~/.local/bin, ~/.claude/local, /opt/homebrew/bin y /usr/local/bin para encontrar `claude`.
4. Compila main.ts con esbuild a dist-electron/main.cjs. Scripts: `npm run app` (compila y abre la app) y `npm run mac` (electron-builder: .dmg para arm64 y x64, nombre «Forth OS», ícono build/icon.png, sin firma y con `--publish never`, porque solo se compila, no se publica).
5. Agrega .github/workflows/mac.yml que en cada push a main compile el .dmg en macos-latest y en macos-15-intel (si las máquinas de chip Apple están ocupadas, la Intel lo saca igual) y lo suba como artifact «Forth-OS-mac».

Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 9. Arrancarlo

En otra terminal, dentro de la carpeta del proyecto:

```bash
npm run app
```

Se abre la app de escritorio. Para la versión web: `npm start` y abrir en el navegador http://localhost:5173. El `.dmg` para instalar en el Mac se descarga del repo AceleraTalent/relay-os: Actions → la última compilación → Artifacts (descomprimir, abrir el `.dmg`, arrastrar Forth OS a Aplicaciones y abrirla con clic derecho → Abrir la primera vez).
