// Unit tests render pages without their routes, so every page bundle is loaded up front: createI18n and
// getFixedT then know every key, as a page does once its route has loaded its text.
import { loadAllPageText } from '@/features/site/i18n/page-text';

await loadAllPageText();
