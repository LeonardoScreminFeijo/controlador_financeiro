const MONTH_MAP: Record<string, number> = {
  jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6,
  jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12,
}

/** Converte "1.234,56" ou "234,56" → centavos. Retorna null se não parsear. */
export function parseBRLAmount(raw: string): number | null {
  const clean = raw.replace(/[R$\s]/g, '').trim()

  // Formato brasileiro: 1.234,56
  const br = clean.match(/^(\d{1,3}(?:\.\d{3})*),(\d{2})$/)
  if (br) {
    const int = br[1].replace(/\./g, '')
    return Math.round(parseFloat(`${int}.${br[2]}`) * 100)
  }

  // Simples sem separador de milhar: 234,56
  const simple = clean.match(/^(\d+),(\d{2})$/)
  if (simple) {
    return Math.round(parseFloat(`${simple[1]}.${simple[2]}`) * 100)
  }

  return null
}

/** "Mai" → 5, "mai" → 5 */
export function parseMonthAbbr(abbr: string): number | null {
  return MONTH_MAP[abbr.toLowerCase().slice(0, 3)] ?? null
}

/** Tenta extrair "YYYY-MM" do texto completo do PDF. */
export function detectPeriod(text: string): string | null {
  // "Período: 08/04/2026 a 07/05/2026" → pega o mês/ano final
  const range = text.match(/[Pp]er[íi]odo[:\s]+\d{2}\/\d{2}\/(\d{4})\s+a\s+\d{2}\/(\d{2})\/(\d{4})/i)
  if (range) return `${range[3]}-${range[2].padStart(2, '0')}`

  // "Vencimento: 10/06/2026" → mês anterior = mês da fatura
  const venc = text.match(/[Vv]encimento[:\s]+\d{2}\/(\d{2})\/(\d{4})/)
  if (venc) {
    const month = parseInt(venc[1])
    const year  = parseInt(venc[2])
    const m = month === 1 ? 12 : month - 1
    const y = month === 1 ? year - 1 : year
    return `${y}-${String(m).padStart(2, '0')}`
  }

  // "05/2026" qualquer lugar no texto
  const my = text.match(/\b(0[1-9]|1[0-2])\/(\d{4})\b/)
  if (my) return `${my[2]}-${my[1]}`

  return null
}

export function currentYear(): number {
  return new Date().getFullYear()
}
