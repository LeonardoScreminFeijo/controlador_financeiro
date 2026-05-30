import type { Transaction, CreateTransactionData, UpdateTransactionData, TransactionSource } from '@/domain/entities/transaction'
import type { PaginatedResult, PaginationParams } from '@/lib/shared/pagination/types'

export interface TransactionFilters {
  month?: string    // "2026-05"
  categoryId?: string
  source?: TransactionSource
}

export interface TransactionRepository {
  findById(id: string, userId: string): Promise<Transaction | null>
  findAll(userId: string, params: PaginationParams, filters?: TransactionFilters): Promise<PaginatedResult<Transaction>>
  create(data: CreateTransactionData): Promise<Transaction>
  update(id: string, userId: string, data: UpdateTransactionData): Promise<Transaction>
  delete(id: string, userId: string): Promise<void>
  existsByHash(hash: string): Promise<boolean>
  sumByCategory(userId: string, month: string): Promise<Array<{ categoryId: string | null; total: number }>>
  sumByMonth(userId: string, year: number): Promise<Array<{ month: string; total: number }>>
}
