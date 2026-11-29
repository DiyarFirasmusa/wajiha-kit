import { t } from '../guide/text.ts'

/** The short page: what it is, one real example, what is inside, how to get it. */
export const home = {
  // The goal of the kit, said first: the smallest ask, the best result.
  title: t('A tidy, fast frontend you can keep building on.', 'واجهة مرتبة وسريعة، تبني عليها بثقة.'),
  lead: t(
    'For vibe coders and backend developers. Claude builds your website or dashboard on one fixed, clean structure, checks it with tests and a reviewer, and leaves you code you can read and maintain.',
    'لمن يبني بالذكاء الاصطناعي ولمطوري الباك إند. يبني ⁦Claude⁩ موقعك أو لوحة تحكمك على هيكل ثابت ونظيف، ويفحصه بالاختبارات ومراجِع، ويترك لك كودا تقرؤه وتصونه.',
  ),
  // Ask simply, get it built well, get it checked: one line each.
  points: [
    {
      name: t('You answer five questions', 'تجيب عن خمسة أسئلة'),
      text: t('What you want to build, a few lines about it, the look you like, your backend description and the languages. Answer in your own words.', 'ماذا تريد أن تبني، وأسطر قليلة عنه، والشكل الذي يعجبك، ووصف الخادم، واللغات. أجب بكلماتك.'),
    },
    {
      name: t('It builds the whole project', 'تبني المشروع كاملا'),
      text: t('Pages, forms, tables, light and dark mode, Arabic and English. All of it is set up the same fixed way.', 'الصفحات والنماذج والجداول والوضع الفاتح والداكن والعربية والإنجليزية. كلها مرتبة بطريقة ثابتة.'),
    },
    {
      name: t('It checks before showing you', 'تفحص العمل قبل أن تعرضه عليك'),
      text: t('It looks for mistakes, runs tests and asks a reviewer. Known risky commands are stopped. You decide what to keep.', 'تبحث عن الأخطاء، وتجري الاختبارات، وتسأل مراجعا. وتوقف الأوامر الخطرة المعروفة. وأنت تقرر ما تحتفظ به.'),
    },
  ],
  start: t('Start building', 'ابدأ البناء'),
  // The two small cards beside the opening chat: what you are left with when it finishes.
  proof: {
    checked: t('Checked by Wajiha Kit', 'فحصته واجهة'),
    rows: [
      { name: t('Types', 'الأنواع'), value: '0 errors' },
      { name: t('Tests', 'الاختبارات'), value: '38/38' },
      { name: t('Reviewer', 'المراجِع'), value: '✓' },
    ],
    project: t('Your project', 'مشروعك'),
    tree: ['features/orders/', 'features/customers/', 'shared/ui/', 'STRUCTURE.md'],
  },
  trust: t('The kit is free · The Code tab comes with some Claude plans, so check yours · Needs a computer · Nothing is saved or published without your yes', 'الإضافة مجانية · تبويب ⁦Code⁩ جزء من بعض خطط ⁦Claude⁩، فتحقّق من خطتك · تحتاج حاسوبا · ولا يُحفظ ولا يُنشر شيء دون موافقتك'),
  caption: t('Illustration of the chat. At the end you get a project folder on your computer, a short report of what Claude checked, and a page that opens in your browser.', 'رسم توضيحي للمحادثة. في النهاية تحصل على مجلد مشروع على حاسوبك، وتقريرا قصيرا بما فحصه ⁦Claude⁩، وصفحة تُفتح في المتصفح.'),
  madeUp: t('Made-up sample, to show the idea.', 'نموذج متخيَّل لتوضيح الفكرة.'),
  audienceLabel: t('Which one are you?', 'أيّ هذه أنت؟'),
  phoneTitle: t('Setup needs a computer.', 'الإعداد يحتاج حاسوبا.'),
  phoneBody: t('Send yourself this page and start there.', 'أرسل هذه الصفحة إلى نفسك وابدأ من هناك.'),
  phoneCopy: t('Send this page to my computer', 'أرسل هذه الصفحة إلى حاسوبي'),
  phoneOr: t('Or see how it works first', 'أو اطّلع على الطريقة أولا'),
  phoneDone: t('Copied. Open it on your computer.', 'نُسخ. افتحه على حاسوبك.'),
  audience: [
    { label: t('I build with AI', 'أبني بالذكاء الاصطناعي'), to: 'developers#who' },
    { label: t('I am a backend developer', 'أنا مطوّر باك إند'), to: 'developers#backend' },
  ],
  for: t('For people who build with AI, and for developers who have a backend and need screens.', 'لمن يبني بالذكاء الاصطناعي، وللمطورين الذين عندهم خادم ويحتاجون شاشات.'),
  forLink: t('Build with AI and want it kept tidy? For developers', 'تبني بالذكاء الاصطناعي وتريد أن يبقى مشروعك مرتبا؟ للمطورين'),
  builds: {
    title: t('What can you build?', 'ماذا تستطيع أن تبني؟'),
    lead: t('Pick one when Claude asks. The kit picks the tools, and may ask which framework.', 'اختر واحدا عندما يسألك Claude. تختار الإضافة الأدوات، وقد تسألك أي إطار.'),
    say: t('You could say', 'يمكنك أن تقول'),
    more: t('See the four kinds of project', 'شاهد الأنواع الأربعة للمشاريع'),
  },
  see: t('See how it works, step by step', 'شاهد كيف يعمل، خطوة بخطوة'),
  docs: t('Read the guide', 'اقرأ الدليل'),

  example: t('From an idea to a working project', 'من فكرة إلى مشروع يعمل'),
  exampleLead: t('You say what you want. This is what happens next, in plain words. Answer in your own words.', 'تقول ما تريده. وهذا ما يحدث بعدها، بكلمات بسيطة. أجب بكلماتك.'),
  prompt: t('I want a dashboard to manage my shop orders', 'أريد لوحة تحكم لإدارة طلبات متجري'),
  steps: {
    install: {
      name: t('You add the kit to Claude', 'تضيف الإضافة إلى Claude'),
      text: t('In the Claude app, you send one message. Claude installs the kit for you and goes straight on to your project.', 'في تطبيق Claude ترسل رسالة واحدة. يثبت Claude الإضافة بنفسه، ثم يبدأ تجهيز مشروعك.'),
    },
    skills: {
      name: t('It asks what you want', 'تسألك ماذا تريد'),
      text: t('Dashboard, website or both. Your project in your own words: what it contains and what people can do in it. Your design or a site you like. Your backend description. The languages.', 'لوحة تحكم أو موقع أو الاثنان. مشروعك بكلماتك: ماذا يحتوي وماذا يفعل الناس فيه. تصميمك أو موقع يعجبك. وصف الخادم. واللغات.'),
    },
    rules: {
      name: t('It tells you the plan', 'تعرض عليك الخطة'),
      text: t('A short summary in plain words: the name, the pages and the look. Nothing starts until you say yes.', 'ملخص قصير بكلمات بسيطة: الاسم والصفحات والشكل. ولا يبدأ شيء حتى توافق.'),
    },
    guard: {
      name: t('It builds the project', 'تبني المشروع'),
      text: t('Orders, customers and products pages, filled with sample data so you can click through them at once.', 'صفحات الطلبات والعملاء والمنتجات، وفيها بيانات تجريبية لتتصفحها فورا.'),
    },
    gate: {
      name: t('It checks its own work', 'تفحص عملها بنفسها'),
      text: t('It looks for mistakes, runs tests, and a reviewer reads the work. If something fails, it tries to fix it before you see it.', 'تبحث عن الأخطاء، وتجري الاختبارات، ويقرأ مراجِعٌ العمل. وإذا فشل شيء حاولت إصلاحه قبل أن تراه.'),
    },
    review: {
      name: t('A reviewer reads it', 'يقرؤها مراجع'),
      text: t('Another Claude helper, called a reviewer, reads the work and lists anything to improve.', 'مساعد آخر من ⁦Claude⁩ يسمى المراجع يقرأ العمل ويكتب ما يمكن تحسينه.'),
    },
    done: {
      name: t('You decide', 'القرار لك'),
      text: t('You get a short report and one question: save this version? Nothing is saved or published without your yes.', 'يصلك تقرير قصير وسؤال واحد: هل أحفظ هذه النسخة؟ ولا يُحفظ ولا يُنشر شيء دون موافقتك.'),
    },
  },
  /** The words of the session panel. */
  session: {
    skill: t('skill', 'مهارة'),
    rule: t('rule', 'قاعدة'),
    blocked: t('stopped', 'موقوف'),
    passed: t('passed', 'ناجح'),
    typecheck: t('mistake check', 'فحص الأخطاء'),
    tests: t('tests', 'الاختبارات'),
    reviewing: t('reading the work', 'يقرأ العمل'),
    ask: t('Save this version?', 'هل أحفظ هذه النسخة؟'),
  },

  // Where a project stands when the kit arrives: new, already running, or a mess.
  starts: {
    title: t('Start from where you are', 'ابدأ من حيث أنت'),
    lead: t('Most people start with an idea and nothing else. If you already have a project, the kit can join it or clean it up.', 'أغلب الناس يبدؤون بفكرة فقط. وإن كان عندك مشروع، تستطيع الإضافة أن تنضم إليه أو أن ترتبه.'),
    cases: [
      {
        mode: 'new',
        name: t('I have an idea', 'عندي فكرة'),
        text: t('Answer the questions and get a complete project to open and click through.', 'أجب عن الأسئلة، فتحصل على مشروع كامل تفتحه وتتصفحه.'),
        command: '/wajiha-kit:setup',
        page: 'get-started',
      },
      {
        mode: 'existing',
        name: t('I already have a project', 'عندي مشروع جاهز'),
        text: t('The kit reads your project and follows how it is built. Nothing is rewritten.', 'تقرأ الإضافة مشروعك وتتبع طريقة بنائه. ولا تُعاد كتابة شيء.'),
        command: '/wajiha-kit:setup',
        page: 'get-started',
      },
      {
        mode: 'refactor',
        name: t('My project is old and messy', 'مشروعي قديم وفوضوي'),
        text: t('It measures the mess, makes a plan in seven phases and does them one by one. The aim is that what your app does stays the same.', 'تقيس حجم الفوضى، وتضع خطة من سبع مراحل، وتنفذها واحدة بعد أخرى. والمقصود أن يبقى ما يفعله تطبيقك كما هو.'),
        command: '/wajiha-kit:refactor-mode on',
        page: 'refactor',
      },
    ],
    more: t('Ways of working, from building something new to protecting an old app', 'طرق العمل، من بناء شيء جديد إلى حماية تطبيق قديم'),
  },

  inside: t('What is inside', 'ما بداخلها'),
  insideLead: t('What keeps the code consistent behind the scenes. Press any name to learn more.', 'ما يُبقي الكود متسقا في الخلفية. اضغط على أي اسم لتعرف أكثر.'),
  kinds: {
    skills: t('Skills', 'المهارات'),
    agents: t('Specialists', 'المختصون'),
    rules: t('Rules', 'القواعد'),
    checks: t('Safety checks', 'فحوص الأمان'),
  },
  kindIs: {
    skills: t('A skill is a ready set of instructions for one job, like building a table.', 'المهارة تعليمات جاهزة لمهمة واحدة، مثل بناء جدول.'),
    agents: t('A specialist is a separate helper with one job, like a reviewer or a tester.', 'المختص مساعد مستقل له مهمة واحدة، مثل المراجِع أو المختبِر.'),
    rules: t('A rule is a written standard the assistant follows while it works.', 'القاعدة معيار مكتوب يتبعه المساعد أثناء العمل.'),
    checks: t('A safety check runs by itself at a fixed moment, so the checks themselves do not depend on the assistant remembering.', 'فحص الأمان يعمل وحده في لحظة محددة، فلا تعتمد الفحوص نفسها على أن يتذكر المساعد.'),
  },
  why: t('Why', 'لماذا'),
  when: t('When', 'متى'),
  does: t('What it does', 'ماذا يفعل'),
  type: t('You type', 'تكتب'),
  open: t('Read the full page', 'اقرأ صفحته كاملة'),

  install: t('Start in two steps.', 'ابدأ بخطوتين.'),
  types: t('What you can build', 'ماذا تستطيع أن تبني'),
}
