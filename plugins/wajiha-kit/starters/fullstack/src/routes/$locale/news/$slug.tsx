import { createFileRoute } from '@tanstack/react-router';
import { loadPageText } from '@/features/site/i18n/page-text';
import { ArticlePage } from '@/features/site/news/pages/article';
import { articleHead } from '@/features/site/news/pages/article/article-head';
import { loadArticle } from '@/features/site/news/pages/article/load-article';
import { NotFound } from '@/shared/components/common/not-found';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/news/$slug')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('news', toLocale(params.locale), context.i18n),
  loader: ({ params }) => loadArticle(params.slug),
  head: ({ params, loaderData }) => articleHead(toLocale(params.locale), loaderData?.slug),
  component: ArticlePage,
  // A missing article is shown inside the page layout (header and footer stay).
  notFoundComponent: NotFound,
});
