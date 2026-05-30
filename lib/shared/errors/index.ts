export class AppError extends Error {
  readonly code: string
  readonly statusCode: number

  constructor(message: string, code: string, statusCode = 500) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.statusCode = statusCode
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR', 400)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 'FORBIDDEN', 403)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(
      id ? `${resource} ${id} not found` : `${resource} not found`,
      'NOT_FOUND',
      404
    )
  }
}

export class DatabaseError extends AppError {
  readonly rawCause: unknown

  constructor(message: string, cause?: unknown) {
    const detail = cause && typeof cause === 'object' && 'message' in cause
      ? ` — ${(cause as { message: string }).message}`
      : cause
        ? ` — ${String(cause)}`
        : ''
    super(`${message}${detail}`, 'DATABASE_ERROR', 500)
    this.rawCause = cause
  }
}

export class ExternalServiceError extends AppError {
  readonly service: string

  constructor(service: string, message: string, cause?: unknown) {
    super(message, 'EXTERNAL_SERVICE_ERROR', 502)
    this.service = service
    if (cause instanceof Error) this.cause = cause
  }
}

export function toHttpError(err: unknown): { status: number; message: string; code: string } {
  if (err instanceof AppError) {
    return { status: err.statusCode, message: err.message, code: err.code }
  }
  return { status: 500, message: 'Internal server error', code: 'INTERNAL_ERROR' }
}
