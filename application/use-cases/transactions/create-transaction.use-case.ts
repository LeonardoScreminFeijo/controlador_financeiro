import type { TransactionRepository } from '@/domain/repositories/transaction.repository'
import type { CategoryRepository } from '@/domain/repositories/category.repository'
import type { Transaction } from '@/domain/entities/transaction'
import type { CreateTransactionInput } from '@/application/dtos/transaction.dto'
import { CategoryNotFoundError, DuplicateTransactionError } from '@/domain/errors'
import { logger } from '@/lib/shared/logger'

export class CreateTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly categories: CategoryRepository,
  ) {}

  async execute(userId: string, input: CreateTransactionInput): Promise<Transaction> {
    if (input.categoryId) {
      const category = await this.categories.findById(input.categoryId)
      if (!category) throw new CategoryNotFoundError(input.categoryId)
    }

    if (input.hash) {
      const exists = await this.transactions.existsByHash(input.hash)
      if (exists) throw new DuplicateTransactionError(input.hash)
    }

    const transaction = await this.transactions.create({
      userId,
      amount:      input.amount,
      description: input.description.trim(),
      categoryId:  input.categoryId ?? null,
      date:        input.date,
      source:      input.source,
      bank:        input.bank ?? null,
      hash:        input.hash ?? null,
    })

    logger.info('Transaction created', { userId, transactionId: transaction.id, amount: transaction.amount })
    return transaction
  }
}
