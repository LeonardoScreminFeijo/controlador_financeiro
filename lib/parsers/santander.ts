import type { ParseResult } from './types'
import { parseBRLAmount, detectPeriod, currentYear } from './utils'

const CREDIT_PATTERN = /\b(crédito|salário|depósito|ted recebida|pix recebido|rendimento|resgate|estorno|devolução)\b/i
const SKIP_PATTERN   = /\b(saldo|limite|total|subtotal|extrato|anterior|disponível|data|histórico|agência|conta|vencimento da fatura)\b/i

export function parseSantander(text: string): ParseResult {
  const lines  = text.split('\n').map(l => l.trim()).filter(Boolean)
  const period = detectPeriod(text)
  const year   = period ? parseInt(period.slice(0, 4)) : currentYear()

  const transactions = []

  for (const line of lines) {
    if (SKIP_PATTERN.test(line) || CREDIT_PATTERN.test(line)) continue

    // Formato extrato: "DD/MM/YYYY  DESCRIÇÃO  VALOR"
    const fullDate = line.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(.+?)\s+(\d{1,3}(?:\.\d{3})*,\d{2})\s*$/)
    if (fullDate) {
      const [, day, month, yr, desc, amtStr] = fullDate
      if (CREDIT_PATTERN.test(desc)) continue
      const amount = parseBRLAmount(amtStr)
      if (amount && amount > 0) {
        transactions.push({ date: `${yr}-${month}-${day}`, description: desc.trim(), amount })
      }
      continue
    }

    // Formato fatura cartão Santander: "DD/MM  DESCRIÇÃO  VALOR"
    const shortDate = line.match(/^(\d{2})\/(\d{2})\s+(.+?)\s+(\d{1,3}(?:\.\d{3})*,\d{2})\s*$/)
    if (shortDate) {
      const [, day, month, desc, amtStr] = shortDate
      if (CREDIT_PATTERN.test(desc)) continue
      const amount = parseBRLAmount(amtStr)
      if (amount && amount > 0) {
        transactions.push({ date: `${year}-${month}-${day}`, description: desc.trim(), amount })
      }
    }
  }

  return { bank: 'Santander', period, transactions }
}
