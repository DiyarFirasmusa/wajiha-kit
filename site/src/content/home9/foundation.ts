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
    'What takes weeks of work before any project can start comes ready with Wajiha Kit from the first minute.',
    'ما يأخذ أسابيع من العمل قبل أن يبدأ أي مشروع، تجده جاهزا مع واجهة من أول دقيقة.',
  ),
  // The kit's main strengths, said plainly (owner, 2026-11-29: show Wajiha's features, the points to promote - not a
  // without/with). Each with a short highlight and the proof underneath, small.
  gains: [
    {
      name: t('Your project does not age', 'مشروعك لا يتقادم'),
      text: t('It starts on the tools teams choose today, set up to work together, so you do not rebuild it in a year.', 'يبدأ بأحدث الأدوات التي تختارها الفرق اليوم، مضبوطة لتعمل معا، فلا تحتاج إلى إعادة بنائه بعد سنة.'),
      tag: t('9 current tools', '9 أدوات حديثة'),
    },
    {
      name: t('You find anything in seconds', 'تجد كل شيء في ثوان'),
      text: t('Each feature in its own folder with its pages, data and tests, and every new one built the same way.', 'كل ميزة في مجلدها مع صفحاتها وبياناتها واختباراتها، وكل ميزة جديدة تُبنى بالطريقة نفسها.'),
      tag: t('one folder per feature', 'مجلد لكل ميزة'),
    },
    {
      name: t('Checked with every change', 'يُفحص مع كل تغيير'),
      text: t('Claude checks the errors, the tests and both languages before the version reaches you.', 'يفحص Claude الأخطاء والاختبارات واللغتين قبل أن تصلك النسخة.'),
      tag: t('before you see it', 'قبل أن تراه'),
    },
    {
      name: t('Arabic and English from day one', 'عربي وإنجليزي من أول يوم'),
      text: t('Both languages and right-to-left layout are built in, with a reviewer that checks words, direction, numbers and dates.', 'اللغتان والكتابة من اليمين إلى اليسار جاهزة، ومعها مراجع يفحص الكلمات والاتجاه والأرقام والتواريخ.'),
      tag: t('RTL included', 'من اليمين إلى اليسار'),
    },
    {
      name: t('A team of fourteen specialists', 'فريق من أربعة عشر مختصا'),
      text: t('A designer, a code reviewer, a tester, a security reviewer and more. Claude calls the right one for each job.', 'مصمم ومراجع كود ومهندس اختبارات ومراجع أمان وغيرهم. يستدعي Claude المناسب لكل مهمة.'),
      tag: t('14 agents', '14 مختصا'),
    },
    {
      name: t('Safe from day one', 'آمن من أول يوم'),
      text: t('Page protections come ready, secret keys are never committed, and each person sees only what is theirs.', 'حمايات الصفحات جاهزة، والمفاتيح السرية لا تُرفع، وكل شخص يرى ما يخصه فقط.'),
      tag: t('keys and roles', 'المفاتيح والصلاحيات'),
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
