import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SupabaseTransactionRepository } from '@/infrastructure/repositories/supabase-transaction.repository'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const { searchParams } = request.nextUrl
    const month = searchParams.get('month') ?? new Date().toISOString().slice(0, 7)
    const year  = parseInt(month.slice(0, 4))

    const txRepo  = new SupabaseTransactionRepository(supabase)
    const catRepo = new SupabaseCategoryRepository(supabase)

    const [byCategory, byMonth, categories] = await Promise.all([
      txRepo.sumByCategory(user.id, month),
      txRepo.sumByMonth(user.id, year),
      catRepo.findAll(),
    ])

    const categoryMap = Object.fromEntries(categories.map(c => [c.id, c]))

    const byCategoryWithMeta = byCategory.map(({ categoryId, total }) => ({
      categoryId,
      total,
      name:  categoryId ? (categoryMap[categoryId]?.name  ?? 'Outros') : 'Sem categoria',
      color: categoryId ? (categoryMap[categoryId]?.color ?? '#9E9E9E') : '#9E9E9E',
      icon:  categoryId ? (categoryMap[categoryId]?.icon  ?? '💳')     : '💳',
    }))

    const totalMonth = byCategory.reduce((acc, r) => acc + r.total, 0)

    return NextResponse.json({
      month,
      totalMonth,
      byCategory: byCategoryWithMeta,
      byMonth,
    })
  } catch (err) {
    const cause = err instanceof Error ? err.cause : undefined
    logger.error('GET /api/dashboard failed', {
      error:   String(err),
      message: err instanceof Error ? err.message : String(err),
      cause:   String(cause),
    })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code, detail: String(err) }, { status })
  }
}
