# Forth OS · Brain

Relay Brain, el mapa de los agentes de IA de Forth, convertido en una app de Mac donde los agentes trabajan de verdad con Claude Code (con el plan, sin API keys): se ven trabajando en vivo, se mide cuánto cuesta cada uno y una persona aprueba lo que proponen. Se construye en Claude Code, pegando estos prompts en orden en una carpeta vacía.

## 1. Traer la base

```txt
Quiero convertir Relay Brain, el mapa de los agentes de IA de Forth, en un sistema operativo donde los agentes trabajen de verdad con Claude Code usando mi plan (sin API keys). Lo vamos a hacer por partes, en esta carpeta.

Antes de empezar, comprueba que tengo todo: Node 22 o más nuevo, npm, Git y Claude Code con sesión de un plan Pro o Max (`claude -p "di hola"` tiene que responder sin pedir login). Si falta algo, dime exactamente cómo instalarlo y espera a que te confirme.

Si está todo, clona https://github.com/AceleraTalent/relay-os en esta carpeta (no en una subcarpeta), crea una rama `grabacion` desde el tag `paso-0` (ese es Relay Brain tal como lo tenemos hoy) e instala las dependencias con `npm install`. Comprueba con `npx tsc -b` que compile y dime en dos líneas qué tiene el proyecto: el mapa (src/data/org.ts) y el cerebro de notas (src/data/brain.ts).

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

## 7. Convertirlo en un escritorio

```txt
Ahora quiero que esto se vea como un escritorio Hyprland (Linux): ventanas de vidrio oscuro translúcido en mosaico, sin superponerse, sobre una foto de paisaje, con una barra flotante arriba.

Primero trae la foto de fondo, que ya está en el repo: `git checkout paso-6 -- public/fondo.jpg` (es «Tunnel View, Yosemite Valley» de Diliff, CC BY-SA 3.0: pon el crédito en el README).

1. El escritorio, en src/escritorio/ (todo el estilo en src/escritorio/hypr.css, letra JetBrains Mono):
   - Fondo: public/fondo.jpg a pantalla completa, con un velo oscuro muy suave.
   - Tres espacios de trabajo: 1 «mapa» (Mapa y Terminal), 2 «agentes» (una ventana por cada agente que está trabajando) y 3 «gasto» (Gasto y Bandeja). Guárdalos en un store de zustand (src/escritorio/ventanas.ts) con el espacio activo, las ventanas de cada uno, la que tiene el foco, el lanzador abierto o cerrado y las notificaciones. Al cambiar de espacio, el nuevo entra deslizándose.
   - Mosaico: las ventanas de un espacio se reparten solas el área libre, con 12 px entre ellas y del borde, como el «dwindle» de Hyprland (la primera ocupa la mitad del lado más largo y las demás se reparten la otra mitad); con más de 3 ventanas, una cuadrícula pareja (6 agentes = 3 × 2). Cuando se abre o se cierra una ventana, las demás se reacomodan con un resorte y la nueva aparece creciendo.
2. Ventanas: vidrio oscuro (`rgba(12,14,30,.4)` con `backdrop-filter: blur(12px) saturate(160%)`), esquinas de 12 px, borde de 1 px blanco al 10 %. La que tiene el foco (pasando el mouse o con clic) lleva un borde de 2 px degradado cian #33CCFF → violeta #8B5CF6 → naranja #FF5C22 y un brillo violeta. Arriba una barra fina de 30 px con el ícono, el título, la clase de la ventana a la derecha en gris («claude -p · marketing», «forth · zsh») y una × para cerrar. Las apps son:
   - Mapa: el grafo con su ficha a la izquierda, como hoy, con fondo transparente para que se vea el vidrio.
   - Terminal de Forth: arriba «Terminal» con una etiqueta verde «Conectada» y la versión de Claude Code (agrega GET /api/estado, que responda la versión de `claude --version`); luego `[Modo: local · tu plan de Claude · sin API keys]` en azul, un banner con «FORTH OS» en letras de bloque (█) con cada fila de un color (verde, verde agua, azul, violeta, magenta) dentro de un marco cian y amarillo, y debajo «Forth OS · Terminal de agentes v1.0» en amarillo. Muestra cada ejecución de la sesión (`forth@<agente> ~ % claude -p "…"`, lo que va escribiendo y al terminar ✓ el resultado, segundos, tokens y costo) y termina en un prompt `forth@estudio ~ %` con cursor verde donde se escriben órdenes: «ayuda», «agentes», «gasto», «corre <agente>», «arranca el día», «limpiar»; cualquier otra cosa es una pregunta para Forth (punto 4).
   - Una ventana por agente en el espacio 2 (los del día que se arrancó): en la barra, su nombre, el área, «● trabajando» del color del área o los segundos que tardó, y un botón para ejecutar otra vez; adentro, en mono, `forth@paid-media ~ % claude -p "<su tarea>"`, las notas del cerebro que leyó y la respuesta escribiéndose con un cursor de bloque del color del área, y al final tokens, costo y Aprobar/Rechazar si pide aprobación.
   - Gasto y Bandeja: los paneles de hoy, transparentes sobre el vidrio. Lo que antes abría esos paneles (el medidor, «Revisar», «Ver el gasto») ahora abre su ventana en el espacio 3.
3. Barra flotante arriba (como waybar): 38 px, a 10 px del borde, vidrio un poco más oscuro, esquinas de 12 px. A la izquierda el logo de Forth (la flecha naranja y «forth», abre el lanzador), los espacios 1 2 3 (el activo con el degradado y su nombre, los que tienen ventanas más claros, el 2 titila en naranja si hay agentes trabajando y estás en otro) y el título de la ventana con foco. A la derecha, en módulos: el botón naranja «arrancar el día» (que pasa a «trabajando 3/6» y lleva al espacio 2), «● 4/30 agentes», el gasto de hoy (abre Gasto), las pendientes (abre Bandeja), «● claude 2.1.x» con punto verde y la hora con la fecha («17:29 lun 21 dic»).
4. Lanzador (como rofi), con ⌘/Ctrl + Espacio o el logo: una caja de vidrio centrada arriba con el borde degradado y el campo «Pídele algo a Forth, abre una app o corre un agente…». Debajo, opciones que se filtran al escribir y se eligen con ↑ ↓ y Enter: Arrancar el día, Mapa, Terminal, Cerebro, Gasto, Bandeja y «Correr <agente>» para cada uno de los 30; si escribiste algo, la última opción es «Preguntarle a Forth». Las preguntas van a POST /api/preguntar, que ejecuta `claude -p` (mismas opciones que los agentes) con un system prompt de Forth: el equipo de agentes por área, los resultados de hoy y ayer, y el gasto de la semana por agente; responde en español, en máximo 45 palabras y sin markdown, en NDJSON. La respuesta se escribe dentro del lanzador mientras llega.
5. Notificaciones (como mako), arriba a la derecha: tarjetas de vidrio con un borde de color a la izquierda que se van solas a los 9 s. Una cuando termina el día arrancado («6 departamentos trabajaron en 7 s por US$0,0039. 5 esperan tu aprobación.» con un botón «Revisar») y una cuando un agente que corriste solo pide aprobación.
Atajos: ⌘/Ctrl + 1, 2, 3 cambian de espacio, ⌘/Ctrl + Q cierra la ventana con foco, Esc cierra el lanzador.

Quita lo que ya no se usa de la barra superior y del layout anterior. Verifica con `npx tsc -b` que compile. No dejes el servidor corriendo: yo lo arranco con `npm start` en otra terminal. Para probar, arráncalo en segundo plano y ciérralo al terminar.
```

## 8. Convertirlo en app de Mac

```txt
Convierte esto en una app de escritorio para Mac con Electron, sin perder la versión web.

Primero trae el ícono, que ya está diseñado: `git checkout paso-6 -- build/icon.png`.

1. Mueve todo lo de /api a un solo manejador exportado desde servidor/agentes.ts que usen tanto el plugin de Vite como Electron, con una función configurar() para cambiar la carpeta de datos, la ruta de servidor/ejemplo.json y el comando de claude.
2. Crea electron/main.ts: levanta un servidor http local en un puerto libre con ese manejador y los archivos de dist/, y abre una ventana **transparente** sin marco (`frame: false`, `transparent: true`, `hasShadow: false`, fondo `#00000000`) que cubre el área de trabajo de la pantalla, para que entre las ventanas de Forth se vea el fondo de pantalla de quien la usa, como en Hyprland. La interfaz recibe `?app=mac` (o `?app=escritorio`): ahí no pone la foto de fondo, deja el body transparente, sube la opacidad del vidrio al 70 % (el blur del CSS no alcanza a ver lo que hay detrás de la ventana), deja arrastrar la ventana desde la barra flotante y agrega al final de la barra un botón rojo redondo para cerrar. Los datos se guardan en la carpeta de la app (userData).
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

Se abre la app de escritorio. Para la versión web: `npm start` y abrir en el navegador http://localhost:5173. El `.dmg` para instalar en el Mac se descarga de https://github.com/AceleraTalent/relay-os: Actions → la última compilación → Artifacts (descomprimir, abrir el `.dmg`, arrastrar Forth OS a Aplicaciones y abrirla con clic derecho → Abrir la primera vez).
