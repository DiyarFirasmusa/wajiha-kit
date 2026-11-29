import { createFileRoute } from '@tanstack/react-router';
import { AboutPage } from '@/features/website/about';
import { loadPageText } from '@/shared/lib/i18n/page-text';
import { pageHead } from '@/shared/lib/seo/page-head';

export const Route = createFileRoute('/$locale/about')({
  // The page's own text, in its language, before it renders (src/shared/lib/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('website/about', params.locale, context.i18n),
  head: ({ params }) => pageHead(params.locale, '/$locale/about'),
  component: AboutPage,
});
