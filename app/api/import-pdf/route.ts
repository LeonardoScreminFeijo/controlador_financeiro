import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { SupabaseTransactionRepository } from '@/infrastructure/repositories/supabase-transaction.repository'
import { SupabasePdfImportRepository } from '@/infrastructure/repositories/supabase-pdf-import.repository'
import { ParsePdfUseCase } from '@/application/use-cases/pdf/parse-pdf.use-case'
import { ConfirmPdfImportUseCase } from '@/application/use-cases/pdf/confirm-pdf-import.use-case'
import { confirmPdfImportSchema } from '@/application/dtos/pdf-import.dto'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

export const dynamic = 'force-dynamic'

const MAX_FILE_BYTES = 10 * 1024 * 1024  // 10 MB

async function getUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

/** POST /api/import-pdf — parse PDF, retorna preview sem salvar no banco */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user     = await getUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const formData = await request.formData()
    const file     = formData.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Nenhum arquivo PDF enviado', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'O arquivo deve ser um PDF', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'Arquivo excede o limite de 10 MB', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    const buffer  = Buffer.from(await file.arrayBuffer())
    const catRepo = new SupabaseCategoryRepository(supabase)
    const useCase = new ParsePdfUseCase(catRepo)
    const result  = await useCase.execute(buffer, file.name)

    return NextResponse.json({ filename: file.name, ...result })
  } catch (err) {
    logger.error('POST /api/import-pdf falhou', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}

/** PUT /api/import-pdf — confirma e salva as transações do preview */
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user     = await getUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const body   = await request.json()
    const parsed = confirmPdfImportSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validação falhou', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const txRepo     = new SupabaseTransactionRepository(supabase)
    const importRepo = new SupabasePdfImportRepository(supabase)
    const useCase    = new ConfirmPdfImportUseCase(txRepo, importRepo)
    const result     = await useCase.execute(user.id, parsed.data)

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    logger.error('PUT /api/import-pdf falhou', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}
