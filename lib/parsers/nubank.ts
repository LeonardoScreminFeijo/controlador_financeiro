import type { ParseResult, RawTransaction } from './types'
import { parseBRLAmount, parseMonthAbbr, detectPeriod, currentYear } from './utils'

// ---------------------------------------------------------------------------
// Padrões compartilhados

// "10 Mai" ou "10 Maio" (fatura de cartão)
const DATE_SHORT = /^(\d{1,2})\s+(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\w*$/i
// "12 MAI 2026 ..." (extrato NuConta — data + descrição de seção na mesma linha)
const DATE_FULL  = /^(\d{1,2})\s+(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\w*\s+(\d{4})/i

const CREDIT_KEYWORDS = /\b(recebid|rendimento|depósito|estorno|devolução|reembolso)\b/i
const SKIP_LINES      = /^(subtotal|saldo|limite|anuidade|cashback|fatura|per[íi]odo|compras|lançamentos|internacional|nacional|parcela\s+\d|resumo|asseguramos|não nos|nu financeira|nu pagamentos|cnpj|tem alguma|caso a|extrato gerado|r\$\s+\d)/i
const AMOUNT_ONLY     = /^(\d{1,3}(?:\.\d{3})*,\d{2})$/

// ---------------------------------------------------------------------------
// NuConta (extrato de conta corrente)
// Formato: seções "Total de entradas" / "Total de saídas" delimitam créditos e débitos

function parseNuConta(text: string): RawTransaction[] {
  const lines        = text.split('\n').map(l => l.trim()).filter(Boolean)
  const transactions: RawTransaction[] = []

  let currentDate: string | null  = null
  let inSaidas                    = false   // só captura na seção de saídas
  let pendingDesc: string | null  = null

  function tryCapture(desc: string, amtStr: string, date: string) {
    if (!desc || CREDIT_KEYWORDS.test(desc) || SKIP_LINES.test(desc)) return
    const amount = parseBRLAmount(amtStr)
    if (amount && amount > 0) transactions.push({ date, description: desc, amount })
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Linha de data com seção: "12 MAI 2026 Total de entradas + 419,90"
    const fullDateMatch = line.match(DATE_FULL)
    if (fullDateMatch) {
      const day   = fullDateMatch[1].padStart(2, '0')
      const month = parseMonthAbbr(fullDateMatch[2])
      const year  = fullDateMatch[3]
      if (month) currentDate = `${year}-${String(month).padStart(2, '0')}-${day}`
      inSaidas      = /sa[íi]da/i.test(line)
      pendingDesc   = null
      continue
    }

    // Transição de seção: "Total de saídas" ou "Total de entradas"
    if (/^total\s+de\s+sa[íi]das/i.test(line)) { inSaidas = true;  pendingDesc = null; continue }
    if (/^total\s+de\s+entradas/i.test(line))   { inSaidas = false; pendingDesc = null; continue }

    if (!currentDate) continue
    if (!inSaidas)    continue
    if (SKIP_LINES.test(line)) { pendingDesc = null; continue }
    if (CREDIT_KEYWORDS.test(line)) { pendingDesc = null; continue }

    // Transação inline: "Pagamento de fatura 310,12"
    const inline = line.match(/^(.+?)\s{1,}(\d{1,3}(?:\.\d{3})*,\d{2})$/)
    if (inline) {
      tryCapture(inline[1].trim(), inline[2], currentDate)
      pendingDesc = null
      continue
    }

    // Valor sozinho na linha — pertence à descrição da linha anterior
    const amtOnly = line.match(AMOUNT_ONLY)
    if (amtOnly) {
      if (pendingDesc) tryCapture(pendingDesc, amtOnly[1], currentDate)
      pendingDesc = null
      continue
    }

    // Possível início de descrição multi-linha
    if (line.length > 3) pendingDesc = line
  }

  return transactions
}

// ---------------------------------------------------------------------------
// Fatura de cartão Nubank
// Formato: cabeçalho de data "DD MMM" seguido de linhas "DESCRIÇÃO   VALOR"

function parseNuFatura(text: string, year: number): RawTransaction[] {
  const lines        = text.split('\n').map(l => l.trim()).filter(Boolean)
  const transactions: RawTransaction[] = []

  let currentDay:   number | null = null
  let currentMonth: number | null = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    const dateMatch = line.match(DATE_SHORT)
    if (dateMatch) {
      currentDay   = parseInt(dateMatch[1])
      currentMonth = parseMonthAbbr(dateMatch[2])
      continue
    }

    if (!currentDay || !currentMonth) continue
    if (SKIP_LINES.test(line)) continue
    if (CREDIT_KEYWORDS.test(line)) continue

    const isoDate = `${year}-${String(currentMonth).padStart(2, '0')}-${String(currentDay).padStart(2, '0')}`

    // Formato inline: "iFood*PEDIDO                          39,90"
    const inline = line.match(/^(.+?)\s{2,}(\d{1,3}(?:\.\d{3})*,\d{2})$/)
    if (inline) {
      const desc   = inline[1].trim()
      const amount = parseBRLAmount(inline[2])
      if (amount && amount > 0 && !SKIP_LINES.test(desc)) {
        transactions.push({ date: isoDate, description: desc, amount })
      }
      continue
    }

    // Valor sozinho na linha seguinte à descrição
    const amtOnly = line.match(AMOUNT_ONLY)
    if (amtOnly && i > 0) {
      const prev = lines[i - 1].trim()
      if (!SKIP_LINES.test(prev) && !DATE_SHORT.test(prev) && !DATE_FULL.test(prev) && prev.length > 2) {
        const amount = parseBRLAmount(amtOnly[1])
        if (amount && amount > 0) {
          transactions.push({ date: isoDate, description: prev, amount })
        }
      }
    }
  }

  return transactions
}

// ---------------------------------------------------------------------------
// Entry point

function isNuConta(text: string): boolean {
  return /total\s+de\s+(entradas|sa[íi]das)/i.test(text) ||
         /movimenta[çc][oõ]es/i.test(text)
}

export function parseNubank(text: string): ParseResult {
  const period = detectPeriod(text)
  const year   = period ? parseInt(period.slice(0, 4)) : currentYear()

  const transactions = isNuConta(text)
    ? parseNuConta(text)
    : parseNuFatura(text, year)

  return { bank: 'Nubank', period, transactions }
}
