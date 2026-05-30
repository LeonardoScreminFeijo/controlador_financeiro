import type { ParseResult } from './types'
import { parseBRLAmount, detectPeriod, currentYear } from './utils'

const CREDIT_PATTERN = /\b(crédito|salário|depósito|ted recebida|pix recebido|rendimento|estorno|devolução)\b/i
const SKIP_PATTERN   = /\b(saldo|limite|total|subtotal|extrato|anterior|disponível|data|histórico|agência|conta|documento)\b/i

export function parseBradesco(text: string): ParseResult {
  const lines  = text.split('\n').map(l => l.trim()).filter(Boolean)
  const period = detectPeriod(text)
  const year   = period ? parseInt(period.slice(0, 4)) : currentYear()

  const transactions = []

  for (const line of lines) {
    if (SKIP_PATTERN.test(line) || CREDIT_PATTERN.test(line)) continue

    // Formato extrato: "DD/MM  DESCRIÇÃO  VALOR [VALOR SALDO]"
    // O primeiro valor numérico após a descrição é o valor da transação
    const match = line.match(/^(\d{2})\/(\d{2})\s+(.+?)\s+(\d{1,3}(?:\.\d{3})*,\d{2})/)
    if (match) {
      const [, day, month, desc, amtStr] = match
      if (CREDIT_PATTERN.test(desc)) continue
      const amount = parseBRLAmount(amtStr)
      if (amount && amount > 0) {
        transactions.push({ date: `${year}-${month}-${day}`, description: desc.trim(), amount })
      }
    }
  }

  return { bank: 'Bradesco', period, transactions }
}
