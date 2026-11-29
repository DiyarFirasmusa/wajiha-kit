import { createFileRoute } from '@tanstack/react-router';
import { listArticles } from '@/content/articles';
import { NewsListPage } from '@/features/website/news';
import { loadPageText } from '@/shared/lib/i18n/page-text';
import { pageHead } from '@/shared/lib/seo/page-head';

export const Route = createFileRoute('/$locale/news/')({
  // The page's own text, in its language, before it renders (src/shared/lib/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('website/news', params.locale, context.i18n),
  loader: async ({ params }) => ({ cards: await listArticles(params.locale) }),
  head: ({ params }) => pageHead(params.locale, '/$locale/news'),
  component: NewsListPage,
});
