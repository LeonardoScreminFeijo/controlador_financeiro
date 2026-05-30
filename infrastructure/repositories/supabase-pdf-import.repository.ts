import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/types'
import type { PdfImport, CreatePdfImportData, PdfImportRepository } from '@/domain/repositories/pdf-import.repository'
import { DatabaseError } from '@/lib/shared/errors'

type Row    = Database['public']['Tables']['pdf_imports']['Row']

function toEntity(row: Row): PdfImport {
  return {
    id:                row.id,
    userId:            row.user_id,
    filename:          row.filename,
    bank:              row.bank,
    period:            row.period,
    transactionsCount: row.transactions_count,
    fileUrl:           row.file_url,
    importedAt:        row.imported_at,
  }
}

export class SupabasePdfImportRepository implements PdfImportRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async create(data: CreatePdfImportData): Promise<PdfImport> {
    const { data: row, error } = await this.db
      .from('pdf_imports')
      .insert({
        user_id:            data.userId,
        filename:           data.filename,
        bank:               data.bank,
        period:             data.period,
        transactions_count: data.transactionsCount,
        file_url:           data.fileUrl,
      })
      .select()
      .single()

    if (error) throw new DatabaseError('Failed to create PDF import record', error)
    return toEntity(row)
  }
}
