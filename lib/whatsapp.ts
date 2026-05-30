import { logger } from '@/lib/shared/logger'

// ---------------------------------------------------------------------------
// Tipos do payload Evolution API

export interface EvolutionWebhookPayload {
  event: string
  instance: string
  data: {
    key: {
      remoteJid: string
      fromMe: boolean
      id: string
    }
    message?: {
      conversation?: string
      extendedTextMessage?: { text: string }
      imageMessage?: { caption?: string }
    }
    messageType: string
    pushName?: string
  }
}

export interface IncomingMessage {
  phone: string       // "5541999999999@s.whatsapp.net"
  phoneDigits: string // "5541999999999"
  text: string
  senderName: string
}

// ---------------------------------------------------------------------------
// Parsing

export function parseWebhookPayload(payload: unknown): IncomingMessage | null {
  const p = payload as EvolutionWebhookPayload

  if (p?.event !== 'messages.upsert') return null
  if (!p?.data?.key) return null
  if (p.data.key.fromMe) return null

  const msg = p.data.message
  const text =
    msg?.conversation ??
    msg?.extendedTextMessage?.text ??
    msg?.imageMessage?.caption ??
    null

  if (!text?.trim()) return null

  const phone = p.data.key.remoteJid
  return {
    phone,
    phoneDigits: phone.split('@')[0],
    text: text.trim(),
    senderName: p.data.pushName ?? 'Usuário',
  }
}

// ---------------------------------------------------------------------------
// Lookup de usuário por número

/**
 * Mapeamento via WHATSAPP_PHONE_MAP (JSON string no .env):
 * {"5541999999999":"uuid-do-leo","5541888888888":"uuid-da-noiva"}
 */
export function getUserIdByPhone(phoneDigits: string): string | null {
  const raw = process.env.WHATSAPP_PHONE_MAP
  if (!raw) return null
  try {
    const map = JSON.parse(raw) as Record<string, string>
    return map[phoneDigits] ?? null
  } catch {
    logger.error('WHATSAPP_PHONE_MAP inválido — JSON malformado')
    return null
  }
}

// ---------------------------------------------------------------------------
// Formatação de resposta

const CATEGORY_ICONS: Record<string, string> = {
  'Alimentação': '🛒',
  'Transporte': '🚗',
  'Moradia': '🏠',
  'Saúde': '💊',
  'Lazer': '🎮',
  'Vestuário': '👕',
  'Educação': '📚',
  'Outros': '💳',
}

export function iconForCategory(category: string): string {
  return CATEGORY_ICONS[category] ?? '💳'
}

export interface SavedTransaction {
  description: string
  amountCents: number
  category: string
}

export function formatReply(transactions: SavedTransaction[]): string {
  if (transactions.length === 0) return formatNotFound()

  if (transactions.length === 1) {
    const t = transactions[0]
    const value = (t.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    return `✅ *${t.description}* ${value} → ${iconForCategory(t.category)} ${t.category}`
  }

  const lines = transactions.map(t => {
    const value = (t.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    return `• ${iconForCategory(t.category)} ${t.description} — ${value} → ${t.category}`
  })
  return `✅ *${transactions.length} gastos registrados:*\n${lines.join('\n')}`
}

export function formatNotFound(): string {
  return '❓ Não consegui identificar um gasto na sua mensagem. Tente: _"gastei 50 reais no mercado"_'
}

// ---------------------------------------------------------------------------
// Envio via Evolution API

export async function sendWhatsAppReply(phone: string, text: string): Promise<void> {
  const apiUrl   = process.env.EVOLUTION_API_URL
  const apiKey   = process.env.EVOLUTION_API_KEY
  const instance = process.env.EVOLUTION_INSTANCE

  if (!apiUrl || !apiKey || !instance) {
    logger.warn('Evolution API não configurada — reply ignorado', { phone })
    return
  }

  const url = `${apiUrl}/message/sendText/${encodeURIComponent(instance)}`
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
      body: JSON.stringify({ number: phone, text }),
    })
    if (!res.ok) {
      const body = await res.text()
      logger.error('Falha ao enviar reply WhatsApp', { phone, status: res.status, body })
    }
  } catch (err) {
    logger.error('Erro de rede ao enviar reply WhatsApp', { phone, error: String(err) })
  }
}
