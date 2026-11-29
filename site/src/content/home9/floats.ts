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
}
