/**
 * Structured JSON logging utility
 * Required fields: timestamp_utc, level, correlation_id, message
 * No PII (emails, passwords, tokens) in log lines
 */

export interface StructuredLog {
  timestamp_utc: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  correlation_id: string;
  message: string;
  [key: string]: unknown;
}

export function createLogger(module: string) {
  return {
    info(log: Omit<StructuredLog, 'level'> & { level?: 'info' }) {
      console.log(JSON.stringify({ ...log, level: 'info', module }));
    },
    warn(log: Omit<StructuredLog, 'level'> & { level?: 'warn' }) {
      console.warn(JSON.stringify({ ...log, level: 'warn', module }));
    },
    error(log: Omit<StructuredLog, 'level'> & { level?: 'error' }) {
      console.error(JSON.stringify({ ...log, level: 'error', module }));
    },
    debug(log: Omit<StructuredLog, 'level'> & { level?: 'debug' }) {
      if (process.env.DEBUG) {
        console.debug(JSON.stringify({ ...log, level: 'debug', module }));
      }
    },
  };
}
