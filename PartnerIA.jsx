import React, { useState } from 'react'
import { Bot, Send, X, Sparkles } from 'lucide-react'

export default function PartnerIA() {
  const [open, setOpen] = useState(false)
  const [leadId, setLeadId] = useState(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [classification, setClassification] = useState(null)
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Bienvenido a NB Capital Real Estate. Soy el asistente virtual. ¿Cómo puedo ayudarte hoy? ¿Querés invertir, comprar, vender una propiedad o simplemente hacer una consulta?' }
  ])

  async function sendMessage(e) {
    e.preventDefault()
    if (!input.trim() || loading) return
    const nextMessages = [...messages, { role: 'user', content: input.trim() }]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages, lead: { id: leadId } })
      })
      const data = await res.json()
      if (data.lead_id) setLeadId(data.lead_id)
      if (data.classification) setClassification(data.classification)
      setMessages([...nextMessages, { role: 'assistant', content: data.reply || 'Gracias. ¿Querés que un Partner de NB Capital Real Estate se comunique con vos?' }])
    } catch {
      setMessages([...nextMessages, { role: 'assistant', content: 'Hubo un problema técnico. Dejame tu nombre y teléfono y el equipo de NB Capital te contacta.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button className="chatLauncher" onClick={() => setOpen(true)}>
        <Sparkles size={19} /> Partner IA
      </button>

      {open && (
        <div className="chatWindow">
          <div className="chatHeader">
            <div><strong>NB Capital Partner IA</strong><span>Calificación inteligente de oportunidades</span></div>
            <button onClick={() => setOpen(false)}><X size={18} /></button>
          </div>

          {classification && (
            <div className="scoreBar">
              <span>{classification.client_type || 'lead'}</span>
              <strong>{classification.score || 0}/100</strong>
              <em>{classification.priority || 'analizando'}</em>
            </div>
          )}

          <div className="chatMessages">
            {messages.map((m, i) => (
              <div className={`bubble ${m.role}`} key={i}>
                {m.role === 'assistant' && <Bot size={16} />}
                <p>{m.content}</p>
              </div>
            ))}
            {loading && <div className="bubble assistant"><Bot size={16} /><p>Analizando perfil y prioridad...</p></div>}
          </div>

          <form className="chatForm" onSubmit={sendMessage}>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Escribí tu consulta..." />
            <button type="submit"><Send size={17} /></button>
          </form>
        </div>
      )}
    </>
  )
}
