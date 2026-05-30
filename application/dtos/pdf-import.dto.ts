import { z } from 'zod'

export const confirmPdfImportSchema = z.object({
  filename: z.string().min(1).max(255),
  bank:     z.string().min(1).max(100),
  period:   z.string().regex(/^\d{4}-\d{2}$/).nullable().optional(),
  transactions: z
    .array(
      z.object({
        date:        z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().min(1).max(255),
        amount:      z.number().int().positive(),       // centavos
        categoryId:  z.string().uuid().nullable().optional(),
      })
    )
    .min(1)
    .max(500),
})

export type ConfirmPdfImportDto = z.infer<typeof confirmPdfImportSchema>
