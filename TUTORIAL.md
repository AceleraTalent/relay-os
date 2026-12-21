# Tutorial: Forth OS, agentes de IA trabajando en vivo con Claude

**Qué vende el video:** «Le di a mi empresa un sistema operativo: una app de Mac donde veo a mis agentes de IA trabajar en vivo, cuánto me cuesta cada uno, y yo solo apruebo». La toma principal es **Arrancar el día** en el **Escritorio de agentes**: seis terminales de vidrio, una por departamento, escriben a la vez, y en unos 8 segundos dicen qué hicieron y cuánto costó (menos de un centavo de dólar).

**En qué nos diferenciamos de FounderOS** (el repo del reel de Bennett Spooner): aquel pide Go, Postgres, Redis, Elixir y API keys, y está en inglés. El nuestro parte de una herramienta que ya usamos (Relay Brain), está en español, arranca con un solo comando y usa el plan de Claude de quien lo graba. No hay API key.

![Resultado final](docs/escritorio-listo.png)

---

## Antes de grabar

**Requisitos**
- Node 22 o más nuevo (`node --version`).
- Claude Code instalado y con la sesión iniciada: en la terminal, `claude` debe abrir sin pedir login. La IA de los agentes sale del plan de esa cuenta.
- Git y acceso al repo `AceleraTalent/relay-os`.

**Dejar el entorno limpio** (unos 2 minutos):

```bash
git clone git@github.com:AceleraTalent/relay-os.git
cd relay-os
git checkout paso-0          # Relay Brain tal como lo tenemos hoy
npm install
npm start                    # comprobar que abre el mapa; luego Ctrl+C
```

Para grabar, crea una rama desde `paso-0` (`git switch -c grabacion`). Así cada prompt construye encima y siempre puedes volver a un tag.

**Cuánto tarda:** cada prompt tarda entre 3 y 8 minutos en Claude Code (ver la tabla de tiempos al final). Con la explicación, el video completo da para 20 a 30 minutos de grabación bruta.

**Cómo se usa cada paso:** abre Claude Code en la carpeta del proyecto (`claude`), pega el prompt tal cual y deja que trabaje. Si te pide permiso para editar archivos o correr `npx tsc`, acéptalo. Deja `npm start` corriendo en otra terminal: Vite recarga solo y en el navegador se ve cada cambio.

---

## Paso 0 · Lo que ya tenemos (tag `paso-0`)

**Qué se explica:** Relay Brain es el mapa de Forth: 6 áreas, 30 agentes de IA, 6 personas, sus tareas, sus herramientas y un cerebro de 84 notas. Es precioso, pero es una maqueta: los agentes no hacen nada. Hoy los vamos a poner a trabajar.

**Qué debe verse:** el mapa radial con «Think human. Operate AI.». Toca un área, un agente y el cerebro. Haz la pregunta sugerida «¿Por qué perdemos negocios?».

---

## Paso 1 · Un agente que trabaja de verdad (tag `paso-1`)

**Qué se explica:** cada agente ya tiene rol, tarea paso a paso (SOP), herramientas y notas del cerebro. Con eso le armamos instrucciones y lo ejecutamos con `claude -p`, el modo sin interfaz de Claude Code, desde un servidor que vive dentro de Vite. No hay API key: usa el plan de quien lo corre.

**Prompt:**

```text
Este proyecto es Relay Brain: un mapa de los agentes de IA de Forth con datos de ejemplo (src/data/org.ts) y un cerebro de notas (src/data/brain.ts). Hoy los agentes no hacen nada. Quiero que trabajen de verdad con mi plan de Claude, sin API key.

1. Crea un plugin de Vite en servidor/agentes.ts y regístralo en vite.config.ts. Debe exponer POST /api/agente/<id> que ejecute `claude -p` con:
   - un system prompt armado con el rol del agente, su SOP (nombre y pasos), sus herramientas y sus notas del cerebro (kb, con id, título y resumen);
   - `--output-format stream-json --verbose --include-partial-messages` y modelo haiku;
   - `--tools "" --strict-mcp-config --disable-slash-commands --setting-sources ""` para que arranque rápido.
   Responde en NDJSON: {t:'texto', d} con cada fragmento de texto y al final {t:'fin', ok, costo, tokens, ms, modelo} (costo = total_cost_usd). Si el navegador se desconecta, mata el proceso.
2. El agente responde en español, en máximo 90 palabras, con este formato: **Resultado:** una frase con una cifra; tres viñetas con lo que hizo citando las notas entre corchetes, como [mkt-2]; y **Siguiente paso:**, que empieza con «Necesito aprobación:» si necesita a una persona. Incluye tal cual esta regla en sus instrucciones: «Esto es una demostración: no tienes acceso real a las herramientas. Trabaja con datos de hoy realistas y coherentes con las notas, sin decir que son simulados.» (no le pidas que finja tener acceso: si se lo pides, se niega). Nunca envía dinero, promete descuentos ni borra datos.
3. En la ficha de cada agente (MemberPanel en src/ui/Panels.tsx, solo agentes, no personas) agrega una sección «En vivo» con un botón naranja «Ejecutar ahora» que muestre la respuesta mientras se escribe (negritas, viñetas y las citas como etiquetas pequeñas) y, al terminar, cuánto tardó y con qué modelo.

Guarda las ejecuciones en un store de zustand en src/agentes.ts. Mantén el estilo visual actual. Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** abre Marketing, toca **Paid Media** y luego **Ejecutar ahora**. En 5 a 8 segundos aparece su informe escribiéndose: Resultado con una cifra, tres viñetas con las notas citadas (mkt-2, mkt-11…) y el siguiente paso, casi siempre «Necesito aprobación: …». Debajo: «Terminó en 5,3 s con haiku».

**Si falla:** `git checkout paso-1`.

---

## Paso 2 · Ver a los agentes trabajar (tag `paso-2`)

**Qué se explica:** un sistema operativo se nota cuando ves lo que está corriendo. El nodo del agente late, un haz sale del cerebro hasta él y una consola muestra lo que va escribiendo cada uno.

**Prompt:**

```text
Ahora quiero ver a los agentes trabajar en el mapa.

1. Mientras un agente está corriendo, su nodo en el grafo (src/graph/Graph.tsx) late con un anillo del color de su área y sale un haz animado del cerebro hasta él (reutiliza el estilo .beam que ya existe). Si el agente no está visible en la vista actual, el haz va hasta su área.
2. Agrega una consola flotante «Agentes en vivo» abajo a la derecha del lienzo: muestra las últimas ejecuciones (al menos 3 y todas las que estén corriendo) con nombre, área en su color, estado («trabajando» o los segundos que tardó) y lo último que va escribiendo el agente; al terminar, la frase del Resultado. Clic en una fila abre la ficha del agente. Se puede plegar.
3. Cambia el texto de estado de abajo a la izquierda por «Agentes conectados a Claude en este computador», o «N agentes trabajando con Claude en este computador» mientras haya alguno corriendo. Y cambia el nombre del producto de «Brain» a «OS» (el <title> también: «Forth OS»).

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** desde el directorio de la derecha, ejecuta tres agentes seguidos (Paid Media, Lead Scorer, Redactor de blog) y cierra la ficha. En el mapa general laten los tres nodos con sus haces, y la consola «Agentes en vivo» los muestra escribiendo. La marca de arriba ahora dice **Forth OS**.

**Si falla:** `git checkout paso-2`.

---

## Paso 3 · Cuánto me cuesta cada agente (tag `paso-3`)

**Qué se explica:** Claude Code reporta en cada ejecución los tokens y el costo equivalente en la API. Lo guardamos y lo mostramos. Lo que vende: **30 agentes por unos 12 centavos de dólar al mes**. Hay que aclarar en cámara que con el plan de Claude no se paga por ejecución; ese costo se descuenta del límite de uso del plan.

**Antes del prompt** (en la terminal, no en Claude): trae el historial de ejemplo, una semana de ejecuciones reales de los 30 agentes, para que el panel abra lleno:

```bash
git checkout paso-3 -- servidor/ejemplo.json
```

**Prompt:**

```text
Quiero saber cuánto me cuesta cada agente.

1. El servidor guarda cada ejecución terminada en datos/ejecuciones.json (agrega `datos` al .gitignore) y expone GET /api/ejecuciones, que devuelve esas más las de servidor/ejemplo.json: una semana de ejecuciones reales que ya preparé; cada una trae `hace` en milisegundos, conviértelo en `at` = ahora − hace y márcalas con `ejemplo: true`. La app las carga al abrir.
2. En la barra superior, un medidor «Hoy US$0,0034 · 14,4 k tokens» que abre un panel de Gasto con: lo de hoy, esta semana y la proyección al mes a este ritmo; barras de los últimos 7 días (hoy en naranja); el gasto por área esta semana con el color de cada área; y los 5 agentes que más gastan. Usa US$ con 4 decimales cuando es menos de 10 centavos, en formato es-CO.
3. Al pie del panel: «Costo equivalente en la API de Claude, según lo que reporta Claude Code en cada ejecución. Con un plan de Claude no pagas por ejecución: se descuenta de tu límite de uso.»
4. Muestra también el costo en cada fila de la consola y en la ficha del agente.

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** arriba a la derecha, «Hoy US$0,00xx · 14 k tokens». Al tocarlo se abre el panel con la cifra de hoy, la de la semana y la proyección al mes (unos US$0,12), las barras de 7 días, el gasto por área y los que más gastan. En la consola, cada fila trae «5,6 s · US$0,0006».

**Si falla:** `git checkout paso-3`.

---

## Paso 4 · Arrancar el día (tag `paso-4`)

**Qué se explica:** el primer «wow». Un botón pone a trabajar a un agente de cada departamento al mismo tiempo, como si la empresa empezara su jornada.

**Prompt:**

```text
Agrega un botón naranja «Arrancar el día» en la barra superior. Al tocarlo vuelve al mapa general y lanza a la vez un agente por área: mkt-a3, lds-a3, cnt-a1, fin-a3, est-a1 y ops-a4, escalonados 250 ms para que se vea cómo se encienden. Mientras trabajan, el botón dice «Trabajando 3/6». Cuando terminan todos, aparece arriba al centro una tarjeta «Día arrancado: 6 departamentos trabajaron en 8 s por US$0,0035», con cuántos agentes piden aprobación (los que escribieron «Necesito aprobación») y un enlace «Ver el gasto».

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** toca **Arrancar el día**. Se encienden seis nodos alrededor del cerebro, uno tras otro, con sus haces. El botón cuenta «Trabajando 2/6… 6/6» y la consola se llena. En unos 8 segundos aparece la tarjeta: «6 departamentos trabajaron en 7 s por US$0,0035 · 5 agentes esperan tu aprobación». El medidor de gasto sube.

**Consejo de grabación:** pon el navegador en pantalla completa (botón de arriba a la derecha) para esta toma, y grábala dos veces.

**Si falla:** `git checkout paso-4`.

---

## Paso 5 · Yo solo apruebo (tag `paso-5`)

**Qué se explica:** el cierre. *Think human. Operate AI.* Los agentes hacen el trabajo, pero lo que toca dinero, clientes o la marca pasa por una persona. Es la misma idea de las «aprobaciones» de FounderOS, en una bandeja.

**Prompt:**

```text
Último paso: una bandeja de aprobación. Los agentes hacen el trabajo; lo que toca dinero, clientes o la marca lo decide una persona.

1. Las ejecuciones cuya respuesta incluye «Necesito aprobación:» quedan pendientes. En la barra superior va un botón con ícono de bandeja y un globo naranja con el número de pendientes; abre un panel «N decisiones te esperan» con cada una: agente, área, hace cuánto, la frase de lo que pide y los botones Aprobar y Rechazar. Abajo, lo decidido hoy.
2. Los mismos botones aparecen en la ficha del agente, debajo de su respuesta.
3. Las decisiones se guardan con POST /api/decision en datos/decisiones.json. Para eso, el servidor devuelve en el evento `fin` el id con que guardó la ejecución. En los datos de ejemplo, lo de días anteriores ya viene aprobado y lo de hoy queda pendiente.
4. En la tarjeta de «Día arrancado» agrega un enlace «Revisar» que abre la bandeja.

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** junto a «Arrancar el día», una bandeja con un globo naranja (6 al abrir, por el ejemplo, más lo que acabes de ejecutar). Al tocarla: «6 decisiones te esperan», cada una con lo que pide el agente. Aprueba una: el número baja y queda en «Decidido hoy». Recarga la página: la decisión sigue ahí. En la ficha de un agente recién ejecutado también aparecen Aprobar y Rechazar.

**Si falla:** `git checkout paso-5`.

---

## Paso 6 · Que parezca un sistema operativo (tag `paso-6`)

**Qué se explica:** hasta aquí funciona, pero se ve como una página web. Lo que hace que el reel de FounderOS impresione es que parece el escritorio de un sistema operativo: vidrio, una barra lateral con atajos y ventanas de agentes trabajando. Lo hacemos con la marca Forth.

**Prompt:**

```text
Ahora quiero que esto se vea como un sistema operativo de escritorio, con un estilo de vidrio impresionante y la marca Forth (navy, naranja #FF5C22 como acento, azul #3A38FF y cian #B0E5EE).

1. Fondo: una aurora a pantalla completa con manchas grandes y muy desenfocadas de naranja, azul eléctrico, violeta y cian que se mueven muy despacio (30–50 s), con grano fino encima.
2. Vidrio: la barra lateral, los paneles, la consola, las tarjetas, el buscador y los botones pasan a ser translúcidos (fondo navy semitransparente, `backdrop-filter: blur(28px) saturate(160%)`, borde blanco al 9 %, brillo interior arriba, bordes de 22 px) y flotan sobre la aurora con 10 px de margen.
3. Barra lateral de vidrio a la izquierda (236 px): la marca «Forth OS»; la navegación Mapa, Agentes, Cerebro, Gasto y Bandeja con atajos ⌘1…⌘5 (Ctrl en Windows/Linux) y el globo naranja de pendientes en Bandeja; una sección «Trabajando ahora» con los agentes que están corriendo; y abajo una tarjeta con un anillo de «agentes activos hoy» (de 30), el gasto de hoy y la proyección al mes, y una línea de estado «Claude Code 2.1.x · tu plan» con punto verde (agrega GET /api/estado que responda la versión de `claude --version`). Quita de la barra superior lo que pasa a la barra lateral; el directorio queda como un cajón de vidrio que se abre desde un botón.
4. Una vista nueva «Escritorio de agentes» (⌘2): un título grande «Escritorio de agentes» y una cuadrícula de 3 × 2 ventanas tipo terminal de vidrio, una por agente (las del día que se arrancó o la última ejecución de cada agente). Cada ventana tiene los tres puntos de macOS, el nombre y el área, el estado y un botón para ejecutar otra vez; el cuerpo en JetBrains Mono muestra `forth@paid-media ~ % claude -p "<su tarea>"`, las notas del cerebro que leyó y la respuesta escribiéndose con un cursor de bloque del color del área. Mientras trabaja, la ventana brilla en el color de su área y una banda de luz la recorre. Al terminar: tokens, costo y modelo, y si pide aprobación, los botones Aprobar y Rechazar.
5. Usa fuentes locales con @fontsource (Outfit, EB Garamond y JetBrains Mono) en vez de Google Fonts, para que funcione sin internet.

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** la aurora moviéndose detrás de todo, la barra lateral de vidrio con ⌘1…⌘5, el anillo de agentes activos y «Claude Code 2.1.x · tu plan» con su punto verde. Con ⌘2 se abre el **Escritorio de agentes**. Ahí toca **Arrancar el día**: seis terminales brillan en el color de su área y escriben a la vez; al terminar, cada una muestra su costo y quiénes piden aprobación.

**Consejo de grabación:** esta es la toma principal. Grábala en el Escritorio de agentes y repítela un par de veces: cada vez los agentes dicen cosas distintas.

**Si falla:** `git checkout paso-6` (este tag ya trae también el paso 7).

---

## Paso 7 · Convertirlo en app de Mac (tag `paso-6`)

**Qué se explica:** con Electron la misma interfaz se vuelve una app de verdad: ícono en el Dock, ventana con vidrio nativo de macOS y, por dentro, el mismo servidor que lanza a los agentes con `claude -p`. Una máquina Mac de GitHub compila el `.dmg`, así que no hace falta tener Mac para fabricarlo.

**Antes del prompt** (en la terminal): trae el ícono, que ya está diseñado:

```bash
git checkout paso-6 -- build/icon.png
```

**Prompt:**

```text
Convierte esto en una app de escritorio para Mac con Electron, sin perder la versión web.

1. Mueve todo lo de /api a un solo manejador exportado desde servidor/agentes.ts que usen tanto el plugin de Vite como Electron, con una función configurar() para cambiar la carpeta de datos, la ruta de servidor/ejemplo.json y el comando de claude.
2. Crea electron/main.ts: levanta un servidor http local en un puerto libre con ese manejador y los archivos de dist/, y abre una ventana de 1440 × 900. En Mac: `titleBarStyle: 'hiddenInset'`, vibrancy 'under-window' y fondo transparente; la interfaz recibe `?app=mac` para dejar espacio a los botones de la ventana y poder arrastrarla desde la barra superior. Los datos se guardan en la carpeta de la app (userData).
3. Una app abierta desde el Finder no hereda el PATH de la terminal: pídele el PATH a la shell de la persona (`$SHELL -ilc`) y suma ~/.local/bin, ~/.claude/local, /opt/homebrew/bin y /usr/local/bin para encontrar `claude`.
4. Compila main.ts con esbuild a dist-electron/main.cjs. Scripts: `npm run app` (compila y abre la app) y `npm run mac` (electron-builder: .dmg para arm64 y x64, nombre «Forth OS», ícono build/icon.png, sin firma).
5. Agrega .github/workflows/mac.yml que en cada push a main compile el .dmg en macos-latest y lo suba como artifact «Forth-OS-mac».

Verifica con `npx tsc -b` que compile.
```

**Qué debe verse:** `npm run app` abre Forth OS en su propia ventana. En el Mac, con `npm run mac` se genera el `.dmg` en `release/` (o se descarga de GitHub: Actions → «App de Mac» → Artifacts → Forth-OS-mac-…).

**Si falla:** `git checkout paso-6`.

---

## Puntos de riesgo en vivo

| Riesgo | Qué hacer |
| --- | --- |
| Claude Code no tiene la sesión iniciada | Antes de grabar, corre `claude` en la terminal y comprueba que abre. Si no, `claude login`. |
| Un agente sale en rojo con error | Casi siempre es el límite de uso del plan o la red. Toca «Ejecutar otra vez». Si persiste, revisa la terminal donde corre `npm start`. |
| Un agente responde «no tengo acceso a Zendesk… 0 tickets» | El modelo a veces se pone literal. Toca ↻ (ejecutar otra vez) en esa terminal: casi siempre la segunda sale con cifras. En la versión terminada (tag `paso-6`) pasa muy rara vez. |
| La respuesta tarda más de 15 s | Pasa a veces cuando el plan está cargado. Sigue hablando, que el nodo late mientras tanto. Si quieres más velocidad, no cambies nada: ya usa haiku. |
| Claude Code hace algo distinto con el prompt | Es normal que el código no quede igual. Si lo que se ve en pantalla no cumple el «Qué debe verse», haz `git checkout paso-N` y sigue desde ahí. |
| `npm start` dice que el puerto está ocupado | Hay otro Vite abierto; ciérralo o usa la URL que te muestra. |
| Quieres empezar con el gasto en cero | Borra la carpeta `datos/` (solo deja el historial de ejemplo). |
| macOS dice que la app «no se puede abrir» o es de un desarrollador no identificado | La app no va firmada. La primera vez: clic derecho sobre Forth OS → Abrir → Abrir. Si aun así no deja, en Ajustes del Sistema → Privacidad y seguridad → «Abrir de todos modos». |
| La app dice «No encuentro Claude Code» abajo a la izquierda | Claude Code no está instalado o no tiene sesión en ese Mac. Abre la Terminal, corre `claude` y entra; luego cierra y vuelve a abrir la app. |
| Quieres que la bandeja abra vacía | No se puede sin tocar el ejemplo. Aprueba en cámara las pendientes, que también funciona como demo. |

## Resultado final

**La app de Mac (para mostrar):** descarga el `.dmg` de GitHub (repo `AceleraTalent/relay-os` → Actions → «App de Mac» → la última ejecución → Artifacts → **Forth-OS-mac-…** (cualquiera de las dos)). Ábrelo, arrastra **Forth OS** a Aplicaciones y ábrela con clic derecho → Abrir la primera vez. Trae dos `.dmg`: `arm64` para Mac con chip Apple (M1 en adelante) y `x64` para Mac Intel.

**Si GitHub no consigue máquina Mac** (pasa cuando están saturadas): en cualquier computador, `npm run mac:zip` deja en `release/` un `.zip` para chip Apple (`arm64`) y otro para Intel. En el Mac: descomprime, mueve **Forth OS** a Aplicaciones y, una sola vez, en la Terminal:

```bash
xattr -cr "/Applications/Forth OS.app"
```

Si aun así dice que está dañada: `codesign --force --deep -s - "/Applications/Forth OS.app"`.

**En cualquier computador, desde el repo:**

```bash
git checkout paso-6
npm install
npm run app        # la app de escritorio
npm start          # o la versión web en el navegador
```

Recorrido para mostrar en 1 minuto: ⌘2 (Escritorio de agentes) → **Arrancar el día** → mira cómo escriben las seis terminales → **Revisar** en la tarjeta del día → aprueba dos → ⌘4 (Gasto).

| Escritorio de agentes | Mapa | Gasto | Bandeja |
| --- | --- | --- | --- |
| ![](docs/escritorio-trabajando.png) | ![](docs/app-mapa.png) | ![](docs/gasto.png) | ![](docs/bandeja.png) |

## Tiempos medidos al repetir el tutorial

Lo que tardó Claude Code con cada prompt, partiendo de una copia limpia (y el resultado de `npx tsc -b`):

| Paso | Tiempo | Compila |
| --- | --- | --- |
| 1 | 2–3 min | sí |
| 2 | 2 min | sí |
| 3 | 3,5 min | sí |
| 4 | 1,5 min | sí |
| 5 | 3 min | sí |
| 6 | 8 min | sí |
| 7 | 3,5 min | sí |

El paso 6 es el más largo: conviene cortarlo en edición.
