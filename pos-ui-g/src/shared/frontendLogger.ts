type HostTransport = {
  postMessage: (message: unknown) => void;
};

type ChromeWebView = {
  chrome?: {
    webview?: HostTransport;
  };
};

export type FrontendLogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error';

export type FrontendDiagnosticProperties = Record<string, string | number | boolean | null | undefined>;

export type FrontendDiagnosticEnvelope = {
  schemaVersion: 1;
  type: 'diagnostic';
  level: FrontendLogLevel;
  eventName: string;
  source: string;
  message: string;
  properties?: Record<string, string>;
};

const MAX_EVENT_NAME = 128;
const MAX_SOURCE = 128;
const MAX_MESSAGE = 4096;
const MAX_PROPERTIES = 32;
const MAX_PROPERTY_KEY = 64;
const MAX_PROPERTY_VALUE = 1024;

const DENIED_KEY_FRAGMENTS = [
  'password',
  'passwd',
  'pin',
  'token',
  'authorization',
  'cookie',
  'privatekey',
  'private_key',
  'cardnumber',
  'card_number',
  'track',
  'cvv',
  'cvc',
  'payment',
  'secret',
  'credential',
] as const;

function getHostTransport(): HostTransport | null {
  const chrome = (globalThis as ChromeWebView).chrome;
  const webview = chrome?.webview;
  if (!webview || typeof webview.postMessage !== 'function') {
    return null;
  }
  return webview;
}

function bound(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max);
}

function sanitizeText(value: string): string {
  return bound(value.replace(/(https?:\/\/[^\s?#]+)\?[^\s]*/gi, '$1'), MAX_MESSAGE);
}

function isDeniedKey(key: string): boolean {
  const normalized = key.replace(/[-_]/g, '').toLowerCase();
  return DENIED_KEY_FRAGMENTS.some((fragment) => normalized.includes(fragment));
}

function sanitizeProperties(
  properties: FrontendDiagnosticProperties | undefined,
): Record<string, string> | undefined {
  if (!properties) {
    return undefined;
  }

  const entries = Object.entries(properties).slice(0, MAX_PROPERTIES);
  const result: Record<string, string> = {};
  for (const [key, raw] of entries) {
    if (!key || key.length > MAX_PROPERTY_KEY) {
      continue;
    }
    if (isDeniedKey(key)) {
      result[key] = '[REDACTED]';
      continue;
    }
    if (raw === null || raw === undefined) {
      result[key] = '';
      continue;
    }
    result[key] = bound(sanitizeText(String(raw)), MAX_PROPERTY_VALUE);
  }
  return result;
}

function buildEnvelope(
  level: FrontendLogLevel,
  eventName: string,
  message: string,
  source: string,
  properties?: FrontendDiagnosticProperties,
): FrontendDiagnosticEnvelope {
  return {
    schemaVersion: 1,
    type: 'diagnostic',
    level,
    eventName: bound(eventName.trim(), MAX_EVENT_NAME) || 'react.event',
    source: bound(source.trim(), MAX_SOURCE) || 'react',
    message: sanitizeText(message.trim() || level),
    properties: sanitizeProperties(properties),
  };
}

function emit(
  level: FrontendLogLevel,
  eventName: string,
  message: string,
  source = 'react',
  properties?: FrontendDiagnosticProperties,
): void {
  try {
    const transport = getHostTransport();
    if (!transport) {
      return;
    }
    const envelope = buildEnvelope(level, eventName, message, source, properties);
    transport.postMessage(JSON.stringify(envelope));
  } catch {
    // Host transport must never break POS UI.
  }
}

export function describeUnknown(value: unknown): string {
  if (value instanceof Error) {
    return bound(`${value.name}: ${value.message}`, MAX_MESSAGE);
  }
  if (typeof value === 'string') {
    return sanitizeText(value);
  }
  if (value === null) {
    return 'null';
  }
  return bound(`type:${typeof value}`, 64);
}

export function safeErrorStack(error: unknown): string | undefined {
  if (!(error instanceof Error) || !error.stack) {
    return undefined;
  }
  return bound(sanitizeText(error.stack), MAX_PROPERTY_VALUE);
}

export const frontendLogger = {
  trace: (eventName: string, message: string, source?: string, properties?: FrontendDiagnosticProperties) =>
    emit('trace', eventName, message, source, properties),
  debug: (eventName: string, message: string, source?: string, properties?: FrontendDiagnosticProperties) =>
    emit('debug', eventName, message, source, properties),
  info: (eventName: string, message: string, source?: string, properties?: FrontendDiagnosticProperties) =>
    emit('info', eventName, message, source, properties),
  warn: (eventName: string, message: string, source?: string, properties?: FrontendDiagnosticProperties) =>
    emit('warn', eventName, message, source, properties),
  error: (eventName: string, message: string, source?: string, properties?: FrontendDiagnosticProperties) =>
    emit('error', eventName, message, source, properties),
  /** Test helper: builds the envelope without posting. */
  buildEnvelope,
  /** Test helper: detects host transport presence. */
  hasHostTransport: () => getHostTransport() !== null,
};

export function installFrontendDiagnostics(): () => void {
  const onError = (event: ErrorEvent) => {
    frontendLogger.error(
      'react.window_error',
      describeUnknown(event.error ?? event.message),
      'window',
      {
        errorStack: safeErrorStack(event.error),
        filename: event.filename ? sanitizeText(event.filename) : undefined,
      },
    );
  };

  const onRejection = (event: PromiseRejectionEvent) => {
    frontendLogger.error(
      'react.unhandled_rejection',
      describeUnknown(event.reason),
      'window',
      {
        errorStack: safeErrorStack(event.reason),
      },
    );
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
