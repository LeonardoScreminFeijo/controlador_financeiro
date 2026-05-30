import type { TransactionRepository, TransactionFilters } from '@/domain/repositories/transaction.repository'
import type { PaginationParams, PaginatedResult } from '@/lib/shared/pagination/types'
import type { Transaction } from '@/domain/entities/transaction'

export class ListTransactionsUseCase {
  constructor(private readonly transactions: TransactionRepository) {}

  async execute(
    userId: string,
    params: PaginationParams,
    filters?: TransactionFilters
  ): Promise<PaginatedResult<Transaction>> {
    return this.transactions.findAll(userId, params, filters)
  }
}
