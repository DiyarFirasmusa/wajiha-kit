import { createFileRoute } from '@tanstack/react-router';
import { ContactPage } from '@/features/site/contact';
import { contactHead } from '@/features/site/contact/contact-head';
import { loadPageText } from '@/features/site/i18n/page-text';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/contact')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) =>
    loadPageText('contact', toLocale(params.locale), context.i18n),
  head: ({ params }) => contactHead(toLocale(params.locale)),
  component: ContactPage,
});
