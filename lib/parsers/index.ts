import type { ParseResult } from './types'
import { parseNubank }        from './nubank'
import { parseItau }          from './itau'
import { parseBradesco }      from './bradesco'
import { parseInter }         from './inter'
import { parseBancoDoBrasil } from './bancodobrasil'
import { parseSantander }     from './santander'
import { parseMercadoPago }   from './mercadopago'

export type { ParseResult, RawTransaction } from './types'

type BankKey = 'nubank' | 'itau' | 'bradesco' | 'inter' | 'bb' | 'santander' | 'mercadopago'

function detectBank(text: string): BankKey | null {
  const lower = text.toLowerCase()
  if (lower.includes('nubank'))                                                               return 'nubank'
  if (lower.includes('itaú') || lower.includes('itau'))                                      return 'itau'
  if (lower.includes('bradesco'))                                                             return 'bradesco'
  if (lower.includes('banco inter') || lower.includes('inter s.a') || lower.includes('inter bank')) return 'inter'
  if (lower.includes('banco do brasil') || lower.includes('bb s.a'))                        return 'bb'
  if (lower.includes('santander'))                                                            return 'santander'
  if (lower.includes('mercado pago') || lower.includes('mercadopago'))                      return 'mercadopago'
  return null
}

export function parsePDFText(text: string): ParseResult {
  const bank = detectBank(text)
  switch (bank) {
    case 'nubank':      return parseNubank(text)
    case 'itau':        return parseItau(text)
    case 'bradesco':    return parseBradesco(text)
    case 'inter':       return parseInter(text)
    case 'bb':          return parseBancoDoBrasil(text)
    case 'santander':   return parseSantander(text)
    case 'mercadopago': return parseMercadoPago(text)
    default:            return parseNubank(text)  // melhor esforço: Nubank como fallback
  }
}
