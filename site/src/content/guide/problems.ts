import { t } from './text.ts'

/** The questions people ask before they start. Plain and honest. */
export const beginnerQuestions = [
  [
    t('Does it cost money?', 'هل تكلف مالا؟'),
    t('The kit is completely free. Claude has its own account and plan, and Claude Code, which the kit works inside, is not part of every plan: check yours on Claude’s website before you start. The kit makes the assistant check its own work, so it uses a little more of your daily Claude usage limit than a plain chat.', '«واجهة» مجانية تماما. أما ⁦Claude⁩ فله حساب وخطة خاصة به، و⁦Claude Code⁩، الذي تعمل الإضافة داخله، ليس في كل الخطط: تأكد من خطتك في موقع ⁦Claude⁩ قبل أن تبدأ. والإضافة تجعل المساعد يفحص عمله بنفسه، فتستهلك من حدّ استخدامك اليومي في ⁦Claude⁩ أكثر قليلا من محادثة عادية.'),
  ],
  [
    t('Do I need to know frontend?', 'هل يجب أن أعرف الفرونت إند؟'),
    t('No. That is the part the kit takes on. You describe what you want, in Arabic or English, and it builds on one fixed structure that you can read and change later. You stay in charge: it shows a short plan first and waits for your yes, and every file is yours to open and edit.', 'لا. هذا الجزء تتولاه الإضافة. تصف ما تريد بالعربية أو بالإنجليزية، فتبني على هيكل ثابت تستطيع أن تقرأه وتغيّره لاحقا. وتبقى صاحب القرار: تعرض عليك خطة قصيرة أولا وتنتظر موافقتك، وكل ملف لك تفتحه وتعدّله.'),
  ],
  [
    t('Is my data safe?', 'هل بياناتي آمنة؟'),
    t('Your project stays on your computer. Like any use of Claude Code, the parts of your project that the assistant reads are sent to Claude so it can work on them. The safety checks are small scripts that run on your computer. If you add the documentation tool Context7 at setup, it sends documentation searches to its own service. Helper tools are downloaded from npm. Never type a password or a key into the chat; keep keys in a file named .env. The kit tells the assistant not to open it and blocks the usual ways, but this is not a lock. The safety checks are a guard rail, not a locked vault.', 'مشروعك يبقى على جهازك. وكما في أي استخدام لـ ⁦Claude Code⁩، تُرسل الأجزاء التي يقرؤها المساعد من مشروعك إلى Claude حتى يعمل عليها. وفحوص الأمان سكربتات صغيرة تعمل على جهازك. وإن أضفت أداة التوثيق ⁦Context7⁩ عند الإعداد فإنها ترسل عمليات البحث في التوثيق إلى خدمتها. وتُنزَّل أدوات مساعدة من ⁦npm⁩. لا تكتب كلمة مرور ولا مفتاحا في المحادثة؛ احفظ المفاتيح في ملف اسمه ⁦.env⁩. تطلب الإضافة من المساعد ألا يفتحه وتسد الطرق المعتادة، لكن هذا ليس قفلا. وفحوص الأمان حاجز يقلل الخطر، وليست خزنة مقفلة.'),
  ],
  [
    t('What if it breaks something?', 'ماذا لو أفسد شيئا؟'),
    t('Two things protect you. First, it asks before it starts, and the safety checks stop known risky commands, such as force pushes or deleting top-level folders. They cannot see inside scripts. Second, the same checks run after the work and send mistakes back to the assistant to fix. Still, nothing is perfect. Keep a copy of anything you cannot lose, and ask it to undo the last change if you do not like it.', 'تحميك الإضافة بأمرين. أولهما أنها تسألك قبل أن تبدأ، وفحوص الأمان توقف الأوامر الخطرة المعروفة، مثل الرفع القسري أو حذف المجلدات الرئيسية. ولا ترى ما داخل السكربتات. وثانيهما أن الفحوص نفسها تعمل بعد انتهاء العمل وتعيد الأخطاء إلى المساعد ليصلحها. ومع ذلك لا شيء كامل. احتفظ بنسخة من كل ما لا تحتمل خسارته، واطلب منه أن يتراجع عن آخر تغيير إذا لم يعجبك.'),
  ],
  [
    t('What if I do not know my backend’s API description?', 'ماذا لو لم أكن أعرف وصف الـ ⁦API⁩ لخادمي؟'),
    t('That is fine. This is a file or page that describes what your backend offers, often called OpenAPI or Swagger. Ask whoever built your backend for it, and save it in your project as docs/api/openapi.json. If you do not have it yet, skip it. The kit asks instead whether people sign in and what the main things are that you manage, such as orders, customers or products. It can then build the pages with example data, and you connect your real backend later.', 'لا مشكلة. هذا ملف أو صفحة تصف ما يقدمه خادمك، وتسمى غالبا ⁦OpenAPI⁩ أو ⁦Swagger⁩. اطلبه ممن بنى الخادم، واحفظه في مشروعك باسم ⁦docs/api/openapi.json⁩. وإذا لم يكن عندك بعد، تجاوز هذا السؤال. ستسألك الإضافة بدله هل يسجل الناس الدخول، وما أهم الأشياء التي تديرها، مثل الطلبات والعملاء والمنتجات. وعندها تبني الصفحات ببيانات تجريبية، وتربطها بخادمك الحقيقي لاحقا.'),
  ],
  [
    t('What if I have no design?', 'ماذا لو لم يكن عندي تصميم؟'),
    t('Send a picture of a style you like, or a link to a site you want yours to feel like. The kit takes the colours, the fonts and the general feel. It does not copy the site. If you have a logo, send it too.', 'أرسل صورة لأسلوب يعجبك، أو رابط موقع تريد أن يشبه موقعك في إحساسه. تأخذ الإضافة الألوان والخطوط والإحساس العام. ولا تنسخ الموقع. وإذا كان عندك شعار، أرسله أيضا.'),
  ],
  [
    t('Does it work on a phone?', 'هل تعمل على الهاتف؟'),
    t('No. You need the Claude app on a computer. The sites and dashboards it builds do work on phones, but you build them on a computer.', 'لا. تحتاج تطبيق ⁦Claude⁩ على حاسوب. أما المواقع ولوحات التحكم التي تبنيها فتعمل على الهاتف، لكنك تبنيها من حاسوب.'),
  ],
  [
    t('How do my clients or I change the texts and pictures later?', 'كيف أغيّر أنا أو زبائني النصوص والصور لاحقا؟'),
    t('There is no visual editor like Wix. You ask Claude in plain words: “change the title of the home page”. If you choose “Both”, the owner of the site can manage content from a dashboard instead, once it is connected to a backend that stores it.', 'لا يوجد محرر مرئي مثل ⁦Wix⁩. تطلب من ⁦Claude⁩ بكلمات بسيطة: «غيّر عنوان الصفحة الرئيسية». وإذا اخترت «الاثنان»، يستطيع صاحب الموقع أن يدير المحتوى من لوحة تحكم، بعد ربطها بخادم خلفي يخزّن البيانات.'),
  ],
  [
    t('Can I hand the project to a client?', 'هل أستطيع تسليم المشروع لزبون؟'),
    t('Yes. The project is a normal folder of files, and it is yours. You can give the folder to anyone. Whoever takes it over does not need the kit to open the project, but the kit’s rules and checks only work on a computer where it is installed.', 'نعم. المشروع مجلد ملفات عادي، وهو ملكك. تستطيع أن تعطي المجلد لأي شخص. ومن يستلمه لا يحتاج الإضافة ليفتح المشروع، لكن قواعد الإضافة وفحوصها لا تعمل إلا على حاسوب مثبّتة عليه.'),
  ],
  [
    t('Does it have a shopping cart and online payment?', 'هل فيها سلة شراء ودفع إلكتروني؟'),
    t('The kit builds the pages and forms of a shop. It does not include a payment system: taking real payments needs a payment service and a backend, which you connect yourself.', 'تبني الإضافة صفحات المتجر ونماذجه. ولا تشمل نظام دفع: فقبول دفعات حقيقية يحتاج إلى خدمة دفع وخادم خلفي، وتربطهما أنت.'),
  ],
  [
    t('Does it work with Cursor or Lovable?', 'هل تعمل مع ⁦Cursor⁩ أو ⁦Lovable⁩؟'),
    t('No. It is a plugin for Claude Code only: the Claude app, a terminal, or an editor that runs Claude Code. What it builds is a normal project made of files, which you can open with any tool afterwards. If you already have a project as files, open its folder in Claude Code and choose “existing project” at setup.', 'لا. هي إضافة لـ ⁦Claude Code⁩ فقط: تطبيق ⁦Claude⁩ أو الطرفية أو محرر يشغّله. وما تبنيه مشروع عادي من ملفات، تستطيع أن تفتحه بأي أداة بعد ذلك. وإن كان عندك مشروع جاهز كملفات، فافتح مجلده في Claude Code واختر «مشروع موجود» عند الإعداد.'),
  ],
  [
    t('Will a contact form send me the messages?', 'هل يرسل نموذج التواصل الرسائل إلي؟'),
    t('The kit builds the form. To receive the messages by email or WhatsApp you need a service that sends them. Ask Claude: “Connect the form so the messages reach me”, and it will ask which service you want.', 'تبني الإضافة النموذج. ولتصلك الرسائل على البريد أو واتساب تحتاج خدمة ترسلها. اطلب من ⁦Claude⁩: «اربط النموذج بحيث تصلني الرسائل»، وسيسألك عن الخدمة التي تريدها.'),
  ],
  [
    t('Does it put my site online?', 'هل تنشر لي الموقع على الإنترنت؟'),
    t('No. It builds the project and runs it on your computer so you can see it. To put it online you usually need a hosting service and a domain name (an address such as my-shop.com). You buy these from other companies, and they may charge for them; the kit itself charges nothing. You can ask Claude: “What are my options to publish my site, and what does each one involve?”, and it will ask before each step.', 'لا. تبني لك المشروع وتشغله على جهازك لترى النتيجة. ولنشره على الإنترنت تحتاج غالبا إلى خدمة استضافة واسم موقع (عنوان مثل ⁦my-shop.com⁩). وتشتريهما من شركات أخرى، وقد يكون لهما مقابل؛ أما الإضافة نفسها فلا تأخذ شيئا. ويمكنك أن تطلب من ⁦Claude⁩: «ما خياراتي لنشر موقعي، وماذا يتطلب كل خيار؟»، وسيسألك قبل كل خطوة.'),
  ],
  [
    t('Does it work on Windows?', 'هل تعمل الإضافة على ويندوز؟'),
    t('Yes, you can use it on Windows. Some of the safety checks were only tried by hand there, so some may not work as expected: keep a copy of any important file. If every command is refused after the install, see “Every command is refused after installing”.', 'نعم، تستطيع استخدامها على ويندوز. وبعض فحوص الأمان جُرّبت يدويا هناك فقط، فقد لا يعمل بعضها كما هو متوقع: احتفظ بنسخة من أي ملف مهم. وإذا رُفضت كل الأوامر بعد التثبيت، فراجع «تُرفض كل الأوامر بعد التثبيت».'),
  ],
] as const

export const problems = [
  [
    t('Every command is refused after installing.', 'تُرفض كل الأوامر بعد التثبيت.'),
    t('The safety checks refuse a command when they cannot read it. This happens when a small free tool called jq is missing. Install it yourself (on macOS: brew install jq; on Windows: winget install jqlang.jq; on Linux: sudo apt install jq), then close Claude Code and open it again. Claude cannot install it for you here, because the checks refuse the command.', 'ترفض فحوص الأمان الأمر إذا لم تستطع قراءته، وهذا يحدث عندما تكون أداة صغيرة مجانية اسمها ⁦jq⁩ غير موجودة. ثبّتها بنفسك (على macOS: ⁦brew install jq⁩، وعلى ويندوز: ⁦winget install jqlang.jq⁩، وعلى Linux: ⁦sudo apt install jq⁩) ثم أغلق ⁦Claude Code⁩ وافتحه من جديد. ولا يستطيع ⁦Claude⁩ تثبيتها لك هنا، لأن فحوص الأمان ترفض الأمر.'),
  ],
  [
    t('The rules do not seem to load.', 'القواعد لا تعمل على ما يبدو.'),
    t('Close Claude Code and open it again after setup. If your code lives in an unusual folder, check srcDirs (the list of your code folders in the settings file) and the paths at the top of each rule.', 'أغلق ⁦Claude Code⁩ وافتحه من جديد بعد الإعداد. وإذا كان الكود في مجلد غير معتاد، فراجع ⁦srcDirs⁩ (قائمة مجلدات الكود في ملف الإعدادات) والمسارات في أعلى كل قاعدة.'),
  ],
  [
    t('The assistant does not use the skill I expected.', 'لم يستخدم المساعد المهارة التي توقعتها.'),
    t('Ask for it by name: type /wajiha-kit: and then the skill’s name. Skills for other kinds of projects are switched off on purpose.', 'اطلبها باسمها: اكتب ⁦/wajiha-kit:⁩ ثم اسم المهارة. وتُعطَّل مهارات أنواع المشاريع الأخرى عمدا.'),
  ],
  [
    t('The final check keeps failing.', 'الفحص الأخير يستمر في الفشل.'),
    t('It runs the commands listed in wajiha-kit.json, the kit’s settings file. Run those commands yourself to see which one fails. A check that points at a command that does not exist will not pass.', 'يشغل الأوامر المكتوبة في ⁦wajiha-kit.json⁩، وهو ملف إعدادات الإضافة. شغّل هذه الأوامر بنفسك لترى أيها يفشل. وإذا كان الفحص يشير إلى أمر غير موجود، فلن ينجح.'),
  ],
  [
    t('It is slow, or uses too much of my Claude usage limit, for small edits.', 'الإضافة بطيئة، أو تستهلك كثيرا من حدّ استخدامي في ⁦Claude⁩، في التعديلات الصغيرة.'),
    t('Set stopGate.review to false in the settings file. The final check still looks for mistakes in the code and runs the tests that relate to your change.', 'اضبط ⁦stopGate.review⁩ على ⁦false⁩ في ملف الإعدادات. يبقى الفحص الأخير يبحث عن أخطاء في الكود ويشغل الاختبارات المرتبطة بتغييرك.'),
  ],
  [
    t('A teammate does not get the kit.', 'الإضافة لا تصل إلى أحد الزملاء.'),
    t('They run this once in the command window: claude plugin install wajiha-kit@wajiha-kit --scope project', 'يشغل الزميل هذا الأمر مرة واحدة في نافذة الأوامر: ⁦claude plugin install wajiha-kit@wajiha-kit --scope project⁩'),
  ],
  [
    t('Setup stopped while writing into the .claude folder.', 'توقف الإعداد أثناء الكتابة في مجلد ⁦.claude⁩.'),
    t('Claude Code asks your permission to write in that folder. Approve it and run setup again. It skips what is already done.', 'يطلب ⁦Claude Code⁩ إذنك للكتابة في هذا المجلد. وافق، ثم شغّل الإعداد مرة أخرى. سيتخطى ما أنجزه سابقا.'),
  ],
] as const
