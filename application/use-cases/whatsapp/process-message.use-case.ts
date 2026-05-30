import crypto from 'crypto'
import { extractTransactionsFromMessage } from './extract-transactions'
import { sendWhatsAppReply, formatReply, formatNotFound, iconForCategory } from '@/lib/whatsapp'
import type { TransactionRepository } from '@/domain/repositories/transaction.repository'
import type { CategoryRepository } from '@/domain/repositories/category.repository'
import { logger } from '@/lib/shared/logger'

export interface ProcessMessageInput {
  userId: string
  phone: string
  text: string
}

function makeHash(date: string, description: string, amount: number): string {
  return crypto
    .createHash('sha256')
    .update(`${date}:${description.toLowerCase().trim()}:${amount}`)
    .digest('hex')
    .slice(0, 32)
}

function todayBrasilia(): string {
  return new Date().toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).split('/').reverse().join('-')   // "30/05/2026" → "2026-05-30"
}

export class ProcessWhatsAppMessageUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly categories: CategoryRepository,
  ) {}

  async execute(input: ProcessMessageInput): Promise<void> {
    const { userId, phone, text } = input
    const start = Date.now()

    const extracted = await extractTransactionsFromMessage(text)

    if (extracted.length === 0) {
      await sendWhatsAppReply(phone, formatNotFound())
      return
    }

    const allCategories = await this.categories.findAll()
    const categoryByName = new Map(allCategories.map(c => [c.name, c]))

    const today = todayBrasilia()
    const saved: Array<{ description: string; amountCents: number; category: string }> = []

    for (const t of extracted) {
      const cat  = categoryByName.get(t.category)
      const hash = makeHash(today, t.description, t.amount)

      try {
        await this.transactions.create({
          userId,
          amount:      t.amount,
          description: t.description,
          categoryId:  cat?.id ?? null,
          date:        today,
          source:      'whatsapp',
          bank:        null,
          hash,
        })

        saved.push({ description: t.description, amountCents: t.amount, category: t.category })
        logger.info('Transação WhatsApp salva', {
          userId,
          description: t.description,
          amount: t.amount,
          category: t.category,
          durationMs: Date.now() - start,
        })
      } catch (err) {
        // Conflito de hash = duplicata — ignora silenciosamente
        const msg = String(err)
        if (msg.includes('hash') || msg.includes('duplicate') || msg.includes('unique')) {
          logger.warn('Transação WhatsApp duplicada ignorada', { hash, description: t.description })
          continue
        }
        throw err
      }
    }

    if (saved.length === 0) {
      // Todas eram duplicatas
      const lines = extracted.map(t => {
        const value = (t.amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
        return `• ${iconForCategory(t.category)} ${t.description} — ${value}`
      })
      await sendWhatsAppReply(phone, `⚠️ Gastos já registrados anteriormente:\n${lines.join('\n')}`)
      return
    }

    await sendWhatsAppReply(phone, formatReply(saved))
  }
}
