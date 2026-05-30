import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { toHttpError } from '@/lib/shared/errors'
import { logger } from '@/lib/shared/logger'

const updateCategorySchema = z.object({
  name:     z.string().min(1).max(50).trim().optional(),
  color:    z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon:     z.string().min(1).max(8).optional(),
  keywords: z.array(z.string().max(50)).optional(),
})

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
    const parsed = updateCategorySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const repo = new SupabaseCategoryRepository(supabase)
    const cat  = await repo.update(id, parsed.data)

    return NextResponse.json(cat)
  } catch (err) {
    logger.error('PATCH /api/categories/[id] failed', { error: String(err) })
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

    const repo = new SupabaseCategoryRepository(supabase)
    await repo.delete(id)

    return new NextResponse(null, { status: 204 })
  } catch (err) {
    logger.error('DELETE /api/categories/[id] failed', { error: String(err) })
    const { status, message, code } = toHttpError(err)
    return NextResponse.json({ error: message, code }, { status })
  }
}
