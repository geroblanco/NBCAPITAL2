# NB Capital Real Estate — Partner IA

Proyecto completo con chatbot IA, clasificación automática, lead scoring, CRM y alertas.

## Incluye

- React.js + Vite
- Chatbot "Partner IA"
- API backend segura `/api/chat`
- OpenAI API
- Supabase DB
- CRM privado de leads
- Clasificación automática:
  - inversor
  - comprador
  - propietario
  - desarrollador
  - empresa
  - curioso
- Lead scoring:
  - USD 300.000+ suma fuerte
  - plazo menor a 60 días
  - financiación/capital disponible
  - teléfono
  - email
- Prioridades:
  - 90-100 caliente
  - 70-89 muy interesado
  - 50-69 seguimiento
  - menos de 50 baja prioridad
- Registro automático de conversación
- Alertas opcionales por Slack o webhook de WhatsApp

## Instalación

```bash
npm install
npm run dev
```

## Supabase

1. Crear proyecto en Supabase.
2. Ir a SQL Editor.
3. Ejecutar `supabase/schema.sql`.
4. Crear usuario admin en Authentication > Users.

## Variables

Copiar `.env.example` a `.env` y completar:

```txt
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SLACK_WEBHOOK_URL=
WHATSAPP_WEBHOOK_URL=
```

## Deploy recomendado

Vercel.

1. Subir proyecto a GitHub.
2. Importar en Vercel.
3. Cargar variables de entorno.
4. Deploy.

## Seguridad

No pongas `OPENAI_API_KEY` ni `SUPABASE_SERVICE_ROLE_KEY` en frontend público. Solo en Vercel/backend.

## Próximas mejoras recomendadas

- Integrar Calendly para agenda real.
- Enviar WhatsApp al equipo con Twilio/Make/Zapier.
- Recomendar propiedades según perfil del lead.
- Calcular rentabilidad estimada.
- Dashboard de métricas comerciales.
