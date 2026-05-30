import type { ParseResult } from './types'
import { parseBRLAmount, parseMonthAbbr, detectPeriod, currentYear } from './utils'

// Mercado Pago apresenta datas em formatos variados
const DATE_FULL  = /^(\d{2})\/(\d{2})\/(\d{4})$/
const DATE_SHORT = /^(\d{2})\/(\d{2})$/
const DATE_TEXT  = /^(\d{1,2})\s+(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\w*\s+(\d{4})$/i

const CREDIT_PATTERN = /\b(recebido|entrada|dinheiro recebido|pix recebido|recarga cancelada|estorno|devolução|rendimento)\b/i
const SKIP_PATTERN   = /\b(saldo|total|extrato|anterior|disponível|movimentações)\b/i

export function parseMercadoPago(text: string): ParseResult {
  const lines  = text.split('\n').map(l => l.trim()).filter(Boolean)
  const period = detectPeriod(text)
  const year   = period ? parseInt(period.slice(0, 4)) : currentYear()

  const transactions = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (SKIP_PATTERN.test(line)) continue

    // Mercado Pago frequentemente separa data, descrição e valor em linhas consecutivas
    // Tenta detectar linha de data e capturar as próximas linhas
    let txDate: string | null = null

    const fullMatch = line.match(DATE_FULL)
    if (fullMatch) txDate = `${fullMatch[3]}-${fullMatch[2]}-${fullMatch[1]}`

    const shortMatch = !txDate && line.match(DATE_SHORT)
    if (shortMatch) txDate = `${year}-${shortMatch[2]}-${shortMatch[1]}`

    const textMatch = !txDate && line.match(DATE_TEXT)
    if (textMatch) {
      const month = parseMonthAbbr(textMatch[2])
      if (month) txDate = `${textMatch[3]}-${String(month).padStart(2, '0')}-${textMatch[1].padStart(2, '0')}`
    }

    if (txDate && i + 1 < lines.length) {
      const desc = lines[i + 1]
      if (CREDIT_PATTERN.test(desc) || SKIP_PATTERN.test(desc)) continue

      // Próxima linha com valor
      for (let j = i + 2; j <= Math.min(i + 3, lines.length - 1); j++) {
        const amtLine = lines[j]
        const amtMatch = amtLine.match(/^-?\s*R?\$?\s*(\d{1,3}(?:\.\d{3})*,\d{2})$/)
        if (amtMatch) {
          const amount = parseBRLAmount(amtMatch[1])
          if (amount && amount > 0 && !CREDIT_PATTERN.test(desc)) {
            transactions.push({ date: txDate, description: desc, amount })
          }
          break
        }
      }
      continue
    }

    // Formato inline: "DD/MM/YYYY  DESCRIÇÃO  VALOR"
    const inline = line.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(.+?)\s+(\d{1,3}(?:\.\d{3})*,\d{2})\s*$/)
    if (inline) {
      const [, day, month, yr, desc, amtStr] = inline
      if (CREDIT_PATTERN.test(desc)) continue
      const amount = parseBRLAmount(amtStr)
      if (amount && amount > 0) {
        transactions.push({ date: `${yr}-${month}-${day}`, description: desc.trim(), amount })
      }
    }
  }

  return { bank: 'Mercado Pago', period, transactions }
}
