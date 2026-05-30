import type { TransactionRepository } from '@/domain/repositories/transaction.repository'
import { TransactionNotFoundError } from '@/domain/errors'
import { logger } from '@/lib/shared/logger'

export class DeleteTransactionUseCase {
  constructor(private readonly transactions: TransactionRepository) {}

  async execute(id: string, userId: string): Promise<void> {
    const existing = await this.transactions.findById(id, userId)
    if (!existing) throw new TransactionNotFoundError(id)

    await this.transactions.delete(id, userId)
    logger.info('Transaction deleted', { userId, transactionId: id })
  }
}
