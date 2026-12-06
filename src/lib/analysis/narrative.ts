import { TECHNIQUES, pick } from "./catalog";
import type { TechniqueId } from "./catalog";
import type {
  ContentType,
  Finding,
  Lang,
  Localized,
  RecommendedAction,
  RiskAssessment,
  ThreatCategory,
  UrlIntelligence,
} from "./types";

interface ActionContext {
  level: RiskAssessment["level"];
  category: ThreatCategory;
  techniques: Set<TechniqueId>;
  findingIds: Set<string>;
  hasUrl: boolean;
  hasAttachment: boolean;
  verifiedMatch: boolean;
}

interface ActionDef {
  id: string;
  priority: RecommendedAction["priority"];
  when: (context: ActionContext) => boolean;
  title: Localized;
  description: Localized;
}

const ACTION_DEFS: ActionDef[] = [
  {
    id: "pause",
    priority: "immediate",
    when: (context) => context.level !== "low",
    title: {
      en: "Pause before you act",
      fr: "Faites une pause avant d'agir",
      ar: "توقف قبل أن تتصرف",
    },
    description: {
      en: "Do not reply, call the number provided, or decide under time pressure. Urgency is the technique, not a reason to hurry.",
      fr: "Ne répondez pas, n'appelez pas le numéro indiqué et ne décidez pas sous pression. L'urgence est la technique, pas une raison de se presser.",
      ar: "لا ترد، ولا تتصل بالرقم المذكور، ولا تتخذ قرارًا تحت ضغط الوقت. الإلحاح هو الأسلوب، وليس سببًا للعجلة.",
    },
  },
  {
    id: "dont_click",
    priority: "immediate",
    when: (context) => context.hasUrl,
    title: {
      en: "Do not open the link or attachment",
      fr: "N'ouvrez pas le lien ni la pièce jointe",
      ar: "لا تفتح الرابط أو المرفق",
    },
    description: {
      en: "If you need the service, type its official address yourself or open its official app. Copying a link into a browser still contacts the attacker's server.",
      fr: "Si vous avez besoin du service, saisissez vous-même son adresse officielle ou ouvrez son application officielle. Coller un lien dans un navigateur contacte tout de même le serveur de l'attaquant.",
      ar: "إذا كنت تحتاج الخدمة، اكتب عنوانها الرسمي بنفسك أو افتح تطبيقها الرسمي. لصق الرابط في المتصفح لا يزال يتصل بخادم المهاجم.",
    },
  },
  {
    id: "never_share",
    priority: "immediate",
    when: (context) =>
      context.techniques.has("credential_theft") ||
      context.findingIds.has("password_request") ||
      context.findingIds.has("otp_request"),
    title: {
      en: "Never share codes or passwords",
      fr: "Ne partagez jamais codes ou mots de passe",
      ar: "لا تشارك الرموز أو كلمات المرور",
    },
    description: {
      en: "No legitimate bank or company will ask for your password, PIN, OTP or full card number. A one-time code is the account key: sharing it gives away control.",
      fr: "Aucune banque ou entreprise légitime ne demande votre mot de passe, code PIN, OTP ou numéro de carte complet. Un code à usage unique est la clé du compte : le partager transfère le contrôle.",
      ar: "لن يطلب أي بنك أو شركة شرعية كلمة المرور أو الرمز السري أو رمز OTP أو رقم البطاقة الكامل. رمز الاستخدام الواحد هو مفتاح الحساب: مشاركته تسلّم السيطرة.",
    },
  },
  {
    id: "dont_pay",
    priority: "immediate",
    when: (context) =>
      context.techniques.has("payment_redirection") ||
      context.findingIds.has("payment_request") ||
      context.findingIds.has("gift_card_payment") ||
      context.findingIds.has("crypto_payment") ||
      context.findingIds.has("crypto_wallet"),
    title: {
      en: "Do not send money",
      fr: "N'envoyez pas d'argent",
      ar: "لا ترسل أموالًا",
    },
    description: {
      en: "Do not send money, gift cards, cryptocurrency or bank transfers. These payments are usually irreversible, and the promised prize, job or investment does not exist.",
      fr: "N'envoyez pas d'argent, de cartes cadeaux, de cryptomonnaie ni de virements. Ces paiements sont généralement irréversibles, et le prix, l'emploi ou l'investissement promis n'existe pas.",
      ar: "لا ترسل أموالًا أو بطاقات هدايا أو عملات رقمية أو تحويلات بنكية. هذه المدفوعات عادةً غير قابلة للاسترداد، والجائزة أو الوظيفة أو الاستثمار الموعود غير موجود.",
    },
  },
  {
    id: "verify_official",
    priority: "immediate",
    when: (context) =>
      context.techniques.has("impersonation") ||
      context.techniques.has("authority") ||
      context.findingIds.has("account_threat") ||
      context.findingIds.has("verify_bait") ||
      context.findingIds.has("fake_support"),
    title: {
      en: "Verify through an independent channel",
      fr: "Vérifiez par un canal indépendant",
      ar: "تحقق عبر قناة مستقلة",
    },
    description: {
      en: "Contact the organisation using the phone number on your card, its official app or its published website — never the contact details in this message.",
      fr: "Contactez l'organisation via le numéro figurant sur votre carte, son application officielle ou son site publié — jamais les coordonnées de ce message.",
      ar: "تواصل مع الجهة باستخدام الرقم المطبوع على بطاقتك أو تطبيقها الرسمي أو موقعها المنشور، وليس بيانات الاتصال الواردة في الرسالة.",
    },
  },
  {
    id: "official_domain",
    priority: "recommended",
    when: (context) => context.hasUrl,
    title: {
      en: "Check the domain character by character",
      fr: "Vérifiez le domaine caractère par caractère",
      ar: "افحص النطاق حرفًا بحرف",
    },
    description: {
      en: "Look at the registrable domain (the part just before the first single slash). Subdomains and hyphens can make a fake address look official.",
      fr: "Regardez le domaine enregistrable (la partie juste avant le premier slash). Les sous-domaines et les tirets peuvent rendre une fausse adresse crédible.",
      ar: "راقب النطاق المسجل (الجزء قبل الشرطة المائلة الأولى). يمكن للنطاقات الفرعية والشرطات أن تجعل عنوانًا مزيفًا يبدو رسميًا.",
    },
  },
  {
    id: "report_sender",
    priority: "recommended",
    when: () => true,
    title: {
      en: "Report and block the sender",
      fr: "Signalez et bloquez l'expéditeur",
      ar: "أبلغ عن المرسل واحظره",
    },
    description: {
      en: "Use the report function in your email, SMS or messaging app. In many countries you can forward scam SMS to a national reporting number.",
      fr: "Utilisez la fonction de signalement de votre messagerie. Dans de nombreux pays, vous pouvez transférer les SMS frauduleux à un numéro national de signalement.",
      ar: "استخدم خاصية الإبلاغ في البريد أو الرسائل أو تطبيق الدردشة. في كثير من الدول يمكنك إعادة توجيه رسائل الاحتيال إلى رقم وطني للإبلاغ.",
    },
  },
  {
    id: "job_verify",
    priority: "recommended",
    when: (context) => context.category === "job_scam",
    title: {
      en: "Verify the employer independently",
      fr: "Vérifiez l'employeur indépendamment",
      ar: "تحقق من صاحب العمل باستقلال",
    },
    description: {
      en: "Find the company's official careers page and contact a named recruiter through a company address. Legitimate employers never charge candidates.",
      fr: "Trouvez la page carrières officielle de l'entreprise et contactez un recruteur nommé via une adresse de l'entreprise. Un employeur légitime ne facture jamais un candidat.",
      ar: "ابحث عن صفحة الوظائف الرسمية للشركة وتواصل مع مسؤول توظيف عبر عنوان الشركة. أصحاب العمل الشرعيون لا يفرضون رسومًا على المرشحين.",
    },
  },
  {
    id: "regulator_check",
    priority: "recommended",
    when: (context) => context.category === "investment_fraud",
    title: {
      en: "Check the financial regulator's register",
      fr: "Consultez le registre du régulateur financier",
      ar: "تحقق من سجل هيئة الرقابة المالية",
    },
    description: {
      en: "Search the firm and the individuals behind it in your national financial regulator's public register before sending any funds.",
      fr: "Recherchez l'entreprise et ses dirigeants dans le registre public de votre régulateur financier avant tout versement.",
      ar: "ابحث عن الشركة والأشخاص المسؤولين عنها في السجل العام لهيئة الرقابة المالية في بلدك قبل إرسال أي أموال.",
    },
  },
  {
    id: "tell_someone",
    priority: "recommended",
    when: (context) =>
      context.techniques.has("secrecy") ||
      context.techniques.has("isolation") ||
      context.techniques.has("familiarity"),
    title: {
      en: "Tell someone you trust",
      fr: "Parlez-en à une personne de confiance",
      ar: "أخبر شخصًا تثق به",
    },
    description: {
      en: "Fraudsters isolate victims on purpose. Describe the request to a friend, colleague or bank adviser before you act.",
      fr: "Les fraudeurs isolent volontairement leurs victimes. Décrivez la demande à un proche, un collègue ou un conseiller bancaire avant d'agir.",
      ar: "يعزل المحتالون الضحايا عن قصد. صف الطلب لصديق أو زميل أو مستشار بنكي قبل أن تتصرف.",
    },
  },
  {
    id: "secure_account",
    priority: "if_compromised",
    when: (context) =>
      context.techniques.has("credential_theft") ||
      context.findingIds.has("password_request") ||
      context.findingIds.has("otp_request"),
    title: {
      en: "If you shared a code, secure the account now",
      fr: "Si vous avez partagé un code, sécurisez le compte",
      ar: "إذا شاركت رمزًا، أمّن الحساب الآن",
    },
    description: {
      en: "Change the password from a different device, sign out other sessions, enable two-factor authentication, and check recent login and payment activity.",
      fr: "Changez le mot de passe depuis un autre appareil, déconnectez les autres sessions, activez la double authentification et vérifiez les connexions et paiements récents.",
      ar: "غيّر كلمة المرور من جهاز آخر، وسجّل الخروج من الجلسات الأخرى، وفعّل المصادقة الثنائية، وراجع عمليات الدخول والدفع الأخيرة.",
    },
  },
  {
    id: "contact_bank",
    priority: "if_compromised",
    when: (context) =>
      context.techniques.has("payment_redirection") ||
      context.category === "payment_fraud",
    title: {
      en: "If you sent money, call your bank",
      fr: "Si vous avez payé, appelez votre banque",
      ar: "إذا أرسلت أموالًا، اتصل بالبنك",
    },
    description: {
      en: "Call your bank's fraud line immediately and ask for a recall. Then report the incident to the police and the platform used for the transfer.",
      fr: "Appelez immédiatement le service fraude de votre banque et demandez un rappel. Signalez ensuite l'incident à la police et à la plateforme de transfert.",
      ar: "اتصل فورًا بخط مكافحة الاحتيال في بنكك واطلب استردادًا. ثم أبلغ الشرطة والمنصة المستخدمة في التحويل.",
    },
  },
  {
    id: "remove_remote",
    priority: "if_compromised",
    when: (context) => context.techniques.has("remote_access"),
    title: {
      en: "If remote software was installed, disconnect",
      fr: "Si un logiciel d'accès à distance est installé, déconnectez",
      ar: "إذا ثُبّت برنامج وصول عن بُعد، افصل الجهاز",
    },
    description: {
      en: "Disconnect from the internet, uninstall the remote tool, and have the device checked before opening banking or email apps. Change passwords from a different device.",
      fr: "Déconnectez-vous d'Internet, désinstallez l'outil d'accès à distance et faites vérifier l'appareil avant d'ouvrir vos applications bancaires ou mail. Changez les mots de passe depuis un autre appareil.",
      ar: "افصل الاتصال بالإنترنت، وأزل أداة التحكم عن بُعد، وافحص الجهاز قبل فتح تطبيقات البنك أو البريد. غيّر كلمات المرور من جهاز آخر.",
    },
  },
  {
    id: "monitor",
    priority: "if_compromised",
    when: (context) => context.level === "high" || context.level === "critical",
    title: {
      en: "Monitor your accounts",
      fr: "Surveillez vos comptes",
      ar: "راقب حساباتك",
    },
    description: {
      en: "Review statements and login history for the next few weeks. Report any unexpected transaction to your provider immediately.",
      fr: "Consultez vos relevés et l'historique de connexion pendant les prochaines semaines. Signalez immédiatement toute transaction inattendue.",
      ar: "راجع كشوف الحساب وسجل الدخول خلال الأسابيع القادمة. أبلغ مزود الخدمة فورًا عن أي معاملة غير متوقعة.",
    },
  },
];

export function buildActions(
  lang: Lang,
  risk: RiskAssessment,
  findings: Finding[],
  techniques: TechniqueId[],
  hasUrl: boolean,
  verifiedMatch: boolean,
): RecommendedAction[] {
  const techniqueSet = new Set(techniques);
  const findingIds = new Set(findings.map((finding) => finding.id));
  const hasAttachment = findingIds.has("dangerous_attachment");
  const context: ActionContext = {
    level: risk.level,
    category: risk.category,
    techniques: techniqueSet,
    findingIds,
    hasUrl: hasUrl || hasAttachment,
    hasAttachment,
    verifiedMatch,
  };

  const priorityOrder: Record<RecommendedAction["priority"], number> = {
    immediate: 0,
    recommended: 1,
    if_compromised: 2,
  };

  return ACTION_DEFS.filter((definition) => definition.when(context))
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 8)
    .map((definition) => ({
      id: definition.id,
      title: pick(definition.title, lang),
      description: pick(definition.description, lang),
      priority: definition.priority,
    }));
}

function listFormat(lang: Lang, items: string[]) {
  if (items.length === 0) return "";
  try {
    return new Intl.ListFormat(lang === "ar" ? "ar" : lang, {
      style: "long",
      type: "conjunction",
    }).format(items);
  } catch {
    return items.join(", ");
  }
}

export function buildDeterministicNarrative(input: {
  lang: Lang;
  risk: RiskAssessment;
  findings: Finding[];
  urlIntel?: UrlIntelligence;
  verifiedMatch: boolean;
  contentType: ContentType;
}): { summary: string; explanation: string } {
  const { lang, risk, findings, urlIntel, verifiedMatch } = input;
  const count = findings.length;
  const top = listFormat(
    lang,
    findings.slice(0, 3).map((finding) => `“${finding.title}”`),
  );
  const category = risk.categoryLabel;

  let summary: string;
  if (verifiedMatch) {
    summary =
      lang === "fr"
        ? `Un service de renseignement a signalé l'URL soumise comme malveillante. En plus de cette correspondance vérifiée, ${count} indicateur(s) observable(s) ont été relevés. Traitez ce contenu comme dangereux et n'interagissez pas avec lui.`
        : lang === "ar"
          ? `أبلغت خدمة استخبارات عن الرابط المرسل بوصفه خبيثًا. إضافة إلى هذه المطابقة الموثقة، رُصد ${count} مؤشرًا قابلًا للملاحظة. تعامل مع هذا المحتوى كخطر ولا تتفاعل معه.`
          : `A threat-intelligence service flagged the submitted URL as malicious. In addition to that verified match, ${count} observable indicator(s) were found. Treat this content as dangerous and do not interact with it.`;
  } else if (count === 0) {
    summary =
      lang === "fr"
        ? "Aucun indicateur d'arnaque connu n'a été détecté dans ce contenu. Ce n'est pas une garantie de sécurité : de nouvelles arnaques et des messages soignés peuvent échapper aux règles. Vérifiez toute demande inattendue par un canal indépendant."
        : lang === "ar"
          ? "لم يُكتشف أي مؤشر احتيال معروف في هذا المحتوى. هذا ليس ضمانًا للسلامة: قد تفلت عمليات الاحتيال الجديدة والرسائل المتقنة من القواعد. تحقق من أي طلب غير متوقع عبر قناة مستقلة."
          : "No known scam indicators were detected in this content. This is not a guarantee of safety: new scams and carefully written messages can evade rule-based checks. Verify any unexpected request through an independent channel.";
  } else if (risk.level === "critical") {
    summary =
      lang === "fr"
        ? `${count} indicateurs compatibles avec ${category} ont été relevés, dont ${top}. La combinaison correspond à un schéma d'arnaque à forte confiance. Considérez ce contenu comme dangereux et n'agissez pas.`
        : lang === "ar"
          ? `رُصد ${count} مؤشرًا متوافقًا مع ${category}، منها ${top}. التركيبة تطابق نمط احتيال عالي الثقة. اعتبر هذا المحتوى خطرًا ولا تتصرف بناءً عليه.`
          : `${count} indicators consistent with ${category} were found, including ${top}. The combination matches a high-confidence scam pattern. Treat this content as unsafe and do not act on it.`;
  } else if (risk.level === "high") {
    summary =
      lang === "fr"
        ? `${count} signaux forts compatibles avec ${category} ont été relevés, dont ${top}. Le contenu suit de près des schémas de fraude connus. Vérifiez indépendamment avant toute action.`
        : lang === "ar"
          ? `رُصد ${count} إشارة قوية متوافقة مع ${category}، منها ${top}. المحتوى يتبع عن قرب أنماط احتيال معروفة. تحقق باستقلال قبل أي إجراء.`
          : `${count} strong signals consistent with ${category} were found, including ${top}. The content closely follows known fraud patterns. Verify independently before acting.`;
  } else if (risk.level === "medium") {
    summary =
      lang === "fr"
        ? `${count} indicateurs suspects ont été relevés, dont ${top}. Le schéma évoque ${category}, mais les preuves disponibles ne sont pas concluantes. Restez prudent et vérifiez l'expéditeur.`
        : lang === "ar"
          ? `رُصد ${count} مؤشرًا مشبوهًا، منها ${top}. النمط يوحي بـ${category}، لكن الأدلة المتاحة غير حاسمة. توخَّ الحذر وتحقق من المرسل.`
          : `${count} suspicious indicators were found, including ${top}. The pattern is consistent with ${category}, but the available evidence is not conclusive. Proceed with caution and verify the sender.`;
  } else {
    summary =
      lang === "fr"
        ? `Seuls ${count} signaux contextuels faibles ont été détectés (${top}). Cela ne suffit pas à classer le contenu comme frauduleux, mais vérifiez toute demande inattendue par un canal indépendant.`
        : lang === "ar"
          ? `لوحظت ${count} إشارة سياقية ضعيفة فقط (${top}). لا يكفي ذلك لتصنيف المحتوى كاحتيال، لكن تحقق من أي طلب غير متوقع عبر قناة مستقلة.`
          : `Only ${count} weak contextual signal(s) were detected (${top}). That is not enough to classify the content as fraudulent, but verify any unexpected request through an independent channel.`;
  }

  const families = new Set(
    findings.flatMap((finding) => finding.techniqueIds),
  ).size;

  const paragraphs: string[] = [];

  if (count > 0) {
    const topTitles = listFormat(
      lang,
      findings.slice(0, 4).map((finding) => `“${finding.title}”`),
    );
    paragraphs.push(
      lang === "fr"
        ? `L'analyse a identifié ${count} indicateur(s) distinct(s) répartis dans ${families} famille(s) de techniques. Les plus significatifs sont ${topTitles}. Pris isolément, certains apparaissent aussi dans des communications légitimes ; réunis, ils reproduisent la structure de ${category}, où la pression et une demande précise servent à contourner la vérification.`
        : lang === "ar"
          ? `حدد التحليل ${count} مؤشرًا مستقلًا موزعة على ${families} عائلة من الأساليب. أبرزها ${topTitles}. بعضها يظهر منفردًا في تواصل مشروع، لكن اجتماعها يعيد إنتاج بنية ${category} حيث يُستخدم الضغط وطلب محدد لتجاوز التحقق.`
          : `The analysis identified ${count} distinct indicator(s) across ${families} technique families. The most significant are ${topTitles}. Individually, some of these patterns also appear in legitimate communication; together, they reproduce the structure of ${category}, where pressure and a specific request are used to bypass verification.`,
    );
  } else {
    paragraphs.push(
      lang === "fr"
        ? "Aucune règle du catalogue n'a été déclenchée. Le texte ne contient pas les formulations, demandes ou structures techniques associées aux campagnes connues. Cela ne certifie pas la légitimité de l'expéditeur : les arnaques nouvelles ou très ciblées peuvent ne pas correspondre au catalogue."
        : lang === "ar"
          ? "لم تُفعّل أي قاعدة من الكتالوج. لا يحتوي النص على الصيغ أو الطلبات أو البنى التقنية المرتبطة بالحملات المعروفة. هذا لا يشهد بشرعية المرسل: قد لا تتوافق عمليات الاحتيال الجديدة أو الموجهة بدقة مع الكتالوج."
          : "None of the catalog rules were triggered. The text does not contain the phrasing, requests or technical structures associated with known campaigns. That does not certify the sender: novel or highly targeted scams may fall outside the catalog.",
    );
  }

  if (urlIntel) {
    const age =
      urlIntel.registry?.ageDays !== undefined
        ? lang === "fr"
          ? `enregistré il y a ${urlIntel.registry.ageDays} jour(s)`
          : lang === "ar"
            ? `مسجل قبل ${urlIntel.registry.ageDays} يوم`
            : `registered ${urlIntel.registry.ageDays} day(s) ago`
        : lang === "fr"
          ? "d'âge inconnu (registre indisponible)"
          : lang === "ar"
            ? "عمره غير معروف (السجل غير متاح)"
            : "of unknown age (registry unavailable)";
    const tls =
      urlIntel.tls?.valid === true
        ? lang === "fr"
          ? "Le certificat TLS est approuvé."
          : lang === "ar"
            ? "شهادة TLS موثوقة."
            : "The TLS certificate is trusted."
        : lang === "fr"
          ? "Le certificat TLS n'a pas pu être validé."
          : lang === "ar"
            ? "تعذر التحقق من شهادة TLS."
            : "The TLS certificate could not be validated.";
    const verified = verifiedMatch
      ? lang === "fr"
        ? " Une correspondance vérifiée a été renvoyée par un service de renseignement."
        : lang === "ar"
          ? " أُعيدت مطابقة موثقة من خدمة استخبارات."
          : " A verified match was returned by a threat-intelligence service."
      : "";
    paragraphs.push(
      lang === "fr"
        ? `Le domaine ${urlIntel.domain ?? urlIntel.host} est ${age}. ${tls}${verified} Nous n'avons pas ouvert la page ni exécuté son contenu : l'URL a été traitée comme une donnée non fiable.`
        : lang === "ar"
          ? `النطاق ${urlIntel.domain ?? urlIntel.host} ${age}. ${tls}${verified} لم نفتح الصفحة ولم نشغّل محتواها: عُومل الرابط كبيانات غير موثوقة.`
          : `The domain ${urlIntel.domain ?? urlIntel.host} is ${age}. ${tls}${verified} We did not open the page or execute its content: the URL was treated as untrusted data.`,
    );
  }

  paragraphs.push(
    lang === "fr"
      ? "Cette évaluation combine des motifs textuels observables, des enregistrements de registre, DNS et de certificat lorsqu'ils sont disponibles, et éventuellement une narration assistée par IA. Les correspondances de motifs sont des indicateurs, pas des preuves. L'absence de correspondance dans un service de renseignement ne certifie pas qu'un site est sûr. Pour toute décision importante, confirmez avec l'organisation via son application officielle ou son numéro publié."
      : lang === "ar"
        ? "يجمع هذا التقييم بين أنماط نصية قابلة للملاحظة، وسجلات النطاق وDNS والشهادة عند توفرها، وربما سردًا مساعدًا بالذكاء الاصطناعي. مطابقات الأنماط مؤشرات وليست أدلة. وغياب المطابقة في خدمة استخبارات لا يشهد بأن الموقع آمن. للقرارات المهمة، تحقق مع الجهة عبر تطبيقها الرسمي أو رقمها المنشور."
        : "This assessment combines observable text patterns, registry/DNS/certificate records where available, and optionally an AI-assisted narrative. Pattern matches are indicators, not proof. The absence of a threat-intelligence match does not certify that a site is safe. For high-stakes decisions, confirm with the organisation through its official app or published phone number.",
  );

  return { summary, explanation: paragraphs.join("\n\n") };
}

export function buildTechniques(
  lang: Lang,
  techniques: TechniqueId[],
) {
  return Array.from(new Set(techniques)).map((id) => ({
    id,
    name: pick(TECHNIQUES[id].name, lang),
    description: pick(TECHNIQUES[id].description, lang),
    evidenceClass: "technical_indicator" as const,
  }));
}
