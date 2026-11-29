import { createFileRoute } from '@tanstack/react-router';
import { ServicesPage } from '@/features/website/services';
import { loadPageText } from '@/shared/lib/i18n/page-text';
import { pageHead } from '@/shared/lib/seo/page-head';

export const Route = createFileRoute('/$locale/services')({
  // The page's own text, in its language, before it renders (src/shared/lib/i18n/page-text.ts).
  beforeLoad: ({ params, context }) =>
    loadPageText('website/services', params.locale, context.i18n),
  head: ({ params }) => pageHead(params.locale, '/$locale/services'),
  component: ServicesPage,
});
