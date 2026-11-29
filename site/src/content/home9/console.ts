import { t } from '../guide/text.ts'

/** The words of Wajiha's own console: its header and its box. */
export const wajihaConsole = {
  name: t('Wajiha', 'واجهة'),
  project: 'my-shop',
  branch: 'main',
  ready: t('Ready', 'جاهز'),
  working: t('Working…', 'يعمل…'),
  failed: t('Failed', 'فشل'),
  changes: t('Changes', 'التغييرات'),
  write: t('Write what you want to build…', 'اكتب ما تريد أن تبنيه…'),
  checks: t('Checked on every change', 'يُفحص مع كل تغيير'),
  send: t('Send', 'أرسل'),
}

/** One change Wajiha made, shown in the console's changes strip: + added, ~ changed, ✓ passed, ✕ failed. */
export type Change = { mark: '+' | '~' | '✓' | '✕'; text: string; add?: number; del?: number }

/** What each console in "What you can build" changed, by kind of project. */
export const buildChanges: Record<string, Change[]> = {
  website: [{ mark: '+', text: 'features/shop/' }, { mark: '+', text: 'ProductCard.tsx', add: 64 }, { mark: '~', text: 'messages/ar.json', add: 12, del: 2 }, { mark: '✓', text: '38/38' }],
  dashboard: [{ mark: '+', text: 'features/orders/' }, { mark: '+', text: 'OrdersTable.tsx', add: 88 }, { mark: '~', text: 'routes.ts', add: 6, del: 1 }, { mark: '✓', text: '41/41' }],
  fullstack: [{ mark: '+', text: 'features/blog/' }, { mark: '+', text: 'admin/posts/', add: 140 }, { mark: '~', text: 'schema.ts', add: 18, del: 3 }, { mark: '✓', text: '52/52' }],
}

/** The comparison: the same request, without and with the kit. */
export const compareChanges: { bad: Change[]; good: Change[] } = {
  bad: [{ mark: '~', text: 'page.tsx', add: 212, del: 40 }, { mark: '✕', text: '3 errors' }, { mark: '✕', text: '0 tests' }],
  good: [{ mark: '+', text: 'features/orders/', add: 186 }, { mark: '✓', text: '0 errors' }, { mark: '✓', text: '38/38' }],
}
