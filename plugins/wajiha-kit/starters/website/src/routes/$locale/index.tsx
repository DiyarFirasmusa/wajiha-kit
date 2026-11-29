import { createFileRoute } from '@tanstack/react-router';
import { listArticles } from '@/content/articles';
import { HomePage } from '@/features/website/home';
import { homeHead } from '@/features/website/home/home-head';
import { loadPageText } from '@/shared/lib/i18n/page-text';

export const Route = createFileRoute('/$locale/')({
  // The page's own text, in its language, before it renders (src/shared/lib/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('website/home', params.locale, context.i18n),
  loader: async ({ params }) => ({ latest: (await listArticles(params.locale)).slice(0, 2) }),
  head: ({ params }) => homeHead(params.locale),
  component: HomePage,
});
