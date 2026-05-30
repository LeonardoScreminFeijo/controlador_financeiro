import { NotFoundError, ValidationError } from '@/lib/shared/errors'

export class TransactionNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Transaction', id)
  }
}

export class CategoryNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Category', id)
  }
}

export class DuplicateTransactionError extends ValidationError {
  constructor(hash: string) {
    super(`Transaction with hash ${hash} already exists`)
  }
}

export class InvalidAmountError extends ValidationError {
  constructor(amount: number) {
    super(`Invalid transaction amount: ${amount}. Must be a positive number.`)
  }
}
