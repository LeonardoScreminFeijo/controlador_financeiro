export interface RawTransaction {
  date: string        // ISO "2026-05-30"
  description: string
  amount: number      // centavos, sempre positivo (despesa)
}

export interface ParseResult {
  bank: string
  period: string | null  // "2026-05"
  transactions: RawTransaction[]
}

export type BankParser = (text: string) => ParseResult
