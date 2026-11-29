import { t } from '../guide/text.ts'

/** The small cards that float beside the windows of "What you can build" and "Start", like the two beside the opening chat. */
export const floats = {
  phone: {
    head: t('Works on phones', 'يعمل على الهاتف'),
    rows: [t('Small screens', 'الشاشات الصغيرة'), t('Right to left', 'من اليمين لليسار')],
  },
  search: {
    head: t('Found in search', 'يظهر في البحث'),
    title: t('Rif Soap · natural olive-oil soap', 'صابون الريف · صابون طبيعي من زيت الزيتون'),
    url: 'my-shop.com',
    text: t('Made in small batches, sent to your door.', 'يُصنع بكميات صغيرة ويصل إلى بابك.'),
  },
  tools: {
    head: t('Checks your computer', 'يتأكد من حاسوبك'),
    rows: ['jq', 'Node', 'git'],
  },
  source: {
    head: t('One source', 'مصدر واحد'),
    url: 'github.com/DiyarFirasmusa/wajiha-kit',
    text: t('Open code, MIT licence', 'كود مفتوح، رخصة MIT'),
  },
  alone: {
    head: t('What Claude alone checked', 'ما فحصه Claude وحده'),
    rows: [t('Types', 'الأنواع'), t('Tests', 'الاختبارات'), t('Reviewer', 'المراجِع')],
    none: t('not run', 'لم يُشغَّل'),
  },
  kit: {
    head: t('What Wajiha Kit checked', 'ما فحصته واجهة'),
    rows: [
      { name: t('Types', 'الأنواع'), value: '0 errors' },
      { name: t('Tests', 'الاختبارات'), value: '38/38' },
      { name: t('Reviewer', 'المراجِع'), value: '✓' },
    ],
  },
  next: {
    head: t('Adding a feature later?', 'تضيف ميزة لاحقا؟'),
    path: 'features/returns/',
    rows: [t('Same place', 'نفس المكان'), t('Same checks', 'نفس الفحوص')],
  },
  yours: {
    head: t('You say yes twice', 'توافق مرتين فقط'),
    rows: [t('The plan', 'الخطة'), t('Saving', 'الحفظ')],
  },
}
