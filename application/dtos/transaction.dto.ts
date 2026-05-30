import { z } from 'zod'

export const createTransactionSchema = z.object({
  amount:      z.number().positive().max(100_000_000),   // centavos, max R$1.000.000,00
  description: z.string().min(1).max(255).trim(),
  categoryId:  z.string().uuid().nullable().optional(),
  date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source:      z.enum(['manual', 'whatsapp', 'pdf_upload']),
  bank:        z.string().max(50).nullable().optional(),
  hash:        z.string().max(64).nullable().optional(),
})

export const updateTransactionSchema = z.object({
  amount:      z.number().positive().max(100_000_000).optional(),
  description: z.string().min(1).max(255).trim().optional(),
  categoryId:  z.string().uuid().nullable().optional(),
  date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

export const listTransactionsSchema = z.object({
  page:       z.coerce.number().int().positive().default(1),
  limit:      z.coerce.number().int().positive().max(100).default(20),
  month:      z.string().regex(/^\d{4}-\d{2}$/).optional(),
  categoryId: z.string().uuid().optional(),
  source:     z.enum(['manual', 'whatsapp', 'pdf_upload']).optional(),
})

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>
export type ListTransactionsInput  = z.infer<typeof listTransactionsSchema>
