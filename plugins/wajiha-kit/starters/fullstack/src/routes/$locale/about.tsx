import { createFileRoute } from '@tanstack/react-router';
import { AboutPage } from '@/features/site/about';
import { aboutHead } from '@/features/site/about/about-head';
import { loadPageText } from '@/features/site/i18n/page-text';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/about')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('about', toLocale(params.locale), context.i18n),
  head: ({ params }) => aboutHead(toLocale(params.locale)),
  component: AboutPage,
});
