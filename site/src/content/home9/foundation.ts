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
    'The work that takes weeks before a project can start - the tools, the layout, the checks and the protection. Wajiha Kit sets it up for you from the first minute.',
    'العمل الذي يأخذ أسابيع قبل أن يبدأ مشروعك: الأدوات والترتيب والفحوص والحماية. واجهة تجهزه لك من أول دقيقة.',
  ),
  // What you gain, said plainly (owner, 2026-11-29: the visitor should see the good thing offered), each with the
  // difference without and with the kit, and the technical proof underneath, small.
  gains: [
    {
      name: t('Your project does not age', 'مشروعك لا يتقادم'),
      text: t('It starts on the tools teams choose today, so you do not rebuild it in a year.', 'يبدأ بأحدث الأدوات التي تختارها الفرق اليوم، فلا تحتاج إلى إعادة بنائه بعد سنة.'),
      bad: t('You start on old tools and must replace them later', 'تبدأ بأدوات قديمة وتضطر إلى تغييرها لاحقا'),
      good: t('Current versions, already set up together', 'أحدث الإصدارات، مضبوطة معا'),
    },
    {
      name: t('You find anything in seconds', 'تجد كل شيء في ثوان'),
      text: t('Each feature in its own folder - its pages, data and tests together. You or any developer can read it at a glance.', 'كل ميزة في مجلدها: صفحاتها وبياناتها واختباراتها معا. تفهمه أنت أو أي مطور من النظرة الأولى.'),
      bad: t('Scattered files, and every edit breaks something elsewhere', 'ملفات متفرقة، وكل تعديل يكسر مكانا آخر'),
      good: t('Each feature in its place, and new ones built the same way', 'كل ميزة في مكانها، والجديدة تُبنى بالطريقة نفسها'),
    },
    {
      name: t('Nothing breaks without you knowing', 'لا ينكسر شيء دون أن تعرف'),
      text: t('With every change Claude checks the errors, the tests and both languages, before the version reaches you.', 'مع كل تغيير يفحص Claude الأخطاء والاختبارات واللغتين، قبل أن تصلك النسخة.'),
      bad: t('You find the error after your customer sees it', 'تكتشف الخطأ بعد أن يراه عميلك'),
      good: t('The error is caught before you see it', 'يُكتشف الخطأ قبل أن تراه أنت'),
    },
    {
      name: t('Your data and keys are protected', 'بياناتك ومفاتيحك محمية'),
      text: t('Page protections come ready, secret keys are never committed, and each person sees only what is theirs.', 'حمايات الصفحات جاهزة، والمفاتيح السرية لا تُرفع، وكل شخص يرى ما يخصه فقط.'),
      bad: t('A secret key committed by mistake, or staff seeing the manager’s page', 'مفتاح سري يُرفع بالخطأ، أو موظف يرى صفحة المدير'),
      good: t('Keys kept safe, and access by role', 'المفاتيح محمية، والصلاحيات حسب الدور'),
    },
  ],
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
