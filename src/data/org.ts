// Organización de ejemplo de Forth: áreas, agentes, personas, tareas (SOPs) y herramientas.
// Todo es contenido de demostración; no hay conexiones reales.

export type AreaId = 'mkt' | 'lds' | 'cnt' | 'fin' | 'est' | 'ops'
export type Level = 'humano' | 'asistido' | 'autonomo'

export interface Area {
  id: AreaId
  name: string
  color: string
  mission: string
}

export const AREAS: Area[] = [
  { id: 'mkt', name: 'Marketing', color: '#FF9466', mission: 'Genera demanda: escucha el mercado, compra atención y mide qué canal trae clientes rentables.' },
  { id: 'lds', name: 'Ventas', color: '#B0E5EE', mission: 'Convierte interés en conversaciones: captura, califica y entrega leads listos para cerrar.' },
  { id: 'cnt', name: 'Contenido', color: '#F4A6C8', mission: 'Produce cada pieza que la marca publica, con una voz consistente.' },
  { id: 'fin', name: 'Finanzas', color: '#B4DC8C', mission: 'Mantiene la caja visible: proyecta ingresos, controla el gasto y cobra a tiempo.' },
  { id: 'est', name: 'Estrategia', color: '#9C9BFF', mission: 'Decide hacia dónde ir: competencia, precios, escenarios y objetivos.' },
  { id: 'ops', name: 'Operaciones', color: '#E9E5D9', mission: 'La tubería de todo lo demás: datos limpios, reportes, soporte y el cerebro.' },
]

export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, Area>

export interface Tool {
  id: string
  name: string
  kind: string
}

export const TOOLS: Tool[] = [
  { id: 'brandwatch', name: 'Brandwatch', kind: 'Escucha social' },
  { id: 'linkedin', name: 'LinkedIn', kind: 'Red profesional' },
  { id: 'slack', name: 'Slack', kind: 'Mensajería interna' },
  { id: 'semrush', name: 'Semrush', kind: 'SEO' },
  { id: 'ga4', name: 'GA4', kind: 'Analítica web' },
  { id: 'notion', name: 'Notion', kind: 'Documentos' },
  { id: 'gads', name: 'Google Ads', kind: 'Pauta' },
  { id: 'meta', name: 'Meta Ads', kind: 'Pauta' },
  { id: 'bigquery', name: 'BigQuery', kind: 'Data warehouse' },
  { id: 'hubspot', name: 'HubSpot', kind: 'CRM' },
  { id: 'whatsapp', name: 'WhatsApp Business', kind: 'Mensajería con clientes' },
  { id: 'gmail', name: 'Gmail', kind: 'Correo' },
  { id: 'apollo', name: 'Apollo', kind: 'Enriquecimiento de datos' },
  { id: 'sheets', name: 'Google Sheets', kind: 'Hojas de cálculo' },
  { id: 'gdrive', name: 'Google Drive', kind: 'Archivos' },
  { id: 'canva', name: 'Canva', kind: 'Diseño' },
  { id: 'siigo', name: 'Siigo', kind: 'Contabilidad y facturación' },
  { id: 'wompi', name: 'Wompi', kind: 'Pagos' },
  { id: 'belvo', name: 'Belvo', kind: 'Datos bancarios' },
  { id: 'n8n', name: 'n8n', kind: 'Automatizaciones' },
  { id: 'supabase', name: 'Supabase', kind: 'Base de datos y vectores' },
  { id: 'zendesk', name: 'Zendesk', kind: 'Soporte' },
  { id: 'obsidian', name: 'Obsidian', kind: 'Notas' },
]

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t])) as Record<string, Tool>

export interface Sop {
  name: string
  replaces: string
  ladder: [string, string, string]
  level: Level
  human: string
  steps: string[]
}

export interface Member {
  id: string
  area: AreaId
  kind: 'agent' | 'human'
  name: string
  role: string
  tools: string[]
  kb: string[]
  sop: Sop
}

const m = (
  id: string,
  kind: 'agent' | 'human',
  name: string,
  role: string,
  tools: string[],
  kb: string[],
  sop: Sop,
): Member => ({ id, area: id.slice(0, 3) as AreaId, kind, name, role, tools, kb, sop })

export const MEMBERS: Member[] = [
  // Marketing
  m('mkt-a1', 'agent', 'Social Listener', 'Escucha redes y foros para detectar intención de compra.', ['brandwatch', 'linkedin', 'slack'], ['mkt-4', 'mkt-0', 'lds-0'], {
    name: 'Detectar intención de compra en redes',
    replaces: 'Revisar redes a mano buscando a alguien que pregunte por una alternativa.',
    ladder: ['Alguien revisa LinkedIn cuando tiene tiempo y casi siempre llega tarde.', 'El agente junta las menciones del día; una persona decide cuáles valen.', 'Clasifica cada mención por intención y crea el lead si pasa el umbral.'],
    level: 'autonomo',
    human: 'Defines qué cuenta como intención. El agente avisa por Slack cada caso dudoso.',
    steps: ['Escucha menciones de la categoría y de 7 competidores', 'Compara cada frase con las señales de intención del cerebro', 'Asigna intención alta, media o baja con su razón', 'Envía las de intención alta al Lead Catcher'],
  }),
  m('mkt-a2', 'agent', 'Estratega SEO', 'Encuentra búsquedas que traen clientes y define qué escribir.', ['semrush', 'ga4', 'notion'], ['mkt-3', 'cnt-2', 'cnt-10'], {
    name: 'Encontrar búsquedas que traen clientes',
    replaces: 'Una agencia que entrega un informe de palabras clave cada trimestre.',
    ladder: ['Se escribe sobre lo que al equipo se le ocurre.', 'El agente sugiere temas; el editor elige.', 'Cruza búsquedas con ventas reales y encarga los briefs.'],
    level: 'asistido',
    human: 'El líder creativo aprueba qué se escribe.',
    steps: ['Cruza búsquedas de Semrush con leads de GA4', 'Ordena por intención y potencial de ingresos', 'Escribe el brief con estructura sugerida', 'Lo deja en Notion para aprobación'],
  }),
  m('mkt-a3', 'agent', 'Paid Media', 'Compra y optimiza anuncios contra un CPA objetivo.', ['gads', 'meta', 'linkedin'], ['mkt-2', 'mkt-9', 'mkt-11'], {
    name: 'Optimizar pauta contra el CPA objetivo',
    replaces: 'Revisar campañas cada lunes y subir o bajar presupuestos a ojo.',
    ladder: ['Alguien ajusta presupuestos una vez por semana.', 'El agente propone cambios diarios; una persona los aprueba.', 'Mueve presupuesto entre anuncios dentro del límite aprobado.'],
    level: 'autonomo',
    human: 'Fijas el presupuesto máximo. El agente nunca lo supera.',
    steps: ['Lee el CPA objetivo de cada canal', 'Compara el costo real por adquisición de cada anuncio', 'Pausa los que superan el límite por 3 días', 'Reasigna presupuesto a los que convierten'],
  }),
  m('mkt-a4', 'agent', 'Analista de campañas', 'Mide qué campaña trae ingresos, no solo clics.', ['ga4', 'bigquery', 'hubspot'], ['mkt-5', 'mkt-1', 'fin-2'], {
    name: 'Medir qué campaña trae ingresos',
    replaces: 'Un reporte de clics que no dice cuánta plata trajo cada campaña.',
    ladder: ['Se mide por clics y se adivina el resto.', 'El agente arma el reporte; una persona lo interpreta.', 'Atribuye cada ingreso a su canal y región y explica los cambios.'],
    level: 'asistido',
    human: 'Lees el resumen del lunes y decides dónde invertir.',
    steps: ['Une datos de pauta, CRM y ventas en BigQuery', 'Aplica el modelo de atribución por región', 'Calcula ingresos y CAC por campaña', 'Escribe el resumen semanal con 3 recomendaciones'],
  }),
  m('mkt-a5', 'agent', 'Investigador de audiencias', 'Construye y actualiza el perfil de cliente ideal.', ['hubspot', 'linkedin', 'notion'], ['mkt-0', 'lds-5', 'est-2'], {
    name: 'Mantener vivo el perfil de cliente ideal',
    replaces: 'Un perfil de cliente que se escribió una vez y nadie volvió a abrir.',
    ladder: ['El perfil vive en una presentación vieja.', 'El agente propone ajustes cada mes; marketing los aprueba.', 'Actualiza el perfil con cada negocio ganado o perdido.'],
    level: 'asistido',
    human: 'Apruebas los cambios al perfil antes de que cambie la pauta.',
    steps: ['Lee los negocios ganados y perdidos del mes', 'Busca patrones de industria, tamaño y cargo', 'Propone cambios al perfil con evidencia', 'Publica la nueva versión en el cerebro'],
  }),
  m('mkt-h', 'human', 'Líder de marketing', 'Decide presupuesto, canales y lanzamientos.', ['slack', 'notion'], ['est-1', 'mkt-7'], {
    name: 'Aprobar presupuesto y campañas',
    replaces: 'Decisiones de marketing tomadas sin datos a mano.',
    ladder: ['Decide con intuición y reportes atrasados.', 'Decide con el resumen semanal del analista.', 'Solo revisa excepciones; lo rutinario ya está cubierto por reglas.'],
    level: 'humano',
    human: 'Esta tarea es tuya: el criterio y la responsabilidad son humanos.',
    steps: ['Revisa el resumen semanal de campañas', 'Aprueba o ajusta el presupuesto máximo', 'Valida los lanzamientos del calendario', 'Escala a gerencia si el CAC se sale del plan'],
  }),

  // Ventas
  m('lds-a1', 'agent', 'Lead Catcher', 'Captura cada lead que entra por formularios, chat y eventos.', ['hubspot', 'whatsapp', 'gmail'], ['lds-8', 'lds-7'], {
    name: 'Capturar cada lead sin perder ninguno',
    replaces: 'Copiar a mano formularios, chats y tarjetas de eventos al CRM.',
    ladder: ['Alguien pasa los leads al CRM al final del día.', 'El agente los carga; una persona revisa duplicados.', 'Crea el lead en 40 segundos, sin duplicados y con su fuente.'],
    level: 'autonomo',
    human: 'Revisas el reporte semanal de fuentes. Nada más.',
    steps: ['Escucha formularios, WhatsApp, correo y eventos', 'Busca si el contacto ya existe en HubSpot', 'Crea o actualiza el lead con su fuente', 'Lo pasa al Enriquecedor de datos'],
  }),
  m('lds-a2', 'agent', 'Enriquecedor de datos', 'Completa cada lead con cargo, empresa e industria.', ['apollo', 'linkedin', 'hubspot'], ['lds-8', 'mkt-0'], {
    name: 'Completar cada lead con datos de empresa',
    replaces: 'Buscar en LinkedIn el cargo y el tamaño de cada empresa, uno por uno.',
    ladder: ['El vendedor investiga antes de cada llamada.', 'El agente sugiere datos; el vendedor confirma.', 'Completa cargo, tamaño, industria y tecnología en segundos.'],
    level: 'autonomo',
    human: 'Corriges datos cuando el agente marca baja confianza.',
    steps: ['Consulta Apollo con el correo y el dominio', 'Confirma cargo y empresa en LinkedIn', 'Llena los campos obligatorios del CRM', 'Marca el nivel de confianza de cada dato'],
  }),
  m('lds-a3', 'agent', 'Lead Scorer', 'Asigna a cada lead un puntaje de 0 a 100.', ['hubspot', 'bigquery'], ['lds-1', 'lds-0', 'lds-5'], {
    name: 'Asignar un puntaje a cada lead',
    replaces: 'Un vendedor que decide a quién llamar según el nombre de la empresa.',
    ladder: ['Se llama primero a quien parece más grande.', 'El agente puntúa; el coordinador revisa los casos límite.', 'Puntúa de 0 a 100 y envía a ventas solo lo que supera 70.'],
    level: 'autonomo',
    human: 'Ajustas los pesos del modelo cada trimestre con el análisis de ganados y perdidos.',
    steps: ['Lee el lead enriquecido', 'Aplica los pesos del modelo de scoring', 'Explica el puntaje en una línea', 'Envía a ventas si supera 70, o a nurturing si no'],
  }),
  m('lds-a4', 'agent', 'SDR Outreach', 'Escribe el primer contacto y agenda reuniones.', ['gmail', 'linkedin', 'hubspot'], ['lds-2', 'lds-3', 'lds-9'], {
    name: 'Escribir el primer contacto personalizado',
    replaces: 'Plantillas genéricas que nadie responde.',
    ladder: ['El vendedor escribe cada correo desde cero.', 'El agente redacta; el vendedor edita y envía.', 'Envía el primer mensaje y agenda la reunión si responden.'],
    level: 'asistido',
    human: 'Apruebas los mensajes a cuentas grandes antes de que salgan.',
    steps: ['Lee el perfil y el puntaje del lead', 'Elige un caso de éxito de su industria', 'Redacta el mensaje con el guion de 4 líneas', 'Lo deja listo para aprobación en HubSpot'],
  }),
  m('lds-a5', 'agent', 'Sincronizador CRM', 'Mantiene el pipeline al día y avisa a Finanzas.', ['hubspot', 'slack', 'sheets'], ['lds-4', 'fin-4'], {
    name: 'Mantener el pipeline al día',
    replaces: 'Perseguir a los vendedores para que actualicen el CRM el viernes.',
    ladder: ['El CRM se actualiza cuando alguien se acuerda.', 'El agente recuerda; el vendedor actualiza.', 'Mueve etapas con cada reunión y avisa a Finanzas.'],
    level: 'autonomo',
    human: 'Revisas las oportunidades que el agente marca como estancadas.',
    steps: ['Lee reuniones, correos y llamadas registradas', 'Mueve la oportunidad a la etapa correcta', 'Avisa a Finanzas cada cambio de etapa', 'Marca como estancado lo que lleva 14 días quieto'],
  }),
  m('lds-h', 'human', 'Ejecutivo comercial', 'Hace las reuniones, negocia y cierra.', ['hubspot', 'gmail'], ['lds-11', 'lds-3'], {
    name: 'Llevar la reunión y cerrar el negocio',
    replaces: 'Nada: esta es la parte que hace una persona.',
    ladder: ['Prepara cada reunión desde cero.', 'Llega con el resumen del lead y la propuesta sugerida.', 'Solo conversa y negocia; el resto ya está listo.'],
    level: 'humano',
    human: 'Esta tarea es tuya: la conversación y el cierre.',
    steps: ['Lee el resumen del lead que dejó el agente', 'Hace la reunión de descubrimiento', 'Ajusta la propuesta con la plantilla', 'Negocia y cierra'],
  }),

  // Contenido
  m('cnt-a1', 'agent', 'Redactor de blog', 'Escribe artículos largos a partir de briefs SEO.', ['notion', 'semrush', 'gdrive'], ['cnt-2', 'cnt-0', 'cnt-8'], {
    name: 'Escribir artículos a partir de briefs SEO',
    replaces: 'Un redactor externo que entrega dos artículos al mes.',
    ladder: ['Una persona escribe cada artículo.', 'El agente escribe el borrador; el editor lo pule.', 'Escribe, cita fuentes del cerebro y deja el artículo listo para revisión.'],
    level: 'asistido',
    human: 'El líder creativo aprueba cada artículo antes de publicar.',
    steps: ['Lee el brief y la palabra clave', 'Busca datos y casos en el cerebro', 'Escribe con la voz de marca', 'Envía a revisión de marca'],
  }),
  m('cnt-a2', 'agent', 'Guionista de video', 'Escribe guiones para reels y demos de producto.', ['notion', 'gdrive'], ['cnt-7', 'cnt-5', 'cnt-0'], {
    name: 'Escribir guiones de reels y demos',
    replaces: 'Grabar sin guion y editar durante horas.',
    ladder: ['Se graba improvisando.', 'El agente propone guiones; el equipo elige.', 'Entrega guion, tomas y texto en pantalla listos para grabar.'],
    level: 'asistido',
    human: 'Eliges qué guion se graba y quién sale en cámara.',
    steps: ['Lee el objetivo de la pieza', 'Revisa los guiones que mejor retuvieron', 'Escribe gancho, desarrollo y cierre en 30 segundos', 'Agrega tomas y texto en pantalla'],
  }),
  m('cnt-a3', 'agent', 'Copy de anuncios', 'Escribe titulares y textos para anuncios.', ['notion', 'gads', 'meta'], ['cnt-3', 'mkt-6', 'cnt-0'], {
    name: 'Escribir titulares y textos para anuncios',
    replaces: 'Dos variantes de anuncio escritas a la carrera.',
    ladder: ['Se escribe un solo texto por anuncio.', 'El agente propone variantes; marketing elige.', 'Escribe 12 variantes y retira las que pierden.'],
    level: 'autonomo',
    human: 'Defines qué no se puede prometer. El agente respeta la lista.',
    steps: ['Lee el brief de campaña', 'Revisa titulares ganadores y pruebas A/B', 'Escribe 12 variantes por formato', 'Las sube a prueba con Paid Media'],
  }),
  m('cnt-a4', 'agent', 'Diseñador de piezas', 'Adapta piezas a cada formato con el sistema visual.', ['canva', 'gdrive'], ['cnt-4', 'cnt-5'], {
    name: 'Adaptar piezas a cada formato',
    replaces: 'Rehacer la misma pieza cuatro veces para cuatro redes.',
    ladder: ['El diseñador adapta cada medida a mano.', 'El agente adapta; el diseñador corrige.', 'Genera todas las medidas desde la pieza maestra.'],
    level: 'asistido',
    human: 'El diseñador crea la pieza maestra. El agente hace el resto.',
    steps: ['Toma la pieza maestra aprobada', 'Aplica grilla y colores del sistema visual', 'Exporta las medidas de cada canal', 'Las deja en Drive para revisión'],
  }),
  m('cnt-a5', 'agent', 'Revisor de marca', 'Revisa tono, cifras y permisos antes de publicar.', ['notion', 'slack'], ['cnt-6', 'cnt-0', 'brand-4'], {
    name: 'Revisar tono, cifras y permisos',
    replaces: 'Errores que se ven después de publicar.',
    ladder: ['Alguien revisa si tiene tiempo.', 'El agente marca problemas; el editor decide.', 'Revisa todo y solo deja pasar lo que cumple la lista.'],
    level: 'autonomo',
    human: 'Resuelves lo que el agente no puede decidir solo.',
    steps: ['Compara el texto con la voz de marca', 'Verifica que cada cifra tenga fuente', 'Revisa permisos de imágenes y testimonios', 'Aprueba o devuelve con comentarios'],
  }),
  m('cnt-h', 'human', 'Líder creativo', 'Define las ideas y el criterio de la marca.', ['notion', 'canva'], ['cnt-1', 'brand-0'], {
    name: 'Definir la idea creativa',
    replaces: 'Nada: la idea sigue siendo humana.',
    ladder: ['Hace la idea y además todo el trabajo operativo.', 'Hace la idea; los agentes producen.', 'Dedica su tiempo a ideas y criterio.'],
    level: 'humano',
    human: 'Esta tarea es tuya: la idea y el gusto.',
    steps: ['Lee el brief de estrategia', 'Define el concepto de la campaña', 'Aprueba la pieza maestra', 'Revisa el lote final'],
  }),

  // Finanzas
  m('fin-a1', 'agent', 'Forecast de ingresos', 'Proyecta ingresos con el pipeline real.', ['hubspot', 'sheets', 'bigquery'], ['fin-4', 'lds-4'], {
    name: 'Proyectar ingresos con el pipeline real',
    replaces: 'Una hoja de cálculo que se actualiza a fin de mes con números viejos.',
    ladder: ['El gerente estima con intuición.', 'El agente calcula; el controller ajusta.', 'Recalcula el pronóstico con cada cambio de etapa.'],
    level: 'autonomo',
    human: 'Revisas la proyección del lunes y ajustas supuestos.',
    steps: ['Recibe cada cambio de etapa del CRM', 'Pondera por la probabilidad de la etapa', 'Actualiza el pronóstico a 3 y 12 meses', 'Avisa si el trimestre se desvía más de 10%'],
  }),
  m('fin-a2', 'agent', 'Unit economics', 'Calcula CAC, LTV y recuperación por canal.', ['bigquery', 'sheets'], ['fin-2', 'fin-11', 'mkt-1'], {
    name: 'Calcular CAC y LTV por canal',
    replaces: 'Un cálculo de CAC que se hace una vez al año.',
    ladder: ['Nadie sabe el CAC real por canal.', 'El agente calcula; finanzas valida.', 'Calcula cada mes y explica qué cambió.'],
    level: 'asistido',
    human: 'Validas el cálculo antes de que llegue a gerencia.',
    steps: ['Toma gasto por canal y clientes nuevos', 'Calcula CAC, LTV y meses de recuperación', 'Compara con el mes anterior', 'Escribe la explicación de los cambios'],
  }),
  m('fin-a3', 'agent', 'Facturación y cobranza', 'Emite facturas y persigue pagos vencidos.', ['siigo', 'wompi', 'gmail', 'whatsapp'], ['fin-0', 'fin-6'], {
    name: 'Facturar y cobrar a tiempo',
    replaces: 'Perseguir pagos vencidos por correo, uno por uno.',
    ladder: ['Alguien revisa la cartera cada quincena.', 'El agente prepara recordatorios; una persona los envía.', 'Factura, recuerda y escala según la política de cobranza.'],
    level: 'autonomo',
    human: 'Llamas a los clientes que llegan a 15 días vencidos.',
    steps: ['Emite la factura electrónica en Siigo', 'Envía el enlace de pago de Wompi', 'Recuerda a los 3 días de vencida', 'Escala a una persona a los 15 días'],
  }),
  m('fin-a4', 'agent', 'Control de gasto', 'Compara cada gasto con el presupuesto.', ['siigo', 'sheets', 'slack'], ['fin-1', 'fin-7', 'fin-10'], {
    name: 'Comparar cada gasto con el presupuesto',
    replaces: 'Descubrir en el cierre que un rubro se pasó.',
    ladder: ['Se revisa el gasto en el cierre.', 'El agente alerta; el controller decide.', 'Frena compras fuera de política antes de aprobarse.'],
    level: 'asistido',
    human: 'Apruebas las excepciones que el agente escala.',
    steps: ['Lee cada gasto registrado', 'Lo compara con el presupuesto del rubro', 'Aplica la política de aprobación', 'Alerta por Slack si hay desviación'],
  }),
  m('fin-a5', 'agent', 'Conciliación bancaria', 'Cruza cada movimiento con facturas y pagos.', ['belvo', 'siigo'], ['fin-5', 'fin-3'], {
    name: 'Conciliar movimientos bancarios',
    replaces: 'Dos días al mes cruzando el extracto con facturas.',
    ladder: ['Una persona cruza movimiento por movimiento.', 'El agente cruza; una persona revisa diferencias.', 'Concilia 2.300 movimientos y deja solo las excepciones.'],
    level: 'autonomo',
    human: 'Revisas las excepciones que no cuadran.',
    steps: ['Descarga movimientos por Belvo', 'Cruza cada movimiento con facturas y pagos', 'Aplica la tolerancia de redondeo', 'Deja la lista de excepciones'],
  }),
  m('fin-h', 'human', 'Controller', 'Responde por las cifras y firma el cierre.', ['siigo', 'sheets'], ['fin-3', 'fin-7'], {
    name: 'Aprobar el cierre del mes',
    replaces: 'Nada: la firma es humana.',
    ladder: ['Hace el cierre a mano durante una semana.', 'Revisa lo que preparan los agentes.', 'Revisa excepciones y firma en 3 días.'],
    level: 'humano',
    human: 'Esta tarea es tuya: la responsabilidad de las cifras.',
    steps: ['Revisa conciliación y excepciones', 'Valida gasto contra presupuesto', 'Aprueba estados financieros', 'Envía el cierre a gerencia'],
  }),

  // Estrategia
  m('est-a1', 'agent', 'Inteligencia competitiva', 'Sigue precios, lanzamientos y mensajes de la competencia.', ['brandwatch', 'linkedin', 'notion'], ['est-0', 'est-8', 'est-11'], {
    name: 'Seguir a la competencia',
    replaces: 'Enterarse de un cambio de precio por un cliente.',
    ladder: ['Alguien revisa las webs de la competencia a veces.', 'El agente resume cambios; estrategia decide qué importa.', 'Detecta cada cambio y resume el impacto el mismo día.'],
    level: 'autonomo',
    human: 'Decides si un movimiento merece respuesta.',
    steps: ['Revisa precios, lanzamientos y vacantes de 7 competidores', 'Compara con el mapa de competidores', 'Resume el impacto en 5 líneas', 'Avisa a Pricing y a gerencia'],
  }),
  m('est-a2', 'agent', 'Pricing', 'Propone precios y paquetes con base en valor.', ['sheets', 'bigquery'], ['est-4', 'fin-8', 'est-11'], {
    name: 'Proponer precios y paquetes',
    replaces: 'Cambiar precios copiando a la competencia.',
    ladder: ['Se decide en una reunión.', 'El agente modela opciones; gerencia elige.', 'Simula el efecto de cada opción en margen y conversión.'],
    level: 'asistido',
    human: 'Gerencia aprueba cualquier cambio de precio.',
    steps: ['Lee la estrategia de precios y el margen', 'Modela 3 opciones con su impacto', 'Compara con la competencia', 'Presenta la recomendación'],
  }),
  m('est-a3', 'agent', 'Planeación de OKR', 'Mide cada semana el avance de los objetivos.', ['notion', 'sheets', 'slack'], ['est-1', 'brand-8'], {
    name: 'Seguir el avance de los OKR',
    replaces: 'Una revisión de objetivos que se olvida a mitad de trimestre.',
    ladder: ['Los OKR se revisan al final del trimestre.', 'El agente recoge avances; los líderes los confirman.', 'Mide cada semana y alerta lo que va atrasado.'],
    level: 'autonomo',
    human: 'Los líderes explican los atrasos en la reunión semanal.',
    steps: ['Lee los indicadores de cada resultado clave', 'Calcula el avance de la semana', 'Marca lo que va atrasado', 'Publica el resumen en Slack'],
  }),
  m('est-a4', 'agent', 'Analista de mercado', 'Estima tamaño y crecimiento de cada segmento.', ['gdrive', 'notion'], ['est-2', 'est-5', 'est-8'], {
    name: 'Estimar el tamaño de cada segmento',
    replaces: 'Un estudio de mercado que costó caro y ya está viejo.',
    ladder: ['Se usa un estudio de hace dos años.', 'El agente actualiza cifras; estrategia valida.', 'Actualiza el tamaño de mercado cada trimestre con fuentes.'],
    level: 'asistido',
    human: 'Validas fuentes y supuestos.',
    steps: ['Reúne fuentes públicas y datos propios', 'Estima tamaño por segmento y región', 'Documenta supuestos y fuentes', 'Actualiza la nota en el cerebro'],
  }),
  m('est-a5', 'agent', 'Escenarios', 'Simula el negocio en tres escenarios.', ['sheets', 'bigquery'], ['est-3', 'fin-9'], {
    name: 'Simular escenarios del negocio',
    replaces: 'Un solo plan que se cae con el primer imprevisto.',
    ladder: ['Hay un plan y nadie sabe qué pasa si falla.', 'El agente simula; gerencia ajusta supuestos.', 'Actualiza tres escenarios cada mes con datos reales.'],
    level: 'autonomo',
    human: 'Gerencia decide con cuál escenario se planea.',
    steps: ['Toma ventas, gasto y caja reales', 'Actualiza supuestos de cada escenario', 'Calcula caja y crecimiento a 12 meses', 'Envía el comparativo a gerencia'],
  }),
  m('est-h', 'human', 'Gerente general', 'Toma las decisiones grandes de la empresa.', ['slack', 'notion'], ['est-6', 'brand-7'], {
    name: 'Tomar las decisiones grandes',
    replaces: 'Nada: decidir sigue siendo humano.',
    ladder: ['Decide con información incompleta.', 'Decide con análisis de los agentes.', 'Decide con escenarios, competencia y caja al día.'],
    level: 'humano',
    human: 'Esta tarea es tuya: dónde competir y con qué recursos.',
    steps: ['Lee escenarios y competencia', 'Revisa OKR y caja', 'Decide y documenta la razón', 'Comunica la decisión al equipo'],
  }),

  // Operaciones
  m('ops-a1', 'agent', 'Data warehouse', 'Centraliza los datos de todas las herramientas.', ['bigquery', 'n8n', 'supabase'], ['ops-0', 'ops-6'], {
    name: 'Centralizar los datos de todas las herramientas',
    replaces: 'Exportar archivos de cada herramienta para cruzarlos a mano.',
    ladder: ['Cada área tiene sus propios números.', 'El agente carga datos; un analista revisa.', 'Sincroniza todo cada hora en un solo lugar.'],
    level: 'autonomo',
    human: 'Apruebas nuevas fuentes de datos.',
    steps: ['Extrae datos de cada herramienta', 'Los normaliza con el diccionario de datos', 'Los carga en BigQuery', 'Registra la sincronización'],
  }),
  m('ops-a2', 'agent', 'Calidad de datos', 'Detecta datos rotos antes de que lleguen a un reporte.', ['bigquery', 'slack'], ['ops-1', 'ops-0'], {
    name: 'Detectar datos rotos antes de un reporte',
    replaces: 'Un reporte equivocado frente a gerencia.',
    ladder: ['Los errores se ven en la reunión.', 'El agente marca errores; un analista los corrige.', 'Bloquea datos inválidos y corrige los que puede.'],
    level: 'autonomo',
    human: 'Corriges lo que el agente no puede resolver.',
    steps: ['Revisa duplicados, vacíos y formatos', 'Compara con las reglas de calidad', 'Corrige lo seguro y bloquea lo dudoso', 'Avisa al dueño del dato'],
  }),
  m('ops-a3', 'agent', 'Reportería', 'Mantiene los tableros de cada área.', ['bigquery', 'sheets', 'slack'], ['ops-2', 'fin-11'], {
    name: 'Actualizar los tableros de cada área',
    replaces: 'Armar el reporte del lunes durante toda la mañana.',
    ladder: ['Un analista arma cada reporte a mano.', 'El agente actualiza; el analista revisa.', 'Actualiza tableros y envía el resumen solo.'],
    level: 'autonomo',
    human: 'Pides tableros nuevos; el agente los mantiene.',
    steps: ['Lee el catálogo de tableros', 'Actualiza cada tablero con datos frescos', 'Detecta cambios fuertes', 'Envía el resumen del lunes'],
  }),
  m('ops-a4', 'agent', 'Soporte al cliente', 'Responde tickets y detecta clientes en riesgo.', ['zendesk', 'whatsapp', 'hubspot'], ['ops-4', 'ops-5', 'ops-9'], {
    name: 'Responder tickets y detectar riesgo de churn',
    replaces: 'Una bandeja de soporte que se acumula el fin de semana.',
    ladder: ['Todo ticket lo responde una persona.', 'El agente redacta; una persona envía.', 'Responde lo frecuente y escala lo delicado.'],
    level: 'asistido',
    human: 'Respondes los tickets que el agente escala.',
    steps: ['Lee el ticket y el historial del cliente', 'Busca la respuesta en la base de soporte', 'Responde citando la fuente o escala', 'Marca señales de riesgo de churn'],
  }),
  m('ops-a5', 'agent', 'Bibliotecario del cerebro', 'Mantiene la base de conocimiento ordenada e indexada.', ['obsidian', 'gdrive', 'supabase'], ['ops-10', 'brand-2', 'ops-0'], {
    name: 'Mantener sano el cerebro',
    replaces: 'Una base de conocimiento que nadie ordena y se llena de notas viejas.',
    ladder: ['Nadie ve los enlaces rotos hasta que algo falla.', 'El agente lista problemas; una persona los arregla.', 'Revisa cada nota, puntúa cada carpeta y cierra los arreglos.'],
    level: 'autonomo',
    human: 'Defines qué significa una nota sana. El agente aplica las reglas.',
    steps: ['Recorre cada nota de Obsidian y Drive', 'Marca enlaces rotos, notas huérfanas y notas viejas', 'Vuelve a indexar en Supabase lo que cambió', 'Publica el puntaje semanal de salud'],
  }),
  m('ops-h', 'human', 'Jefe de operaciones', 'Decide qué se automatiza y con qué permisos.', ['n8n', 'slack'], ['ops-3', 'ops-8'], {
    name: 'Aprobar nuevas automatizaciones',
    replaces: 'Nada: decidir qué se automatiza es humano.',
    ladder: ['Automatiza lo que alcanza.', 'Prioriza con datos de los agentes.', 'Solo decide; los agentes construyen y vigilan.'],
    level: 'humano',
    human: 'Esta tarea es tuya: qué se automatiza y con qué permisos.',
    steps: ['Revisa solicitudes de automatización', 'Evalúa riesgo y permisos', 'Aprueba y asigna al agente', 'Revisa incidentes del mes'],
  }),
]

export const MEMBER_BY_ID = Object.fromEntries(MEMBERS.map((x) => [x.id, x])) as Record<string, Member>

export const LEVEL_LABEL: Record<Level, string> = {
  humano: 'Lo hace una persona',
  asistido: 'Asistido',
  autonomo: 'Autónomo',
}
