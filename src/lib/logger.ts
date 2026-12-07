/**
 * Structured logger for CERT SecurityAI Lab.
 *
 * - 개발: console (pretty)
 * - 프로덕션: JSON 한 줄 출력 (로그 수집기/모니터링 연동 용이)
 * - Sentry가 설정된 경우 에러 레벨에서 Sentry.captureException 호출
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

const isProd = process.env.NODE_ENV === 'production';

function format(level: LogLevel, message: string, context?: LogContext): string {
  if (!isProd) {
    const prefix = `[${level.toUpperCase()}]`;
    return context ? `${prefix} ${message} ${JSON.stringify(context)}` : `${prefix} ${message}`;
  }
  return JSON.stringify({
    level,
    message,
    timestamp: new Date().toISOString(),
    ...context,
  });
}

type SentryLike = {
  captureException: (error: unknown, context?: { extra?: LogContext }) => void;
  captureMessage: (message: string, context?: { level?: string; extra?: LogContext }) => void;
};

function sendToSentry(level: LogLevel, message: string, context?: LogContext, error?: Error) {
  if (level !== 'error') return;
  try {
    // Sentry가 설정된 경우에만 호출 (optional dependency)
    const Sentry = (global as typeof globalThis & { __sentry__?: SentryLike }).__sentry__;
    if (Sentry && typeof Sentry.captureException === 'function') {
      if (error) Sentry.captureException(error, { extra: context });
      else Sentry.captureMessage(message, { level: 'error', extra: context });
    }
  } catch {
    // Sentry 미설정 시 무시
  }
}

export const logger = {
  debug(message: string, context?: LogContext) {
    if (!isProd) console.debug(format('debug', message, context));
  },
  info(message: string, context?: LogContext) {
    console.info(format('info', message, context));
  },
  warn(message: string, context?: LogContext) {
    console.warn(format('warn', message, context));
  },
  error(message: string, error?: Error, context?: LogContext) {
    console.error(format('error', message, context));
    if (error) console.error(error);
    sendToSentry('error', message, context, error);
  },
};

export default logger;
