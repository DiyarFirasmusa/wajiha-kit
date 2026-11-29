import { t } from '../guide/text.ts'

/**
 * "A foundation you can build on": what every project starts from. Each fact here was checked against the three
 * verified starters in plugins/wajiha-kit/starters (package.json, tsconfig.json, the check scripts, the security
 * header tests). Version numbers are left out on purpose: they move with each starter update.
 */
export const foundation = {
  label: t('Foundation', 'الأساس'),
  title: t('A foundation you can keep building on', 'أساس تبني عليه لسنوات'),
  lead: t(
    'Your project does not start from an empty page. It starts from a ready, verified project with today’s tools, a fixed structure and checks that run on every change, so the tenth feature is as tidy as the first.',
    'مشروعك لا يبدأ من صفحة فارغة. يبدأ من مشروع جاهز ومفحوص، بأحدث الأدوات وهيكل ثابت وفحوص تعمل مع كل تغيير، فتكون الميزة العاشرة مرتبة مثل الأولى.',
  ),
  tabs: [
    {
      name: t('Current tools', 'أحدث الأدوات'),
      text: t('The tools most React teams choose today, already set up together.', 'الأدوات التي تختارها أغلب فرق React اليوم، مضبوطة معا.'),
    },
    {
      name: t('A clear structure', 'هيكل واضح'),
      text: t('One folder per feature, shared parts in one place, and a map of it all.', 'مجلد لكل ميزة، والأجزاء المشتركة في مكان واحد، وخريطة لكل شيء.'),
    },
    {
      name: t('Checks on every change', 'فحوص مع كل تغيير'),
      text: t('One command runs the types, the code style, the translations and the tests.', 'أمر واحد يفحص الأنواع وأسلوب الكود والترجمات والاختبارات.'),
    },
    {
      name: t('Safe from day one', 'آمن من أول يوم'),
      text: t('Security headers with their own tests, keys kept out of the code, and a check for known weak packages.', 'ترويسات أمان لها اختباراتها، والمفاتيح خارج الكود، وفحص للحزم الضعيفة المعروفة.'),
    },
  ],
  stack: [
    { name: 'React', what: t('the screens', 'الواجهات') },
    { name: 'TypeScript', what: t('strict types', 'أنواع صارمة') },
    { name: 'TanStack Router', what: t('pages and links', 'الصفحات والروابط') },
    { name: 'TanStack Query', what: t('loading data', 'جلب البيانات') },
    { name: 'Zod', what: t('checking input', 'التحقق من المدخلات') },
    { name: 'React Hook Form', what: t('forms', 'النماذج') },
    { name: 'Tailwind CSS', what: t('the look', 'الشكل') },
    { name: 'Vitest · Playwright', what: t('tests', 'الاختبارات') },
  ],
  map: t('STRUCTURE.md explains where each thing goes', 'ملف STRUCTURE.md يشرح أين يوضع كل شيء'),
  checks: [
    { name: 'typecheck', what: t('types', 'الأنواع') },
    { name: 'lint · fmt', what: t('code style', 'أسلوب الكود') },
    { name: 'i18n:validate', what: t('translations', 'الترجمات') },
    { name: 'test', what: t('tests', 'الاختبارات') },
  ],
  full: t('Before a release: the build, the bundle size, and browser tests with accessibility', 'وقبل النشر: البناء وحجم الحزمة، واختبارات في المتصفح تشمل سهولة الوصول'),
  safety: [
    { name: t('Security headers', 'ترويسات الأمان'), what: t('on every page of the site, with their own tests', 'على كل صفحة في الموقع، ولها اختباراتها') },
    { name: t('Keys outside the code', 'المفاتيح خارج الكود'), what: t('in a .env file that is never committed', 'في ملف .env لا يُرفع مع الكود') },
    { name: t('Weak packages', 'الحزم الضعيفة'), what: t('npm audit flags known high-risk ones', 'يكشف npm audit الخطيرة المعروفة') },
    { name: t('Who sees what', 'من يرى ماذا'), what: t('pages and buttons by role in the dashboard', 'الصفحات والأزرار حسب الدور في اللوحة') },
  ],
}
