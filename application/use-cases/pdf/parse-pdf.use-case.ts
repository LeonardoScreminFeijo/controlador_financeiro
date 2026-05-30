// Importar da lib interna evita o código de teste que o index.js executa no load
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse: (buf: Buffer) => Promise<{ text: string }> = require('pdf-parse/lib/pdf-parse.js')
import crypto from 'crypto'
import { parsePDFText } from '@/lib/parsers'
import { categorizeBatch } from '@/lib/categorize'
import type { CategoryRepository } from '@/domain/repositories/category.repository'
import { logger } from '@/lib/shared/logger'
import { ExternalServiceError, ValidationError } from '@/lib/shared/errors'

export interface PreviewTransaction {
  hash:              string
  date:              string
  description:       string
  amount:            number  // centavos
  suggestedCategory: string
  categoryId:        string | null
}

export interface ParsePdfResult {
  bank:         string
  period:       string | null
  transactions: PreviewTransaction[]
}

function makeHash(date: string, description: string, amount: number): string {
  return crypto
    .createHash('sha256')
    .update(`${date}:${description.toLowerCase().trim()}:${amount}`)
    .digest('hex')
    .slice(0, 32)
}

export class ParsePdfUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  async execute(fileBuffer: Buffer, filename: string): Promise<ParsePdfResult> {
    const start = Date.now()

    let pdfData: { text: string }
    try {
      pdfData = await pdfParse(fileBuffer)
    } catch (err) {
      throw new ExternalServiceError('pdf-parse', 'Falha ao extrair texto do PDF', err)
    }

    if (!pdfData.text || pdfData.text.trim().length < 20) {
      throw new ValidationError('PDF sem texto extraível. Verifique se o arquivo não é baseado em imagem.')
    }

    const { bank, period, transactions: raw } = parsePDFText(pdfData.text)

    logger.info('PDF parseado', { filename, bank, period, rawCount: raw.length, durationMs: Date.now() - start })

    if (raw.length === 0) {
      return { bank, period, transactions: [] }
    }

    const categorized = await categorizeBatch(
      raw.map(t => ({ description: t.description, amount: t.amount }))
    )

    const allCategories = await this.categories.findAll()
    const categoryByName = new Map(allCategories.map(c => [c.name, c]))

    const preview: PreviewTransaction[] = raw.map((t, i) => {
      const cat = categoryByName.get(categorized[i].suggestedCategory)
      return {
        hash:              makeHash(t.date, t.description, t.amount),
        date:              t.date,
        description:       t.description,
        amount:            t.amount,
        suggestedCategory: categorized[i].suggestedCategory,
        categoryId:        cat?.id ?? null,
      }
    })

    logger.info('Preview gerado', { filename, bank, previewCount: preview.length, durationMs: Date.now() - start })

    return { bank, period, transactions: preview }
  }
}
