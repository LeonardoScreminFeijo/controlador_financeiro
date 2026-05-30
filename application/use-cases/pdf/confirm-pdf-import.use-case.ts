import crypto from 'crypto'
import type { TransactionRepository } from '@/domain/repositories/transaction.repository'
import type { PdfImportRepository } from '@/domain/repositories/pdf-import.repository'
import type { ConfirmPdfImportDto } from '@/application/dtos/pdf-import.dto'
import { logger } from '@/lib/shared/logger'

export interface ConfirmResult {
  saved:      number
  duplicates: number
  importId:   string
}

function makeHash(date: string, description: string, amount: number): string {
  return crypto
    .createHash('sha256')
    .update(`${date}:${description.toLowerCase().trim()}:${amount}`)
    .digest('hex')
    .slice(0, 32)
}

export class ConfirmPdfImportUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly pdfImports: PdfImportRepository,
  ) {}

  async execute(userId: string, input: ConfirmPdfImportDto): Promise<ConfirmResult> {
    const start = Date.now()
    let saved = 0
    let duplicates = 0

    const importRecord = await this.pdfImports.create({
      userId,
      filename:          input.filename,
      bank:              input.bank,
      period:            input.period ?? null,
      transactionsCount: input.transactions.length,
      fileUrl:           null,
    })

    for (const tx of input.transactions) {
      const hash   = makeHash(tx.date, tx.description, tx.amount)
      const exists = await this.transactions.existsByHash(hash)

      if (exists) {
        duplicates++
        continue
      }

      await this.transactions.create({
        userId,
        amount:      tx.amount,
        description: tx.description,
        categoryId:  tx.categoryId ?? null,
        date:        tx.date,
        source:      'pdf_upload',
        bank:        input.bank,
        hash,
      })

      saved++
    }

    logger.info('Importação PDF confirmada', {
      userId,
      importId:   importRecord.id,
      filename:   input.filename,
      bank:       input.bank,
      saved,
      duplicates,
      durationMs: Date.now() - start,
    })

    return { saved, duplicates, importId: importRecord.id }
  }
}
