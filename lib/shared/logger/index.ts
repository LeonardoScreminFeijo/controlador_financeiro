type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  [key: string]: unknown
}

function log(level: LogLevel, message: string, context?: Record<string, unknown>) {
  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...context,
  }

  if (process.env.NODE_ENV === 'production') {
    // Em produção: JSON estruturado (capturado pelo Vercel Logs)
    console[level === 'debug' ? 'log' : level](JSON.stringify(entry))
  } else {
    // Em desenvolvimento: legível no terminal
    const ctx = context ? ` ${JSON.stringify(context)}` : ''
    console[level === 'debug' ? 'log' : level](`[${level.toUpperCase()}] ${message}${ctx}`)
  }
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => log('debug', message, context),
  info:  (message: string, context?: Record<string, unknown>) => log('info',  message, context),
  warn:  (message: string, context?: Record<string, unknown>) => log('warn',  message, context),
  error: (message: string, context?: Record<string, unknown>) => log('error', message, context),
}
