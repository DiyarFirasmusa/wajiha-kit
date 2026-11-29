import { createFileRoute } from '@tanstack/react-router';
import { ContactPage } from '@/features/website/contact';
import { loadPageText } from '@/shared/lib/i18n/page-text';
import { pageHead } from '@/shared/lib/seo/page-head';

export const Route = createFileRoute('/$locale/contact')({
  // The page's own text, in its language, before it renders (src/shared/lib/i18n/page-text.ts).
  beforeLoad: ({ params, context }) => loadPageText('website/contact', params.locale, context.i18n),
  head: ({ params }) => pageHead(params.locale, '/$locale/contact'),
  component: ContactPage,
});
