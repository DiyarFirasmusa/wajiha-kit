import i18n from '@/shared/lib/i18n/i18n';

export function pickString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isArabic(): boolean {
  return i18n.language.toLowerCase().startsWith('ar');
}
