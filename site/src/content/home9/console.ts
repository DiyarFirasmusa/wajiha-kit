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
export type Change = { mark: '+' | '~' | '✓' | '✕'; text: string; add?: number; del?: number; peek?: string[] }

/** What each console in "What you can build" changed, by kind of project. */
export const buildChanges: Record<string, Change[]> = {
  website: [{ mark: '+', text: 'features/shop/' }, { mark: '+', text: 'ProductCard.tsx', add: 64, peek: ['+ export function ProductCard({ product }) {', '+   const { t } = useTranslation()', '+   return <Card href={`/shop/${product.slug}`}>'] }, { mark: '~', text: 'messages/ar.json', add: 12, del: 2, peek: ['-   "shop": "Shop",', '+   "shop": "المتجر",', '+   "addToCart": "أضف إلى السلة",'] }, { mark: '✓', text: '38/38' }],
  dashboard: [{ mark: '+', text: 'features/orders/' }, { mark: '+', text: 'OrdersTable.tsx', add: 88, peek: ['+ const orders = useOrders({ status, search })', '+ <DataTable rows={orders.data} columns={columns} />', '+ <EmptyState when={!orders.data?.length} />'] }, { mark: '~', text: 'routes.ts', add: 6, del: 1, peek: ['- { path: "/", page: Home },', '+ { path: "/", page: Home },', '+ { path: "/orders", page: Orders, role: "staff" },'] }, { mark: '✓', text: '41/41' }],
  fullstack: [{ mark: '+', text: 'features/blog/' }, { mark: '+', text: 'admin/posts/', add: 140, peek: ['+ admin/posts/list.tsx', '+ admin/posts/edit.tsx', '+ admin/posts/posts.test.ts'] }, { mark: '~', text: 'schema.ts', add: 18, del: 3, peek: ['+ export const post = z.object({', '+   title: z.string().min(3),', '+   body: z.string(), published: z.boolean() })'] }, { mark: '✓', text: '52/52' }],
}

/** The comparison: the same request, without and with the kit. */
export const compareChanges: { bad: Change[]; good: Change[] } = {
  bad: [{ mark: '~', text: 'page.tsx', add: 212, del: 40, peek: ['+ const data: any = await fetch(url).then(r => r.json())', '+ {data.orders.map((o) => <tr>{o.status_code}</tr>)}', '- // TODO: handle errors'] }, { mark: '✕', text: '3 errors' }, { mark: '✕', text: '0 tests' }],
  good: [{ mark: '+', text: 'features/orders/', add: 186, peek: ['+ features/orders/api.ts', '+ features/orders/OrdersPage.tsx', '+ features/orders/orders.test.ts'] }, { mark: '✓', text: '0 errors' }, { mark: '✓', text: '38/38' }],
}
