export interface PdfImport {
  id:                string
  userId:            string
  filename:          string
  bank:              string
  period:            string | null  // "2026-05"
  transactionsCount: number
  fileUrl:           string | null
  importedAt:        string
}

export type CreatePdfImportData = Omit<PdfImport, 'id' | 'importedAt'>

export interface PdfImportRepository {
  create(data: CreatePdfImportData): Promise<PdfImport>
}
