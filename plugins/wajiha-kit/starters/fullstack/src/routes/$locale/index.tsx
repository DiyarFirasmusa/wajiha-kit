import { createFileRoute } from '@tanstack/react-router';
import { HomePage } from '@/features/site/home';
import { homeHead } from '@/features/site/home/home-head';
import { loadPageText } from '@/features/site/i18n/page-text';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('home', toLocale(params.locale), context.i18n),
  head: ({ params }) => homeHead(toLocale(params.locale)),
  component: HomePage,
});
