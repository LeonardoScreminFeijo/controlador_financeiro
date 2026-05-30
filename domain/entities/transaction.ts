export type TransactionSource = 'whatsapp' | 'pdf_upload' | 'manual'

export interface Transaction {
  id: string
  userId: string
  /** Valor em centavos (ex: R$ 10,50 → 1050) */
  amount: number
  description: string
  categoryId: string | null
  date: string        // ISO date: "2026-05-30"
  source: TransactionSource
  bank: string | null
  hash: string | null
  createdAt: string   // ISO datetime
}

export type CreateTransactionData = Omit<Transaction, 'id' | 'createdAt'>
export type UpdateTransactionData = Pick<Transaction, 'description' | 'categoryId' | 'date' | 'amount'>

/** Converte reais (float) para centavos (integer) */
export function toCents(reais: number): number {
  return Math.round(reais * 100)
}

/** Converte centavos (integer) para reais formatado */
export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}
