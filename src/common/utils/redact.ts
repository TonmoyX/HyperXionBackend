import { Prisma } from '@prisma/client';

const SENSITIVE = /pass(word)?|secret|token|hash|mfa|otp|cookie|authorization|credential/i;

/** Removes credentials and secrets before data is written to audit payloads. */
export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined || depth > 6) return value ?? null;
  if (typeof value === 'bigint') return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.slice(0, 200).map((v) => redact(v, depth + 1));
  if (typeof value === 'object') {
    if (Prisma.Decimal.isDecimal(value)) return String(value);
    if (typeof (value as { toJSON?: unknown }).toJSON === 'function') return redact((value as { toJSON: () => unknown }).toJSON(), depth + 1);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE.test(k) ? '[REDACTED]' : redact(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string' && value.length > 5000) return value.slice(0, 5000) + '…';
  return value;
}
