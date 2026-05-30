import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/types'
import type { Transaction, CreateTransactionData, UpdateTransactionData } from '@/domain/entities/transaction'
import type { TransactionRepository, TransactionFilters } from '@/domain/repositories/transaction.repository'
import type { PaginationParams, PaginatedResult } from '@/lib/shared/pagination/types'
import { toPaginatedResult } from '@/lib/shared/pagination/types'
import { DatabaseError } from '@/lib/shared/errors'
import { TransactionNotFoundError } from '@/domain/errors'

type Row    = Database['public']['Tables']['transactions']['Row']
type Insert = Database['public']['Tables']['transactions']['Insert']
type Update = Database['public']['Tables']['transactions']['Update']

function toEntity(row: Row): Transaction {
  return {
    id:          row.id,
    userId:      row.user_id,
    amount:      row.amount,
    description: row.description,
    categoryId:  row.category_id,
    date:        row.date,
    source:      row.source as Transaction['source'],
    bank:        row.bank,
    hash:        row.hash,
    createdAt:   row.created_at,
  }
}

export class SupabaseTransactionRepository implements TransactionRepository {
  constructor(private readonly db: SupabaseClient<Database>) {}

  async findById(id: string, userId: string): Promise<Transaction | null> {
    const { data, error } = await this.db
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw new DatabaseError('Failed to fetch transaction', error)
    return data ? toEntity(data) : null
  }

  async findAll(
    userId: string,
    { page, limit }: PaginationParams,
    filters?: TransactionFilters
  ): Promise<PaginatedResult<Transaction>> {
    const offset = (page - 1) * limit

    let query = this.db
      .from('transactions')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (filters?.month) {
      const [year, month] = filters.month.split('-')
      const from    = `${year}-${month}-01`
      const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate()
      const to      = `${year}-${month}-${String(lastDay).padStart(2, '0')}`
      query = query.gte('date', from).lte('date', to)
    }

    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId)
    }

    if (filters?.source) {
      query = query.eq('source', filters.source)
    }

    const { data, count, error } = await query

    if (error) throw new DatabaseError('Failed to fetch transactions', error)

    return toPaginatedResult(
      (data ?? []).map(toEntity),
      count ?? 0,
      { page, limit }
    )
  }

  async create(input: CreateTransactionData): Promise<Transaction> {
    const insertData: Insert = {
      user_id:     input.userId,
      amount:      input.amount,
      description: input.description,
      category_id: input.categoryId,
      date:        input.date,
      source:      input.source,
      bank:        input.bank,
      hash:        input.hash,
    }
    const { data, error } = await this.db
      .from('transactions')
      .insert(insertData)
      .select()
      .single()

    if (error) throw new DatabaseError('Failed to create transaction', error)
    return toEntity(data)
  }

  async update(id: string, userId: string, input: UpdateTransactionData): Promise<Transaction> {
    const updateData: Update = {
      amount:      input.amount,
      description: input.description,
      category_id: input.categoryId,
      date:        input.date,
    }
    const { data, error } = await this.db
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw new DatabaseError('Failed to update transaction', error)
    if (!data) throw new TransactionNotFoundError(id)
    return toEntity(data)
  }

  async delete(id: string, userId: string): Promise<void> {
    const { error, count } = await this.db
      .from('transactions')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw new DatabaseError('Failed to delete transaction', error)
    if (count === 0) throw new TransactionNotFoundError(id)
  }

  async existsByHash(hash: string): Promise<boolean> {
    const { count, error } = await this.db
      .from('transactions')
      .select('id', { count: 'exact', head: true })
      .eq('hash', hash)

    if (error) throw new DatabaseError('Failed to check hash', error)
    return (count ?? 0) > 0
  }

  async sumByCategory(
    userId: string,
    month: string
  ): Promise<Array<{ categoryId: string | null; total: number }>> {
    const [year, mon] = month.split('-')
    const from = `${year}-${mon}-01`
    const lastDay = new Date(parseInt(year), parseInt(mon), 0).getDate()
    const to   = `${year}-${mon}-${String(lastDay).padStart(2, '0')}`

    const { data, error } = await this.db
      .from('transactions')
      .select('category_id, amount')
      .eq('user_id', userId)
      .gte('date', from)
      .lte('date', to)

    if (error) throw new DatabaseError('Failed to sum by category', error)

    const map = new Map<string | null, number>()
    for (const row of data ?? []) {
      const key = row.category_id
      map.set(key, (map.get(key) ?? 0) + row.amount)
    }

    return Array.from(map.entries()).map(([categoryId, total]) => ({ categoryId, total }))
  }

  async sumByMonth(
    userId: string,
    year: number
  ): Promise<Array<{ month: string; total: number }>> {
    const from = `${year}-01-01`
    const to   = `${year}-12-31`

    const { data, error } = await this.db
      .from('transactions')
      .select('date, amount')
      .eq('user_id', userId)
      .gte('date', from)
      .lte('date', to)

    if (error) throw new DatabaseError('Failed to sum by month', error)

    const map = new Map<string, number>()
    for (const row of data ?? []) {
      const month = row.date.slice(0, 7) // "2026-05"
      map.set(month, (map.get(month) ?? 0) + row.amount)
    }

    return Array.from(map.entries())
      .map(([month, total]) => ({ month, total }))
      .sort((a, b) => a.month.localeCompare(b.month))
  }
}
