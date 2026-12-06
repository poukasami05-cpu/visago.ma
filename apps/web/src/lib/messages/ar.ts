import type { Messages } from './types';

export const ar: Messages = {
  shell: {
    skip: 'انتقل إلى المحتوى', navigation: 'التنقل الرئيسي', accompaniment: 'كيف نرافقك', packs: 'الباقات', privacy: 'الخصوصية',
    tracking: 'تتبع ملفي', legalInfo: 'معلومات قانونية', footer: 'نُعِدّ ملفك بعناية. قرار التأشيرة من اختصاص السلطات القنصلية وحدها.',
    locale: 'اللغة', legalNotice: 'هذه الصفحة القانونية متاحة باللغة الفرنسية.', openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', legal: 'إشعار قانوني', copyright: 'المغرب',
  },
  landing: {
    heroEyebrow: 'مشروع سفرك يستحق ملفاً مُعَدّاً بعناية', heroTitleA: 'بداية موفقة', heroTitleB: 'لطلب التأشيرة.',
    heroIntro: 'خطوات أوضح، ووثائق مرتبة، ومستشار يرافقك في كل مرحلة.', heroPrimary: 'ابدأ إعداد ملفي', heroSecondary: 'اكتشف طريقة العمل', heroAlt: 'رسم توضيحي لملف سفر قيد الإعداد',
    humanTitle: 'مواكبة إنسانية', humanCopy: 'إرشاد واضح واهتمام يناسب مشروع سفرك.', heroBottomA: 'مشروع سفرك وخبرتنا', heroBottomB: 'المغرب',
    trustLabel: 'التزاماتنا', trust: [
      { title: 'اهتمام شخصي', copy: 'يتابع مستشار ملفك.' }, { title: 'وثائق محمية', copy: 'مساحة خاصة لوثائقك.' }, { title: 'تتبع واضح', copy: 'اطلع على المراحل متى شئت.' },
    ],
    stepsEyebrow: 'خطوة بسيطة في كل مرة', stepsTitleA: 'تتقدم بثقة.', stepsTitleB: 'ونرافقك.', stepsIntro: 'مسار واضح يساعدك على إعداد ملف كامل ومتناسق.',
    steps: [
      { title: 'اختر الباقة المناسبة', copy: 'مواكبة تناسب مشروعك واحتياجاتك.' }, { title: 'أرسل وثائقك', copy: 'أضف مستنداتك إلى مساحة خاصة وآمنة.' }, { title: 'استعد لإيداع الطلب', copy: 'يراجع مستشار ملفك ويرشدك إلى الخطوة التالية.' },
    ],
    whyEyebrow: 'لماذا Visago.ma؟', whyTitleA: 'ملف مُعَدّ بعناية،', whyTitleB: 'وقلق أقل.',
    whyCopy: 'لكل حالة خصوصيتها. نساعدك على جمع الوثائق ومراجعتها، مع تتبع واضح وشروحات سهلة.',
    whyChecks: ['شرح واضح في كل مرحلة', 'مستشار يتابعك، لا إجابة آلية', 'لا يطّلع على وثائقك إلا الأشخاص المصرح لهم'],
    whyAction: 'ابدأ طلبي', whyCardTitle: 'ملفك', whyCardCopy: 'إعداد باهتمام.', whyCardMeta: 'المغرب · من منزلك',
    documentsEyebrow: 'الوثائق المطلوبة', documentsTitleA: 'كل ما تحتاج إليه،', documentsTitleB: 'في مكان واحد.', documentsIntro: 'يمكنك إضافة وثائقك من مساحة تقديم الطلب.',
    documentFootnote: 'PDF أو JPG أو PNG · بحد أقصى 5 ميغابايت للملف', required: 'مطلوب', optional: 'اختياري', currencyLabel: 'درهم',
    slots: {
      photo: { label: 'صورة شخصية', description: 'صورة حديثة وواضحة بالمقاس المطلوب.' }, passport: { label: 'نسخة من جواز السفر', description: 'صفحة الهوية والصفحات اللازمة من جواز السفر.' },
      cinRecto: { label: 'البطاقة الوطنية (الوجه الأمامي)', description: 'الوجه الأمامي من البطاقة الوطنية.' }, cinVerso: { label: 'البطاقة الوطنية (الوجه الخلفي)', description: 'الوجه الخلفي من البطاقة الوطنية.' }, extras: { label: 'وثائق داعمة إضافية', description: 'أضف المستندات المناسبة لوضعك.' },
    },
    packsEyebrow: 'باقاتنا', packsTitleA: 'المواكبة المناسبة', packsTitleB: 'لمشروعك.', packsIntro: 'اختر مستوى المواكبة الذي يناسبك.', recommended: 'الأكثر اختياراً', packPriceNote: 'لكل ملف', choosePack: 'اختر هذه الباقة',
    packName: { standard: 'الباقة Standard', premium: 'الباقة Premium', gold: 'الباقة Gold' }, packShortName: { standard: 'Standard', premium: 'Premium', gold: 'Gold' },
    packTagline: { standard: 'الأساسيات لإعداد ملف كامل ومُراجَع.', premium: 'مواكبة متكاملة إلى حين صدور القرار.', gold: 'فوّضنا بإتمام جميع خطوات طلبك.' },
    packIncludes: {
      standard: ['تعبئة الاستمارة', 'حجز الطائرة والفندق', 'مراجعة الملف', 'مواكبة عبر WhatsApp'],
      premium: ['كل خدمات باقة Standard', 'ترجمة الوثائق', 'نصيحة وتتبع إلى حين صدور القرار'],
      gold: ['كل خدمات باقة Premium', 'حجز الموعد', 'وكالة موقعة', 'مستشار مخصص بأولوية'],
    },
    goldLabel: 'VISAGO · خدمة VIP', goldTitleA: 'خدمة VIP:', goldTitleB: 'فوّضنا بإعداد', goldTitleC: 'طلبك بالكامل.',
    goldCopy: 'مواكبة ذات أولوية من أول تواصل إلى إعداد ملف الإيداع.', goldAction: 'اكتشف باقة Gold', goldPack: 'باقة Gold',
    promiseEyebrow: 'التزامنا', promiseTitleA: 'إعداد جاد،', promiseTitleB: 'من دون وعود زائفة.',
    promiseCopy: 'نُعِدّ ملفك ونرافقك. لا نصدر التأشيرات ولا نضمن قبول الطلب؛ فالقرار للسلطة القنصلية وحدها.',
    faqEyebrow: 'معلومات تهمك', faqTitleA: 'أسئلتك،', faqTitleB: 'وإجاباتنا.', faqIntro: 'هل لديك سؤال محدد؟ فريقنا مستعد لإرشادك.', faqAction: 'تحدث إلى مستشار',
    faq: [
      { question: 'هل تصدر Visago.ma التأشيرات؟', answer: 'لا. تساعد Visago.ma في إعداد الملفات ومواكبة أصحاب الطلبات. القرار للسلطات القنصلية وحدها.' },
      { question: 'هل وثائقي محمية؟', answer: 'تُحفظ وثائقك في مساحة خاصة، ولا يطّلع عليها إلا الأشخاص المصرح لهم بإعداد ملفك.' },
      { question: 'هل يمكنني تتبع ملفي؟', answer: 'استخدم مرجع ملفك ورمزاً صالحاً لمرة واحدة للاطلاع على مراحله.' },
    ],
    ctaEyebrow: 'رحلتك القادمة تبدأ هنا', ctaTitleA: 'هل أنت مستعد لإعداد', ctaTitleB: 'ملفك؟', ctaAction: 'أنشئ ملفي',
  },
  form: {
    flowEyebrow: 'طلب تأشيرة · المرحلة 1 من 3', flowTitleA: 'لنبدأ', flowTitleB: 'بمعلوماتك.', flowIntro: 'أدخل بيانات التواصل وجهّز الوثائق اللازمة لملفك.',
    applicantTitle: 'معلوماتك', applicantHint: 'نستخدم هذه المعلومات لإعداد ملفك.', documentsTitle: 'وثائقك', documentsHint: 'PDF أو JPG أو PNG · بحد أقصى 5 ميغابايت للملف.',
    field: {
      firstName: { label: 'الاسم الشخصي', placeholder: 'مثال: سلمى' }, lastName: { label: 'النسب', placeholder: 'مثال: العمراني' }, email: { label: 'البريد الإلكتروني', placeholder: 'you@example.com' },
      phone: { label: 'رقم الهاتف', placeholder: '06 12 34 56 78' }, birthDate: { label: 'تاريخ الميلاد', placeholder: '' }, nationality: { label: 'الجنسية (رمز البلد)', placeholder: 'MA' },
      city: { label: 'المدينة', placeholder: 'مثال: الرباط' }, plannedReturnDate: { label: 'تاريخ العودة المتوقع', placeholder: '' },
    },
    pack: 'باقتك', selected: 'الباقة المختارة', summary: 'ملخص الباقة المختارة', summaryMobile: 'باقتك: {pack}', requiredFile: 'أضف هذه الوثيقة للمتابعة.', formInvalid: 'راجع المعلومات المدخلة ثم أعد المحاولة.',
    consentProgress: 'جارٍ تسجيل موافقتك…', uploadProgress: 'جارٍ رفع: {slot}…',
    validate: 'يرجى التحقق من المعلومات.', submit: 'تابع إلى الموافقة', submitting: 'جارٍ الإرسال…', hint: 'يمكنك تصحيح معلوماتك قبل تأكيد الطلب.',
    consentRejected: 'لم تُرسل أي معلومات. يمكنك الموافقة على إشعار الخصوصية للمتابعة.', uploadChoose: 'اختر ملفاً', uploadDrop: 'أو اسحبه وأفلته هنا', uploadMax: 'ميغابايت كحد أقصى', fileSizeUnit: 'ميغابايت', acceptedFormats: 'PDF أو JPG أو PNG', removeFile: 'إزالة {name}',
    fileInvalid: 'الملف غير صالح.', fileTooLarge: 'حجم الملف كبير جداً (5 ميغابايت كحد أقصى).', fileType: 'صيغة الملف غير مقبولة. استخدم PDF أو JPG أو PNG.', fileCount: 'تجاوز عدد الملفات الحد المسموح به.',
  },
  consent: {
    kicker: 'حماية بياناتك', title: 'موافقتك قبل المتابعة',
    purpose: 'تُستخدم بيانات هويتك ومعلومات التواصل وخطة السفر والوثائق حصراً لإعداد طلب التأشيرة وتتبع مراحله.',
    ai: 'تُراجع وثائقك آلياً عبر خدمة فحص أولي يقدمها مزود ذكاء اصطناعي ملتزم بواجبات السرية. هذه المراجعة استرشادية، والمستشار هو من يتخذ القرارات المتعلقة بملفك.',
    retention: 'تُحذف الوثائق بعد 90 يوماً من القرار النهائي. يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو الاعتراض على استخدامها أو حذفها عبر عنوان التواصل الوارد في الإشعار القانوني.',
    disclaimer: 'تساعدك Visago.ma في إعداد الملف، لكنها لا تصدر التأشيرات ولا تضمن قرار السلطات القنصلية.', reject: 'رفض', accept: 'أوافق وأتابع',
  },
  confirmation: {
    eyebrow: 'تم إنشاء الطلب', title: 'أصبح بإمكانك تتبع ملفك.', intro: 'احتفظ بهذا المرجع لمتابعة المراحل القادمة.', reference: 'المرجع {reference}', private: 'تبقى وثائقك خاصة، وسيراجع مستشار ملفك.', action: 'تتبع ملفي',
  },
  tracking: {
    eyebrow: 'تتبع آمن', lookupTitle: 'اعثر على ملفك.', verifyTitle: 'أدخل الرمز للتحقق.', accessHint: 'لا يكفي المرجع وحده للاطلاع على الملف؛ نتحقق أيضاً من بريدك الإلكتروني أو رقم هاتفك.',
    reference: 'مرجع الملف', receiveChannel: 'اختر طريقة استلام الرمز', email: 'البريد الإلكتروني', phone: 'رقم الهاتف', emailExample: 'you@example.com', phoneExample: '06 12 34 56 78',
    sendCode: 'أرسل الرمز', sending: 'جارٍ الإرسال…', sent: 'إذا طابقت المعلومات ملفاً، فسيصلك رمز التحقق.', developerCode: 'معاينة المطور · رمز تجريبي', code: 'رمز من 6 أرقام', verify: 'عرض ملفي', verifying: 'جارٍ التحقق…',
    editIdentity: 'غيّر المرجع أو بيانات التواصل', validate: 'يرجى التحقق من المعلومات.', invalidCode: 'الرمز غير صحيح.', sendFailed: 'تعذر إرسال الرمز.', verifyFailed: 'تعذر التحقق من الرمز.',
    loadingLabel: 'جارٍ تحميل الملف', loading: 'جارٍ تحميل التتبع الآمن…', none: 'لا يوجد ملف لعرضه.', retry: 'أعد المحاولة', created: 'أُنشئ الملف في {date}', application: 'طلبك', timeline: 'مراحل الملف', current: 'المرحلة الحالية',
    statuses: ['تم إرسال الملف', 'فحص أولي للوثائق', 'مراجعة المستشار', 'جاهز للإيداع', 'اكتمل الملف'], statusLabels: { SUBMITTED: 'تم الإرسال', AI_REVIEWING: 'فحص أولي', ADVISOR_REVIEW: 'قيد المراجعة', ACTION_REQUIRED: 'إجراء مطلوب', READY_FOR_DEPOSIT: 'جاهز للإيداع', COMPLETED: 'مكتمل', CLOSED: 'مغلق' }, actionRequired: 'هناك إجراء مطلوب. تواصل مع مستشارك لمعرفة الوثائق التي ينبغي استكمالها.', closed: 'أُغلق هذا الملف. تواصل مع Visago.ma إذا كان لديك سؤال.',
    documents: 'الوثائق', received: 'تم الاستلام', toComplete: 'يجب الاستكمال', waiting: 'في الانتظار', advisorMessages: 'رسائل مستشارك', refresh: 'تحديث التتبع',
  },
  errors: {
    required: 'هذا الحقل مطلوب.', email: 'أدخل بريداً إلكترونياً صحيحاً.', phone: 'أدخل رقم هاتف صحيحاً.', generic: 'حدث خطأ. يرجى المحاولة مجدداً.',
    field: 'يرجى مراجعة هذا الحقل.', date: 'أدخل تاريخاً صحيحاً.', city: 'أدخل مدينة صحيحة.', reference: 'تحقق من مرجع الملف.',
    notFoundTitle: 'الصفحة غير موجودة', notFoundCopy: 'الصفحة المطلوبة غير موجودة أو تم نقلها.', home: 'العودة إلى الصفحة الرئيسية',
  },
  legal: { notice: 'يبقى محتوى هذه الصفحة القانونية باللغة الفرنسية.' },
};
