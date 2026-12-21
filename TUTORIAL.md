# Tutorial: Forth OS, agentes de IA trabajando en vivo con Claude

**Qué vende el video:** «Le di a mi empresa un sistema operativo: veo a mis agentes de IA trabajar en vivo, cuánto me cuesta cada uno, y yo solo apruebo». La toma principal es **Arrancar el día**: seis departamentos se encienden a la vez en el mapa y en unos 8 segundos dicen qué hicieron y cuánto costó (menos de un centavo de dólar).

**En qué nos diferenciamos de FounderOS** (el repo del reel de Bennett Spooner): aquel pide Go, Postgres, Redis, Elixir y API keys, y está en inglés. El nuestro parte de una herramienta que ya usamos (Relay Brain), está en español, arranca con un solo comando y usa el plan de Claude de quien lo graba. No hay API key.

![Resultado final](docs/dia-arrancado.png)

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
2. El agente responde en español, en máximo 90 palabras, con este formato: **Resultado:** una frase con una cifra; tres viñetas con lo que hizo citando las notas entre corchetes, como [mkt-2]; y **Siguiente paso:**, que empieza con «Necesito aprobación:» si necesita a una persona. Usa datos realistas y coherentes con las notas, sin decir que son simulados. Nunca envía dinero, promete descuentos ni borra datos.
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

## Paso 4 · Arrancar el día: la toma principal (tag `paso-4`)

**Qué se explica:** el momento «wow» del video. Un botón pone a trabajar a un agente de cada departamento al mismo tiempo, como si la empresa empezara su jornada.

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

## Puntos de riesgo en vivo

| Riesgo | Qué hacer |
| --- | --- |
| Claude Code no tiene la sesión iniciada | Antes de grabar, corre `claude` en la terminal y comprueba que abre. Si no, `claude login`. |
| Un agente sale en rojo con error | Casi siempre es el límite de uso del plan o la red. Toca «Ejecutar otra vez». Si persiste, revisa la terminal donde corre `npm start`. |
| La respuesta tarda más de 15 s | Pasa a veces cuando el plan está cargado. Sigue hablando, que el nodo late mientras tanto. Si quieres más velocidad, no cambies nada: ya usa haiku. |
| Claude Code hace algo distinto con el prompt | Es normal que el código no quede igual. Si lo que se ve en pantalla no cumple el «Qué debe verse», haz `git checkout paso-N` y sigue desde ahí. |
| `npm start` dice que el puerto está ocupado | Hay otro Vite abierto; ciérralo o usa la URL que te muestra. |
| Quieres empezar con el gasto en cero | Borra la carpeta `datos/` (solo deja el historial de ejemplo). |
| Quieres que la bandeja abra vacía | No se puede sin tocar el ejemplo. Aprueba en cámara las pendientes, que también funciona como demo. |

## Resultado final

```bash
git checkout paso-5
npm install
npm start
```

Se abre `http://localhost:5173` con el mapa lleno, la consola con las últimas ejecuciones, el medidor de gasto y la bandeja con pendientes. Recorrido para mostrar en 1 minuto: **Arrancar el día** → tarjeta del día → **Revisar** → aprobar dos → **Ver el gasto**.

| Agentes trabajando | Gasto | Bandeja |
| --- | --- | --- |
| ![](docs/agentes-trabajando.png) | ![](docs/gasto.png) | ![](docs/bandeja.png) |

## Tiempos medidos al repetir el tutorial

TIEMPOS
