/**
 * Structured JSON logging utility with pino transport
 * Required fields: timestamp_utc, level, correlation_id, message
 * No PII (emails, passwords, tokens) in log lines
 */

import pino from 'pino';
import { randomUUID } from 'node:crypto';

export interface StructuredLog {
  timestamp_utc: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  correlation_id: string;
  message: string;
  [key: string]: unknown;
}

// Default log level based on environment
const logLevel = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

// Configure logger based on environment
const isProduction = process.env.NODE_ENV === 'production';
const transport = isProduction
  ? pino.transport({
      target: 'pino/file',
      options: { destination: process.env.LOG_FILE || 'webos.log' },
    })
  : pino.transport({
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'UTC',
        ignore: 'pid,hostname,timestamp_utc,module',
      },
    });

// Create base logger
const logger = pino(
  {
    level: logLevel,
    timestamp: () => `,"time":"${new Date().toISOString()}"`,
    formatters: {
      level: (label) => ({ level: label }),
    },
  },
  transport
);

// Sampling configuration for high-volume logs
const sampleRate = parseFloat(process.env.LOG_SAMPLE_RATE || '1.0');
const shouldSample = () => Math.random() < sampleRate;

// External service transport configuration
function configureExternalTransport() {
  if (!process.env.LOG_TRANSPORT) return null;

  switch (process.env.LOG_TRANSPORT.toLowerCase()) {
    case 'datadog':
      return {
        type: 'datadog',
        apiKey: process.env.DATADOG_API_KEY,
        service: 'webos',
        host: process.env.HOSTNAME || 'localhost',
      };
    case 'elk':
      return {
        type: 'elk',
        host: process.env.ELK_HOST || 'localhost',
        port: parseInt(process.env.ELK_PORT || '9200'),
        index: 'webos-logs',
      };
    case 'cloudwatch':
      return {
        type: 'cloudwatch',
        logGroupName: '/webos',
        region: process.env.AWS_REGION || 'us-east-1',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      };
    default:
      return null;
  }
}

// Configure external transport if needed
const externalTransport = configureExternalTransport();

export function createLogger(module: string) {
  return {
    info(log: Omit<StructuredLog, 'level'> & { level?: 'info' }) {
      if (isProduction && externalTransport) {
        // TODO: Implement external transport logic
        logger.info({ ...log, module, timestamp_utc: new Date().toISOString() });
      } else {
        logger.info({ ...log, module, timestamp_utc: new Date().toISOString() });
      }
    },
    warn(log: Omit<StructuredLog, 'level'> & { level?: 'warn' }) {
      if (isProduction && externalTransport) {
        logger.warn({ ...log, module, timestamp_utc: new Date().toISOString() });
      } else {
        logger.warn({ ...log, module, timestamp_utc: new Date().toISOString() });
      }
    },
    error(log: Omit<StructuredLog, 'level'> & { level?: 'error' }) {
      if (isProduction && externalTransport) {
        logger.error({ ...log, module, timestamp_utc: new Date().toISOString() });
      } else {
        logger.error({ ...log, module, timestamp_utc: new Date().toISOString() });
      }
    },
    debug(log: Omit<StructuredLog, 'level'> & { level?: 'debug' }) {
      if (logLevel === 'debug' && shouldSample()) {
        logger.debug({ ...log, module, timestamp_utc: new Date().toISOString() });
      }
    },
  };
}

// Utility for creating correlation ID
export function generateCorrelationId(): string {
  return randomUUID();
}

// Enhanced logger with sampling for high-volume logs
export function createSampledLogger(module: string, rate: number = sampleRate) {
  return {
    ...createLogger(module),
    info: (log: Omit<StructuredLog, 'level'> & { level?: 'info' }) => {
      if (shouldSample()) {
        createLogger(module).info(log);
      }
    },
    warn: (log: Omit<StructuredLog, 'level'> & { level?: 'warn' }) => {
      if (shouldSample()) {
        createLogger(module).warn(log);
      }
    },
  };
}
