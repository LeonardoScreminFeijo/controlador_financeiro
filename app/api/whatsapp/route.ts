import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { SupabaseTransactionRepository } from '@/infrastructure/repositories/supabase-transaction.repository'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { ProcessWhatsAppMessageUseCase } from '@/application/use-cases/whatsapp/process-message.use-case'
import { parseWebhookPayload, getUserIdByPhone } from '@/lib/whatsapp'
import { logger } from '@/lib/shared/logger'

export const dynamic = 'force-dynamic'

// Valida o secret enviado pela Evolution API no header
function validateSecret(request: NextRequest): boolean {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET
  if (!secret) return true  // sem configuração = aceita tudo (só para dev)

  const header =
    request.headers.get('x-webhook-secret') ??
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    null

  return header === secret
}

export async function POST(request: NextRequest) {
  if (!validateSecret(request)) {
    logger.warn('WhatsApp webhook: secret inválido')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const message = parseWebhookPayload(body)
  if (!message) {
    // Evento ignorado (fromMe, sem texto, tipo de mensagem não suportado…)
    // Retorna 200 para a Evolution API não retentar
    return NextResponse.json({ ok: true, skipped: true })
  }

  const userId = getUserIdByPhone(message.phoneDigits)
  if (!userId) {
    logger.warn('WhatsApp: número não autorizado', { phone: message.phoneDigits })
    return NextResponse.json({ ok: true })
  }

  logger.info('WhatsApp mensagem recebida', {
    phone: message.phoneDigits,
    senderName: message.senderName,
    textLength: message.text.length,
  })

  try {
    const supabase = createServiceClient()
    const txRepo   = new SupabaseTransactionRepository(supabase)
    const catRepo  = new SupabaseCategoryRepository(supabase)
    const useCase  = new ProcessWhatsAppMessageUseCase(txRepo, catRepo)

    await useCase.execute({ userId, phone: message.phone, text: message.text })
  } catch (err) {
    // Log sem propagar — Evolution API não deve retentar mensagens já processadas parcialmente
    logger.error('Falha ao processar mensagem WhatsApp', {
      phone: message.phoneDigits,
      error: String(err),
    })
  }

  return NextResponse.json({ ok: true })
}
