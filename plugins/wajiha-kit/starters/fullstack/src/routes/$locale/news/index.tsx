import { createFileRoute } from '@tanstack/react-router';
import { loadPageText } from '@/features/site/i18n/page-text';
import { NewsListPage } from '@/features/site/news';
import { newsHead } from '@/features/site/news/news-head';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/news/')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('news', toLocale(params.locale), context.i18n),
  head: ({ params }) => newsHead(toLocale(params.locale)),
  component: NewsListPage,
});
