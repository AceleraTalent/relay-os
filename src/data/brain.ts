// La base de conocimiento de ejemplo: notas por dominio, enlaces entre ellas y una búsqueda local
// que simula la recuperación por similitud (en producción sería pgvector en Supabase).
import { MEMBERS } from './org.ts'

export type DomainId = 'mkt' | 'lds' | 'cnt' | 'fin' | 'est' | 'ops' | 'brand'

export interface Domain {
  id: DomainId
  name: string
  color: string
  folder: string
}

export const DOMAINS: Domain[] = [
  { id: 'mkt', name: 'Marketing', color: '#FF9466', folder: 'marketing' },
  { id: 'lds', name: 'Ventas', color: '#B0E5EE', folder: 'ventas' },
  { id: 'cnt', name: 'Contenido', color: '#F4A6C8', folder: 'contenido' },
  { id: 'fin', name: 'Finanzas', color: '#B4DC8C', folder: 'finanzas' },
  { id: 'est', name: 'Estrategia', color: '#9C9BFF', folder: 'estrategia' },
  { id: 'ops', name: 'Operaciones', color: '#E9E5D9', folder: 'operaciones' },
  { id: 'brand', name: 'Marca y cultura', color: '#FF5C22', folder: 'marca' },
]

export const DOMAIN_BY_ID = Object.fromEntries(DOMAINS.map((d) => [d.id, d])) as Record<DomainId, Domain>

const RAW: Record<DomainId, [string, string][]> = {
  mkt: [
    ['Perfil de cliente ideal', 'Clínicas y empresas de logística de 20 a 200 empleados. Decide el gerente administrativo; el dolor principal es la facturación lenta.'],
    ['Mapa de canales 2026', 'LinkedIn y búsqueda pagada traen los clientes más rentables; Meta solo sirve para remarketing.'],
    ['CPA objetivo por canal', 'Límite de costo por adquisición: $180.000 en Google, $240.000 en LinkedIn y $90.000 en Meta.'],
    ['Palabras clave que convierten', 'Las 40 búsquedas que más reuniones generaron este año, con su intención y página de destino.'],
    ['Señales de intención de compra', 'Frases que indican intención: "alternativa a", "cambiar de proveedor", "cotización", "recomienden un software".'],
    ['Atribución por región', 'Modelo basado en datos. Bogotá y Medellín concentran 68% de los ingresos atribuidos.'],
    ['Aprendizajes de pruebas A/B', 'Registro de 32 pruebas: los titulares con una cifra concreta ganan 22% más clics.'],
    ['Calendario de campañas Q4', 'Tres lanzamientos: segmento salud, plan anual y webinar de cierre de año.'],
    ['Benchmark de CTR por formato', 'En LinkedIn: carrusel 1,8%, video corto 1,2% e imagen fija 0,7%.'],
    ['Guía de remarketing', 'Audiencias de 7, 30 y 90 días con un mensaje distinto para cada etapa.'],
    ['Reporte mensual de demanda', 'Volumen de búsquedas y menciones de la categoría, mes a mes.'],
    ['Lista de exclusión de audiencias', 'Clientes activos, competidores y empleados quedan fuera de toda pauta.'],
  ],
  lds: [
    ['Playbook de calificación', 'Presupuesto, decisor, necesidad y momento. Un lead pasa a ventas con score de 70 o más.'],
    ['Modelo de lead scoring', 'Pesos del puntaje: tamaño de empresa 30%, cargo 25%, intención 30% e interacción 15%.'],
    ['Guion de primer contacto', 'Cuatro líneas: contexto, dolor, prueba social y una pregunta abierta.'],
    ['Objeciones frecuentes', 'Las 12 objeciones más comunes y cómo responderlas, empezando por "ya tenemos proveedor".'],
    ['Etapas del pipeline', 'Nuevo, calificado, descubrimiento, propuesta, negociación y ganado, con su definición exacta.'],
    ['Análisis de ganados y perdidos', 'Revisión de los últimos 60 negocios: el precio explica solo 18% de las pérdidas.'],
    ['Secuencias de nurturing', 'Cinco correos en 21 días para leads con score entre 40 y 69.'],
    ['Reglas de asignación de leads', 'Rotación por región e industria; empresas de más de 500 empleados van al ejecutivo senior.'],
    ['Campos obligatorios del CRM', 'Cargo, industria, tamaño y fuente antes de pasar un lead a ventas.'],
    ['Casos de éxito por industria', 'Resultados de clientes en logística, salud y retail, con cifras aprobadas para usar.'],
    ['Política de seguimiento', 'Máximo 6 toques en 14 días por tres canales; después el lead pasa a nurturing.'],
    ['Plantillas de propuesta', 'Estructura de la propuesta comercial y rangos de precio por plan.'],
  ],
  cnt: [
    ['Voz de marca', 'Hablamos claro, con cifras y sin jerga. Tuteamos y evitamos los superlativos.'],
    ['Calendario editorial', 'Publicaciones planeadas por canal y semana, con responsable y estado.'],
    ['Briefs SEO activos', 'Artículos encargados con palabra clave, intención y estructura sugerida.'],
    ['Biblioteca de titulares', 'Titulares probados, agrupados por objetivo: descarga, demo y webinar.'],
    ['Sistema visual', 'Colores, tipografías, grilla y uso del logo en piezas digitales.'],
    ['Formatos por canal', 'Reels de 20 a 40 segundos y carruseles de 6 a 8 láminas.'],
    ['Checklist de revisión', 'Antes de publicar: cifras con fuente, tono, ortografía y permisos de imagen.'],
    ['Guiones que funcionaron', 'Los 10 videos con mejor retención y lo que tenían en común: gancho en los primeros 2 segundos.'],
    ['Glosario del producto', 'Cómo llamamos cada función y qué palabras no usamos.'],
    ['Banco de testimonios', 'Citas aprobadas de clientes con nombre, cargo y permiso de uso.'],
    ['Temas por etapa del embudo', 'Qué contenido sirve para atraer, para educar y para cerrar.'],
    ['Métricas de contenido', 'Tiempo de lectura, retención de video y leads generados por pieza.'],
  ],
  fin: [
    ['Política de cobranza', 'Recordatorio a los 3 días de vencida, llamada de una persona a los 15 y suspensión a los 45.'],
    ['Presupuesto anual 2026', 'Gasto aprobado por rubro y mes, con un margen de desviación de 5%.'],
    ['CAC y LTV por canal', 'LinkedIn tiene el CAC más alto, pero el mejor LTV: recupera la inversión en 7 meses.'],
    ['Proceso de cierre mensual', 'Pasos y responsables para cerrar el mes en 3 días hábiles.'],
    ['Modelo de pronóstico', 'Ingresos ponderados por la probabilidad de cada etapa del pipeline.'],
    ['Reglas de conciliación', 'Cómo cruzar movimientos con facturas; tolerancia de $1.000 por redondeo.'],
    ['Facturación electrónica', 'Requisitos de la DIAN, numeración y notas crédito.'],
    ['Políticas de gasto', 'Más de $5 millones requiere al controller; más de $20 millones, a gerencia.'],
    ['Estructura de precios vigente', 'Planes básico, pro y empresa, con los descuentos permitidos en cada uno.'],
    ['Flujo de caja proyectado', 'Caja a 13 semanas, con alerta cuando baja de dos meses de operación.'],
    ['Proveedores y contratos', 'Contratos vigentes, fechas de renovación y condiciones de pago.'],
    ['Indicadores financieros clave', 'Margen bruto, burn rate, MRR y churn de ingresos, con su definición.'],
  ],
  est: [
    ['Mapa de competidores', 'Siete competidores directos con precios, fortalezas y movimientos recientes.'],
    ['OKR del trimestre', 'Tres objetivos: crecer el MRR 18%, entrar a salud y bajar el churn a 2%.'],
    ['Tamaño de mercado por segmento', 'Salud y logística suman 62% del mercado alcanzable en Colombia.'],
    ['Escenarios 2027', 'Optimista, base y pesimista, con supuestos explícitos de crecimiento y precio.'],
    ['Estrategia de precios', 'Cobramos por valor entregado, no por usuario. Se revisa cada semestre.'],
    ['Tesis de expansión regional', 'Por qué Medellín primero y México después.'],
    ['Registro de decisiones', 'Cada decisión grande con fecha, opciones evaluadas y la razón.'],
    ['Análisis de churn', 'Los clientes que se van no usaron reportes en sus primeros 30 días.'],
    ['Señales del mercado', 'Tendencias, regulación y movimientos que pueden cambiar el plan.'],
    ['Propuesta de valor', 'Qué problema resolvemos, para quién y por qué somos distintos.'],
    ['Hoja de ruta del producto', 'Lo que viene en los próximos dos trimestres y por qué.'],
    ['Respuesta a guerras de precio', 'Si un competidor baja precios: primero reforzamos el valor, después evaluamos un descuento.'],
  ],
  ops: [
    ['Diccionario de datos', 'Qué significa cada tabla y cada campo del warehouse.'],
    ['Reglas de calidad de datos', 'Duplicados, vacíos y formatos inválidos que se bloquean antes de reportar.'],
    ['Catálogo de tableros', 'Qué tablero usa cada área, quién es el dueño y cada cuánto se actualiza.'],
    ['Automatizaciones activas', 'Los 48 flujos de n8n en producción y lo que hace cada uno.'],
    ['Base de respuestas de soporte', 'Respuestas aprobadas a las 60 preguntas más frecuentes de clientes.'],
    ['Señales de riesgo de churn', 'Caída de uso, tickets repetidos y pagos tardíos activan una alerta.'],
    ['Mapa de integraciones', 'Qué herramienta habla con cuál y por qué conexión.'],
    ['Política de acceso a datos', 'Cada agente solo lee lo que necesita; nadie borra sin aprobación.'],
    ['Runbook de incidentes', 'Qué hacer si un flujo falla, quién responde y en cuánto tiempo.'],
    ['SLA de soporte', 'Primera respuesta en 2 horas hábiles y resolución en 24.'],
    ['Salud del cerebro', 'Puntaje semanal de la base de conocimiento: enlaces rotos, notas huérfanas y notas viejas.'],
    ['Inventario de herramientas', 'Herramientas contratadas, costo mensual y dueño de cada una.'],
  ],
  brand: [
    ['Misión y visión', 'Por qué existe Forth y qué queremos lograr en cinco años.'],
    ['Valores de trabajo', 'Claridad, velocidad con criterio y cero sorpresas para el cliente.'],
    ['Manual de onboarding', 'Lo que lee y hace una persona o un agente nuevo en su primera semana.'],
    ['Organigrama de personas y agentes', 'Quién responde por cada área y qué agentes coordina.'],
    ['Reglas para agentes', 'Ningún agente envía dinero, promete descuentos ni borra datos sin aprobación humana.'],
    ['Historia de la empresa', 'Hitos desde la fundación y las lecciones que dejaron.'],
    ['Clientes ancla', 'Los 10 clientes más importantes y lo que valoran de nosotros.'],
    ['Cómo decidimos', 'Quién decide qué, y cuándo una decisión sube a gerencia.'],
    ['Rituales del equipo', 'Reunión semanal, revisión mensual de OKR y retrospectiva trimestral.'],
    ['Política de privacidad', 'Qué datos guardamos de los clientes y cómo los protegemos.'],
    ['Preguntas frecuentes internas', 'Respuestas rápidas sobre procesos, permisos y herramientas.'],
    ['Personalidad de los agentes', 'Los agentes escriben breve, citan la fuente y nunca inventan.'],
  ],
}

export interface Note {
  id: string
  domain: DomainId
  title: string
  summary: string
  links: string[]
  usedBy: string[]
  edited: number // días desde la última edición
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export const NOTES: Note[] = DOMAINS.flatMap((d) =>
  RAW[d.id].map(([title, summary], i) => ({
    id: `${d.id}-${i}`,
    domain: d.id,
    title,
    summary,
    links: [] as string[],
    usedBy: [] as string[],
    edited: 1 + (hash(title) % 60),
  })),
)

export const NOTE_BY_ID = Object.fromEntries(NOTES.map((n) => [n.id, n])) as Record<string, Note>

// Enlaces determinísticos: cada nota se enlaza con vecinas de su carpeta y con una o dos de otras carpetas
;(() => {
  const add = (a: string, b: string) => {
    if (a === b) return
    const na = NOTE_BY_ID[a]
    const nb = NOTE_BY_ID[b]
    if (!na.links.includes(b)) na.links.push(b)
    if (!nb.links.includes(a)) nb.links.push(a)
  }
  for (const n of NOTES) {
    const h = hash(n.id)
    const i = Number(n.id.split('-')[1])
    add(n.id, `${n.domain}-${(i + 1 + (h % 3)) % 12}`)
    add(n.id, `${n.domain}-${(i + 5 + (h % 4)) % 12}`)
    const other = DOMAINS[(DOMAINS.findIndex((d) => d.id === n.domain) + 1 + (h % 6)) % DOMAINS.length]
    add(n.id, `${other.id}-${(h >>> 3) % 12}`)
    if (h % 3 === 0) add(n.id, `${DOMAINS[(h >>> 5) % 7].id}-${(h >>> 7) % 12}`)
  }
  // Las notas que consulta cada agente también quedan enlazadas entre sí
  for (const mbr of MEMBERS) {
    for (const k of mbr.kb) NOTE_BY_ID[k].usedBy.push(mbr.id)
    for (let j = 1; j < mbr.kb.length; j++) add(mbr.kb[0], mbr.kb[j])
  }
})()

export const LINK_COUNT = NOTES.reduce((s, n) => s + n.links.length, 0) / 2
export const CHUNK_COUNT = NOTES.reduce((s, n) => s + 9 + (hash(n.title) % 11), 0)

// Preguntas sugeridas con respuesta curada; el resto se responde con la búsqueda local
interface Curated {
  q: string
  a: string
  cites: string[]
}

export const SUGGESTED: Curated[] = [
  { q: '¿Cuánto podemos pagar por un cliente en LinkedIn?', a: 'El CPA objetivo en LinkedIn es de $240.000. Es el canal más caro, pero también el de mejor LTV: recupera la inversión en 7 meses.', cites: ['mkt-2', 'fin-2'] },
  { q: '¿Qué hacemos si un cliente lleva 15 días sin pagar?', a: 'A los 15 días de vencida, una persona llama al cliente. Antes, el agente de cobranza envía un recordatorio a los 3 días. Si llega a 45 días, se suspende el servicio.', cites: ['fin-0'] },
  { q: '¿Por qué perdemos negocios?', a: 'En los últimos 60 negocios, el precio explica solo 18% de las pérdidas. Y entre los clientes que se van después de comprar, el patrón es claro: no usaron reportes en sus primeros 30 días.', cites: ['lds-5', 'est-7'] },
  { q: '¿Qué no puede hacer un agente sin aprobación?', a: 'Ningún agente envía dinero, promete descuentos ni borra datos sin aprobación humana. Además, cada agente solo puede leer los datos que necesita para su tarea.', cites: ['brand-4', 'ops-7'] },
  { q: '¿Cómo respondemos si la competencia baja precios?', a: 'Primero reforzamos el valor y después evaluamos un descuento. Cobramos por valor entregado, no por usuario, así que no copiamos precios.', cites: ['est-11', 'est-4'] },
]

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

const STOP = new Set('que como cual cuales cuanto cuantos para por con los las del una uno unos unas sin hay hace hacemos nuestro nuestra nos esta este son ser mas the and el la de en y a o si es lo le se al su sus'.split(' '))

export function searchNotes(query: string, limit = 4): Note[] {
  const words = norm(query)
    .split(/[^a-z0-9ñ]+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
  if (!words.length) return []
  const scored = NOTES.map((n) => {
    const title = norm(n.title)
    const body = norm(n.summary + ' ' + DOMAIN_BY_ID[n.domain].name)
    let s = 0
    for (const w of words) {
      const stem = w.length > 5 ? w.slice(0, w.length - 2) : w
      if (title.includes(stem)) s += 3
      if (body.includes(stem)) s += 1
    }
    return { n, s }
  })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
  return scored.slice(0, limit).map((x) => x.n)
}

export function answer(query: string): { a: string; cites: string[] } {
  const hit = SUGGESTED.find((c) => norm(c.q) === norm(query))
  if (hit) return { a: hit.a, cites: hit.cites }
  const found = searchNotes(query, 3)
  if (!found.length)
    return {
      a: 'No encontré notas sobre eso en el cerebro. Cuando no hay fuente, los agentes no inventan: lo marcan para que alguien escriba la nota.',
      cites: [],
    }
  const lead = found.length === 1 ? 'Encontré una nota que responde esto.' : `Encontré ${found.length} notas relacionadas.`
  return { a: `${lead} ${found.map((n) => n.summary).join(' ')}`, cites: found.map((n) => n.id) }
}
