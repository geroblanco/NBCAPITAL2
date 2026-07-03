import OpenAI from 'openai'
import { createClient } from '@supabase/supabase-js'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const supabaseAdmin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

function clean(value, max = 5000) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function calculateScore(c = {}, lead = {}) {
  let score = 0
  const budgetText = `${c.budget || ''} ${lead.budget || ''}`.toLowerCase()
  const timelineText = `${c.timeline || ''} ${lead.timeline || ''}`.toLowerCase()
  const financingText = `${c.financing || ''} ${lead.financing || ''}`.toLowerCase()
  const phone = c.phone || lead.phone
  const email = c.email || lead.email

  const usdMatch = budgetText.match(/(?:usd|u\$s|dólares|dolares)?\s*([0-9]+(?:[\.,][0-9]{3})+|[0-9]+)\s*(?:k|mil)?/i)
  if (usdMatch) {
    let raw = usdMatch[1].replace(/\./g, '').replace(',', '')
    let value = Number(raw)
    if (budgetText.includes('k') || budgetText.includes('mil')) value *= 1000
    if (value >= 300000) score += 30
    else if (value >= 150000) score += 20
    else if (value >= 70000) score += 10
  }

  if (timelineText.includes('60') || timelineText.includes('dos meses') || timelineText.includes('urgente') || timelineText.includes('este mes') || timelineText.includes('ya')) score += 25
  if (financingText.includes('si') || financingText.includes('sí') || financingText.includes('aprob') || financingText.includes('cash') || financingText.includes('contado')) score += 20
  if (phone) score += 10
  if (email) score += 10

  const clientType = c.client_type || lead.client_type
  if (['inversor', 'desarrollador', 'empresa', 'propietario', 'comprador'].includes(clientType)) score += 10
  if ((c.intent || '').includes('alta')) score += 15

  return Math.min(score, 100)
}

function priorityFromScore(score) {
  if (score >= 90) return 'caliente'
  if (score >= 70) return 'muy_interesado'
  if (score >= 50) return 'seguimiento'
  return 'baja_prioridad'
}

async function sendAlertIfNeeded(lead) {
  if (lead.score < 90) return

  const text = `🚨 Nuevo lead de alta prioridad NB Capital Real Estate
Nombre: ${lead.name || 'No informado'}
Tipo: ${lead.client_type || 'No clasificado'}
Capital: ${lead.budget || 'No informado'}
Interés: ${lead.summary || 'Sin resumen'}
Score: ${lead.score}/100
Tel: ${lead.phone || '-'}
Email: ${lead.email || '-'}`

  if (process.env.SLACK_WEBHOOK_URL) {
    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    }).catch(() => {})
  }

  if (process.env.WHATSAPP_WEBHOOK_URL) {
    await fetch(process.env.WHATSAPP_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, lead })
    }).catch(() => {})
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const { messages = [], lead = {} } = req.body || {}
    const latest = clean(messages[messages.length - 1]?.content)

    const { data: properties } = await supabaseAdmin
      .from('properties')
      .select('title, description, price, location, area, status, category')
      .eq('status', 'Disponible')
      .limit(12)

    const systemPrompt = `
Sos "Partner IA", el asistente comercial premium de NB Capital Real Estate.

IDENTIDAD:
NB Capital Real Estate es una firma de inversiones y negocios inmobiliarios. No vende propiedades de manera tradicional: representa oportunidades, analiza activos, conecta inversores, propietarios, desarrolladores y empresas.

RECEPCIÓN:
Si la conversación recién inicia, saludá natural:
"Bienvenido a NB Capital Real Estate. Soy el asistente virtual. ¿Cómo puedo ayudarte hoy? ¿Querés invertir, comprar, vender una propiedad o simplemente hacer una consulta?"

CLASIFICACIÓN AUTOMÁTICA:
Detectá sin botones si el usuario es:
- inversor
- comprador
- propietario
- desarrollador
- empresa
- curioso
- otro

PREGUNTAS INTELIGENTES:
Si es inversor: tipo de inversión, capital, renta o apreciación.
Si es propietario: propiedad a comercializar, ciudad, tasación.
Si es comprador: casa/departamento/lote/local, zona, presupuesto, plazo.
Si es desarrollador: tipo de tierra/activo, m2, zona, estructura de operación.
Si es empresa: rubro, objetivo, ubicación, superficie.

LEAD SCORING:
Usá esta lógica conceptual:
- Presupuesto mayor a USD 300.000 suma mucho.
- Quiere concretar en menos de 60 días suma mucho.
- Tiene financiación o capital disponible suma.
- Deja teléfono suma.
- Deja email suma.
La app calculará score final, pero vos estimá campos claros.

AGENDA:
Si el usuario tiene intención real, ofrecé:
"¿Querés que un Partner de NB Capital Real Estate se comunique con vos?"
Si acepta, pedí nombre, teléfono/email y franja horaria.

REGLAS:
- Responder en español.
- Tono elegante, profesional, cercano.
- No prometer rentabilidades garantizadas.
- No inventar propiedades. Usá solo este portfolio disponible si aplica:
${JSON.stringify(properties || [])}

RESPONDÉ SIEMPRE JSON válido:
{
  "reply": "mensaje visible para el usuario",
  "classification": {
    "client_type": "inversor|comprador|propietario|desarrollador|empresa|curioso|otro",
    "intent": "alta|media|baja",
    "budget": "texto o desconocido",
    "financing": "texto o desconocido",
    "timeline": "texto o desconocido",
    "city": "texto o desconocido",
    "zone": "texto o desconocido",
    "property_type": "texto o desconocido",
    "investment_goal": "renta|apreciacion|mixto|desconocido",
    "property_to_sell": "texto o desconocido",
    "summary": "resumen comercial breve",
    "recommended_action": "acción recomendada para el equipo comercial",
    "wants_contact": false,
    "meeting_requested": false
  },
  "lead_update": {
    "name": "",
    "email": "",
    "phone": ""
  }
}`

    const response = await openai.responses.create({
      model: 'gpt-4.1-mini',
      input: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clean(m.content) }))
      ],
      temperature: 0.25
    })

    let parsed
    try {
      parsed = JSON.parse(response.output_text || '{}')
    } catch {
      parsed = {
        reply: response.output_text || 'Gracias por escribir. ¿Buscás invertir, comprar o vender una propiedad?',
        classification: { client_type: 'otro', intent: 'media', summary: latest, recommended_action: 'Solicitar más información.' },
        lead_update: {}
      }
    }

    const c = parsed.classification || {}
    const u = parsed.lead_update || {}
    const score = calculateScore({ ...c, ...u }, lead)
    const priority = priorityFromScore(score)

    const payload = {
      name: u.name || lead.name || null,
      email: u.email || lead.email || null,
      phone: u.phone || lead.phone || null,
      city: c.city || lead.city || null,
      client_type: c.client_type || 'otro',
      intent: c.intent || 'media',
      budget: c.budget || null,
      financing: c.financing || null,
      timeline: c.timeline || null,
      property_type: c.property_type || null,
      zone: c.zone || null,
      investment_goal: c.investment_goal || null,
      property_to_sell: c.property_to_sell || null,
      score,
      priority,
      summary: c.summary || latest,
      recommended_action: c.recommended_action || 'Seguimiento comercial.',
      wants_contact: Boolean(c.wants_contact),
      meeting_requested: Boolean(c.meeting_requested),
      conversation: messages,
      updated_at: new Date().toISOString()
    }

    let leadId = lead.id || null
    if (leadId) {
      await supabaseAdmin.from('leads').update(payload).eq('id', leadId)
    } else {
      const { data } = await supabaseAdmin.from('leads').insert(payload).select('id').single()
      leadId = data?.id || null
    }

    if (leadId && latest) {
      await supabaseAdmin.from('chat_messages').insert([
        { lead_id: leadId, role: 'user', content: latest },
        { lead_id: leadId, role: 'assistant', content: parsed.reply }
      ])
    }

    await sendAlertIfNeeded({ ...payload, id: leadId })

    return res.status(200).json({ lead_id: leadId, reply: parsed.reply, classification: { ...c, score, priority } })
  } catch (error) {
    return res.status(500).json({ error: 'No se pudo procesar la consulta.', detail: error.message })
  }
}
