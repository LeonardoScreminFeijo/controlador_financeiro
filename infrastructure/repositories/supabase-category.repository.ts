import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/types'
import type { Category, CreateCategoryData, UpdateCategoryData } from '@/domain/entities/category'
import type { CategoryRepository } from '@/domain/repositories/category.repository'
import { DatabaseError } from '@/lib/shared/errors'
import { CategoryNotFoundError } from '@/domain/errors'

type Row    = Database['public']['Tables']['categories']['Row']
type Insert = Database['public']['Tables']['categories']['Insert']
type Update = Database['public']['Tables']['categories']['Update']

function toEntity(row: Row): Category {
  return {
    id:       row.id,
    name:     row.name,
    color:    row.color,
    icon:     row.icon,
    keywords: row.keywords,
  }
}

export class SupabaseCategoryRepository implements CategoryRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async findAll(): Promise<Category[]> {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .order('name')

    if (error) throw new DatabaseError('Failed to fetch categories', error)
    return (data ?? []).map(toEntity)
  }

  async findById(id: string): Promise<Category | null> {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error) throw new DatabaseError('Failed to fetch category', error)
    return data ? toEntity(data) : null
  }

  async create(input: CreateCategoryData): Promise<Category> {
    const insertData: Insert = {
      name:     input.name,
      color:    input.color,
      icon:     input.icon,
      keywords: input.keywords,
    }
    const { data, error } = await this.db
      .from('categories')
      .insert(insertData)
      .select()
      .single()

    if (error) throw new DatabaseError('Failed to create category', error)
    return toEntity(data)
  }

  async update(id: string, input: UpdateCategoryData): Promise<Category> {
    const updateData: Update = {
      ...(input.name     !== undefined && { name:     input.name }),
      ...(input.color    !== undefined && { color:    input.color }),
      ...(input.icon     !== undefined && { icon:     input.icon }),
      ...(input.keywords !== undefined && { keywords: input.keywords }),
    }
    const { data, error } = await this.db
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw new DatabaseError('Failed to update category', error)
    if (!data) throw new CategoryNotFoundError(id)
    return toEntity(data)
  }

  async delete(id: string): Promise<void> {
    const { error, count } = await this.db
      .from('categories')
      .delete({ count: 'exact' })
      .eq('id', id)

    if (error) throw new DatabaseError('Failed to delete category', error)
    if (count === 0) throw new CategoryNotFoundError(id)
  }

  async findByKeyword(keyword: string): Promise<Category | null> {
    const { data, error } = await this.db
      .from('categories')
      .select('*')
      .contains('keywords', [keyword.toLowerCase()])
      .limit(1)
      .maybeSingle()

    if (error) throw new DatabaseError('Failed to find category by keyword', error)
    return data ? toEntity(data) : null
  }
}
