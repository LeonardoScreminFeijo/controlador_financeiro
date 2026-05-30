import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

const createCategorySchema = z.object({
  name:     z.string().min(1).max(50).trim(),
  color:    z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon:     z.string().min(1).max(8),
  keywords: z.array(z.string().max(50)).default([]),
})

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const repo       = new SupabaseCategoryRepository(supabase)
    const categories = await repo.findAll()

    return NextResponse.json(categories)
  } catch (err) {
    logger.error('GET /api/categories failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })

    const body   = await request.json()
    const parsed = createCategorySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const repo = new SupabaseCategoryRepository(supabase)
    const cat  = await repo.create(parsed.data)

    return NextResponse.json(cat, { status: 201 })
  } catch (err) {
    logger.error('POST /api/categories failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}
