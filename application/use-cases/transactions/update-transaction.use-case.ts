import type { TransactionRepository } from '@/domain/repositories/transaction.repository'
import type { CategoryRepository } from '@/domain/repositories/category.repository'
import type { Transaction } from '@/domain/entities/transaction'
import type { UpdateTransactionInput } from '@/application/dtos/transaction.dto'
import { TransactionNotFoundError, CategoryNotFoundError } from '@/domain/errors'
import { logger } from '@/lib/shared/logger'

export class UpdateTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly categories: CategoryRepository,
  ) {}

  async execute(id: string, userId: string, input: UpdateTransactionInput): Promise<Transaction> {
    const existing = await this.transactions.findById(id, userId)
    if (!existing) throw new TransactionNotFoundError(id)

    if (input.categoryId) {
      const category = await this.categories.findById(input.categoryId)
      if (!category) throw new CategoryNotFoundError(input.categoryId)
    }

    const updated = await this.transactions.update(id, userId, {
      amount:      input.amount      ?? existing.amount,
      description: input.description ?? existing.description,
      categoryId:  input.categoryId  !== undefined ? input.categoryId : existing.categoryId,
      date:        input.date        ?? existing.date,
    })

    logger.info('Transaction updated', { userId, transactionId: id })
    return updated
  }
}
