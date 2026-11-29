import { createFileRoute } from '@tanstack/react-router';
import { loadPageText } from '@/features/site/i18n/page-text';
import { ServicesPage } from '@/features/site/services';
import { servicesHead } from '@/features/site/services/services-head';
import { toLocale } from '@/shared/lib/i18n/languages';

export const Route = createFileRoute('/$locale/services')({
  // The page's own text, in its language, before it renders (src/features/site/i18n/page-text.ts).
  beforeLoad: ({ params, context }) =>
    loadPageText('services', toLocale(params.locale), context.i18n),
  head: ({ params }) => servicesHead(toLocale(params.locale)),
  component: ServicesPage,
});
