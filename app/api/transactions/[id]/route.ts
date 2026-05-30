import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SupabaseTransactionRepository } from '@/infrastructure/repositories/supabase-transaction.repository'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { UpdateTransactionUseCase } from '@/application/use-cases/transactions/update-transaction.use-case'
import { DeleteTransactionUseCase } from '@/application/use-cases/transactions/delete-transaction.use-case'
import { updateTransactionSchema } from '@/application/dtos/transaction.dto'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

type Params = { params: Promise<{ id: string }> }

async function getAuthenticatedUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const user = await getAuthenticatedUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const body   = await request.json()
    const parsed = updateTransactionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const txRepo  = new SupabaseTransactionRepository(supabase)
    const catRepo = new SupabaseCategoryRepository(supabase)
    const useCase = new UpdateTransactionUseCase(txRepo, catRepo)
    const tx      = await useCase.execute(id, user.id, parsed.data)

    return NextResponse.json(tx)
  } catch (err) {
    logger.error('PATCH /api/transactions/[id] failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const user = await getAuthenticatedUser(supabase)
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const txRepo  = new SupabaseTransactionRepository(supabase)
    const useCase = new DeleteTransactionUseCase(txRepo)
    await useCase.execute(id, user.id)

    return new NextResponse(null, { status: 204 })
  } catch (err) {
    logger.error('DELETE /api/transactions/[id] failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}
