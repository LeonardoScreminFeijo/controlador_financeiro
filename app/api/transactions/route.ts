import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SupabaseTransactionRepository } from '@/infrastructure/repositories/supabase-transaction.repository'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { ListTransactionsUseCase } from '@/application/use-cases/transactions/list-transactions.use-case'
import { CreateTransactionUseCase } from '@/application/use-cases/transactions/create-transaction.use-case'
import { listTransactionsSchema, createTransactionSchema } from '@/application/dtos/transaction.dto'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

async function getAuthenticatedUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await getAuthenticatedUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const { searchParams } = request.nextUrl
    const parsed = listTransactionsSchema.safeParse({
      page:       searchParams.get('page')       ?? undefined,
      limit:      searchParams.get('limit')      ?? undefined,
      month:      searchParams.get('month')      ?? undefined,
      categoryId: searchParams.get('categoryId') ?? undefined,
      source:     searchParams.get('source')     ?? undefined,
    })

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { page, limit, month, categoryId, source } = parsed.data
    const repo    = new SupabaseTransactionRepository(supabase)
    const useCase = new ListTransactionsUseCase(repo)
    const result  = await useCase.execute(user.id, { page, limit }, { month, categoryId, source })

    return NextResponse.json(result)
  } catch (err) {
    logger.error('GET /api/transactions failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const user = await getAuthenticatedUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const body   = await request.json()
    const parsed = createTransactionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const txRepo  = new SupabaseTransactionRepository(supabase)
    const catRepo = new SupabaseCategoryRepository(supabase)
    const useCase = new CreateTransactionUseCase(txRepo, catRepo)
    const tx      = await useCase.execute(user.id, parsed.data)

    return NextResponse.json(tx, { status: 201 })
  } catch (err) {
    logger.error('POST /api/transactions failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}
