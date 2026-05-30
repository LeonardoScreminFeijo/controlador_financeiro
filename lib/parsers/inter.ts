import type { ParseResult } from './types'
import { parseBRLAmount, detectPeriod, currentYear } from './utils'

const CREDIT_PATTERN = /\b(crédito|salário|depósito|pix recebido|rendimento|cashback|entrada|estorno)\b/i
const SKIP_PATTERN   = /\b(saldo|total|extrato|anterior|disponível)\b/i

export function parseInter(text: string): ParseResult {
  const lines  = text.split('\n').map(l => l.trim()).filter(Boolean)
  const period = detectPeriod(text)
  const year   = period ? parseInt(period.slice(0, 4)) : currentYear()

  const transactions = []

  for (const line of lines) {
    if (SKIP_PATTERN.test(line)) continue

    // Formato Inter com "Débito" explícito: "DD/MM/YYYY  DESCRIÇÃO  Débito  R$ X,XX"
    const debitFull = line.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(.+?)\s+[Dd][eé]bito\s+R?\$?\s*(\d{1,3}(?:\.\d{3})*,\d{2})/)
    if (debitFull) {
      const [, day, month, yr, desc, amtStr] = debitFull
      const amount = parseBRLAmount(amtStr)
      if (amount && amount > 0) {
        transactions.push({ date: `${yr}-${month}-${day}`, description: desc.trim(), amount })
      }
      continue
    }

    // Formato genérico com data completa: "DD/MM/YYYY  DESCRIÇÃO  VALOR"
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

    // Formato curto: "DD/MM  DESCRIÇÃO  VALOR"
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

  return { bank: 'Inter', period, transactions }
}
