import type {
  ContentType,
  EvidenceClass,
  Lang,
  Localized,
  Severity,
  ThreatCategory,
} from "./types";

export type TechniqueId =
  | "urgency"
  | "authority"
  | "fear"
  | "greed"
  | "scarcity"
  | "secrecy"
  | "credential_theft"
  | "payment_redirection"
  | "impersonation"
  | "remote_access"
  | "familiarity"
  | "social_proof"
  | "curiosity"
  | "isolation";

export interface IndicatorDef {
  id: string;
  severity: Severity;
  weight: number;
  category: ThreatCategory;
  techniques: TechniqueId[];
  title: Localized;
  description: Localized;
  patterns: string[];
  maxHits?: number;
  appliesTo?: ContentType[];
}

export function pick(value: Localized, lang: Lang): string {
  return value[lang] || value.en;
}

export const TECHNIQUES: Record<
  TechniqueId,
  { name: Localized; description: Localized }
> = {
  urgency: {
    name: {
      en: "Urgency and time pressure",
      fr: "Urgence et pression temporelle",
      ar: "الإلحاح والضغط الزمني",
    },
    description: {
      en: "The message pushes you to act before you can verify the claim or consult someone you trust.",
      fr: "Le message vous pousse à agir avant de pouvoir vérifier l'information ou consulter une personne de confiance.",
      ar: "تدفعك الرسالة إلى التصرف قبل أن تتمكن من التحقق أو استشارة شخص تثق به.",
    },
  },
  authority: {
    name: {
      en: "Authority impersonation",
      fr: "Usurpation d'autorité",
      ar: "انتحال السلطة",
    },
    description: {
      en: "A bank, company, government body or senior colleague is invoked to make resistance feel pointless.",
      fr: "Une banque, une entreprise, un organisme public ou un supérieur est invoqué pour rendre toute résistance difficile.",
      ar: "يُستدعى بنك أو شركة أو جهة حكومية أو مسؤول أعلى لجعل الاعتراض يبدو بلا جدوى.",
    },
  },
  fear: {
    name: {
      en: "Fear and intimidation",
      fr: "Peur et intimidation",
      ar: "الخوف والترهيب",
    },
    description: {
      en: "Threats of loss, suspension, fines or legal action are used to override careful thinking.",
      fr: "Des menaces de perte, de suspension, d'amende ou de poursuites servent à court-circuiter la réflexion.",
      ar: "تُستخدم تهديدات بالخسارة أو التعليق أو الغرامات أو الملاحقة القانونية لتجاوز التفكير المتأني.",
    },
  },
  greed: {
    name: {
      en: "Greed and easy money",
      fr: "Appât du gain",
      ar: "الطمع والربح السهل",
    },
    description: {
      en: "An unusually large reward, salary or return is offered with little effort or risk.",
      fr: "Une récompense, un salaire ou un rendement anormalement élevé est proposé avec peu d'effort ou de risque.",
      ar: "يُعرض مكافأة أو راتب أو عائد كبير بشكل غير معتاد مقابل جهد أو مخاطرة قليلة.",
    },
  },
  scarcity: {
    name: {
      en: "Scarcity and exclusivity",
      fr: "Rareté et exclusivité",
      ar: "الندرة والحصرية",
    },
    description: {
      en: "Limited slots, exclusive access or a closing window discourage comparison and delay.",
      fr: "Des places limitées, un accès exclusif ou une fenêtre qui se ferme découragent la comparaison et l'attente.",
      ar: "تقلل المقاعد المحدودة أو الوصول الحصري أو نافذة الإغلاق من فرص المقارنة والتأني.",
    },
  },
  secrecy: {
    name: {
      en: "Secrecy and isolation",
      fr: "Secret et isolement",
      ar: "السرية والعزلة",
    },
    description: {
      en: "You are told to keep the conversation confidential or not to tell family, staff or your bank.",
      fr: "On vous demande de garder la conversation confidentielle ou de ne rien dire à vos proches, à vos collègues ou à votre banque.",
      ar: "يُطلب منك إبقاء المحادثة سرية أو عدم إخبار العائلة أو الزملاء أو البنك.",
    },
  },
  credential_theft: {
    name: {
      en: "Credential harvesting",
      fr: "Collecte d'identifiants",
      ar: "جمع بيانات الدخول",
    },
    description: {
      en: "Passwords, PINs, one-time codes or card details are requested through an unofficial channel.",
      fr: "Des mots de passe, codes PIN, codes à usage unique ou données de carte sont demandés par un canal non officiel.",
      ar: "تُطلب كلمات المرور أو الرموز السرية أو رموز الاستخدام الواحد أو بيانات البطاقة عبر قناة غير رسمية.",
    },
  },
  payment_redirection: {
    name: {
      en: "Payment redirection",
      fr: "Détournement de paiement",
      ar: "إعادة توجيه الدفع",
    },
    description: {
      en: "Money is directed to an unusual method or account that is hard to reverse and hard to trace.",
      fr: "L'argent est orienté vers un moyen ou un compte inhabituel, difficile à annuler et à tracer.",
      ar: "يُوجَّه المال إلى وسيلة أو حساب غير معتاد يصعب استرداده أو تتبعه.",
    },
  },
  impersonation: {
    name: {
      en: "Brand or identity impersonation",
      fr: "Usurpation de marque ou d'identité",
      ar: "انتحال العلامة التجارية أو الهوية",
    },
    description: {
      en: "The sender borrows the name, logo or tone of a trusted organisation without proving it is genuine.",
      fr: "L'expéditeur emprunte le nom, le logo ou le ton d'une organisation de confiance sans prouver son authenticité.",
      ar: "يستعير المرسل اسم أو شعار أو أسلوب جهة موثوقة دون إثبات أنه جهة حقيقية.",
    },
  },
  remote_access: {
    name: {
      en: "Remote-access manipulation",
      fr: "Manipulation pour accès à distance",
      ar: "التلاعب للوصول عن بُعد",
    },
    description: {
      en: "You are asked to install software that would let a stranger view or control your device.",
      fr: "On vous demande d'installer un logiciel permettant à un inconnu de voir ou de contrôler votre appareil.",
      ar: "يُطلب منك تثبيت برنامج يتيح لشخص غريب رؤية جهازك أو التحكم فيه.",
    },
  },
  familiarity: {
    name: {
      en: "False familiarity",
      fr: "Fausse proximité",
      ar: "الألفة المزيفة",
    },
    description: {
      en: "Personal or emotional language is used to bypass professional scepticism.",
      fr: "Un langage personnel ou émotionnel est utilisé pour contourner le scepticisme professionnel.",
      ar: "تُستخدم لغة شخصية أو عاطفية لتجاوز الحذر المهني.",
    },
  },
  social_proof: {
    name: {
      en: "Fabricated social proof",
      fr: "Preuve sociale inventée",
      ar: "دليل اجتماعي مزيف",
    },
    description: {
      en: "Claims about other users, testimonials or official partnerships create false credibility.",
      fr: "Des affirmations sur d'autres utilisateurs, des témoignages ou des partenariats officiels créent une fausse crédibilité.",
      ar: "تخلق ادعاءات عن مستخدمين آخرين أو شهادات أو شراكات رسمية مصداقية زائفة.",
    },
  },
  curiosity: {
    name: {
      en: "Curiosity bait",
      fr: "Appât de curiosité",
      ar: "إثارة الفضول",
    },
    description: {
      en: "A vague but intriguing notification tempts you to open an attachment or link.",
      fr: "Une notification vague mais intrigante vous incite à ouvrir une pièce jointe ou un lien.",
      ar: "إشعار غامض لكنه مثير للفضول يدفعك لفتح مرفق أو رابط.",
    },
  },
  isolation: {
    name: {
      en: "Isolation from advisers",
      fr: "Isolement des conseillers",
      ar: "العزل عن المستشارين",
    },
    description: {
      en: "The sender tries to keep you away from bank staff, IT, family or anyone who could verify the request.",
      fr: "L'expéditeur tente de vous éloigner du personnel bancaire, de l'informatique, de votre famille ou de toute personne pouvant vérifier la demande.",
      ar: "يحاول المرسل إبعادك عن موظفي البنك أو تقنية المعلومات أو العائلة أو أي شخص يمكنه التحقق من الطلب.",
    },
  },
};

export const CATEGORY_LABELS: Record<ThreatCategory, Localized> = {
  phishing: { en: "Phishing", fr: "Hameçonnage", ar: "التصيد الاحتيالي" },
  smishing: {
    en: "SMS phishing",
    fr: "Hameçonnage par SMS",
    ar: "التصيد عبر الرسائل النصية",
  },
  malicious_url: {
    en: "Malicious URL",
    fr: "URL malveillante",
    ar: "رابط خبيث",
  },
  fake_website: {
    en: "Fake website",
    fr: "Site frauduleux",
    ar: "موقع مزيف",
  },
  giveaway_scam: {
    en: "Giveaway scam",
    fr: "Arnaque aux cadeaux",
    ar: "احتيال الجوائز",
  },
  job_scam: {
    en: "Job scam",
    fr: "Arnaque à l'emploi",
    ar: "احتيال التوظيف",
  },
  investment_fraud: {
    en: "Investment fraud",
    fr: "Fraude à l'investissement",
    ar: "احتيال الاستثمار",
  },
  payment_fraud: {
    en: "Payment fraud",
    fr: "Fraude au paiement",
    ar: "احتيال الدفع",
  },
  impersonation: {
    en: "Impersonation",
    fr: "Usurpation d'identité",
    ar: "انتحال الهوية",
  },
  social_engineering: {
    en: "Social engineering",
    fr: "Ingénierie sociale",
    ar: "الهندسة الاجتماعية",
  },
  unknown: { en: "Unclassified", fr: "Non classé", ar: "غير مصنف" },
};

export const SEVERITY_LABELS: Record<Severity, Localized> = {
  low: { en: "Low", fr: "Faible", ar: "منخفض" },
  medium: { en: "Medium", fr: "Moyen", ar: "متوسط" },
  high: { en: "High", fr: "Élevé", ar: "مرتفع" },
  critical: { en: "Critical", fr: "Critique", ar: "حرج" },
};

export const LEVEL_LABELS: Record<Severity, Localized> = {
  low: { en: "Low risk", fr: "Risque faible", ar: "مخاطر منخفضة" },
  medium: { en: "Medium risk", fr: "Risque moyen", ar: "مخاطر متوسطة" },
  high: { en: "High risk", fr: "Risque élevé", ar: "مخاطر مرتفعة" },
  critical: { en: "Critical risk", fr: "Risque critique", ar: "مخاطر حرجة" },
};

export const EVIDENCE_LABELS: Record<EvidenceClass, Localized> = {
  verified_intel: {
    en: "Verified intelligence",
    fr: "Renseignement vérifié",
    ar: "استخبارات موثقة",
  },
  technical_indicator: {
    en: "Observable indicator",
    fr: "Indicateur observable",
    ar: "مؤشر قابل للملاحظة",
  },
  ai_assessment: {
    en: "AI assessment",
    fr: "Évaluation de l'IA",
    ar: "تقييم الذكاء الاصطناعي",
  },
  unverified: {
    en: "Unverified suspicion",
    fr: "Soupçon non vérifié",
    ar: "شك غير موثق",
  },
};

export const CONFIDENCE_LABELS = {
  low: { en: "Low confidence", fr: "Confiance faible", ar: "ثقة منخفضة" },
  medium: {
    en: "Moderate confidence",
    fr: "Confiance modérée",
    ar: "ثقة متوسطة",
  },
  high: { en: "High confidence", fr: "Confiance élevée", ar: "ثقة عالية" },
} as const;

export const CONTENT_TYPE_LABELS: Record<ContentType, Localized> = {
  message: { en: "SMS / WhatsApp", fr: "SMS / WhatsApp", ar: "رسالة نصية / واتساب" },
  email: { en: "Email", fr: "E-mail", ar: "بريد إلكتروني" },
  url: { en: "URL / Website", fr: "URL / Site web", ar: "رابط / موقع" },
  offer: { en: "Offer / Giveaway", fr: "Offre / Cadeau", ar: "عرض / جائزة" },
  job: { en: "Job offer", fr: "Offre d'emploi", ar: "عرض عمل" },
  investment: {
    en: "Investment pitch",
    fr: "Proposition d'investissement",
    ar: "عرض استثماري",
  },
  payment: {
    en: "Payment request",
    fr: "Demande de paiement",
    ar: "طلب دفع",
  },
  social: {
    en: "Social engineering",
    fr: "Ingénierie sociale",
    ar: "هندسة اجتماعية",
  },
};

/**
 * The indicator catalog is deliberately transparent: each rule maps to one
 * observable pattern, a severity, and a bounded weight. The risk score is a
 * deterministic function of these weights (see score.ts), never an LLM output.
 */
export const INDICATORS: IndicatorDef[] = [
  {
    id: "urgency",
    severity: "medium",
    weight: 8,
    category: "social_engineering",
    techniques: ["urgency"],
    title: {
      en: "Urgency and time pressure",
      fr: "Urgence et pression temporelle",
      ar: "إلحاح وضغط زمني",
    },
    description: {
      en: "The content pushes for immediate action. Genuine institutions rarely ask you to decide within minutes.",
      fr: "Le contenu exige une action immédiate. Les institutions légitimes demandent rarement une décision en quelques minutes.",
      ar: "يدفع المحتوى إلى التصرف الفوري. نادرًا ما تطلب المؤسسات الموثوقة قرارًا خلال دقائق.",
    },
    patterns: [
      String.raw`\b(urgent|urgency|immediately|act now|right away|without delay|within \d{1,3} ?(?:hours?|hrs?|minutes?|mins?)|final warning|last chance|last warning|expires? (?:today|tonight|soon|in \d+)|time[- ]sensitive|don'?t (?:delay|wait)|limited time)\b`,
      String.raw`\b(urgent|imm[ée]diatement|tout de suite|sans d[ée]lai|dans les \d{1,3} ?(?:heures?|h|minutes?|min)|dernier avertissement|derni[èe]re chance|expire (?:aujourd'?hui|ce soir|bient[ôo]t)|ne (?:pas )?(?:tarder|attendez)|temps limit[ée])\b`,
      String.raw`(عاجل|عاجلة|فورا|فورًا|حالا|حالًا|خلال \d+ ?(?:ساعة|ساعات|دقيقة|دقائق)|تحذير أخير|آخر فرصة|آخر تحذير|لا تتأخر|لا تنتظر|وقت محدود|ينتهي (?:اليوم|قريبا|قريبًا))`,
    ],
  },
  {
    id: "password_request",
    severity: "critical",
    weight: 20,
    category: "phishing",
    techniques: ["credential_theft", "impersonation"],
    title: {
      en: "Password or card credentials requested",
      fr: "Mot de passe ou données de carte demandés",
      ar: "طلب كلمة مرور أو بيانات بطاقة",
    },
    description: {
      en: "No legitimate bank, platform or employer needs your password, PIN, CVV or full card number in a message.",
      fr: "Aucune banque, plateforme ou employeur légitime ne demande votre mot de passe, code PIN, CVV ou numéro de carte complet par message.",
      ar: "لا يحتاج أي بنك أو منصة أو جهة عمل شرعية إلى كلمة المرور أو الرمز السري أو CVV أو رقم البطاقة الكامل في رسالة.",
    },
    patterns: [
      String.raw`\b(?:password|passcode|login password|pin code|your pin|cvv|card number|security code|login credentials)\b`,
      String.raw`\b(?:mot de passe|code pin|code confidentiel|cvv|num[ée]ro de carte|identifiants|donn[ée]es de carte)\b`,
      String.raw`(كلمة المرور|كلمة السر|الرمز السري|رمز الدخول|بيانات الدخول|الرقم السري|رقم البطاقة|رمز الأمان)`,
    ],
  },
  {
    id: "otp_request",
    severity: "critical",
    weight: 19,
    category: "phishing",
    techniques: ["credential_theft", "urgency"],
    title: {
      en: "One-time code or OTP requested",
      fr: "Code à usage unique ou OTP demandé",
      ar: "طلب رمز استخدام واحد أو OTP",
    },
    description: {
      en: "A one-time code is the last lock on your account. Sharing it hands over control, even if you keep your password.",
      fr: "Un code à usage unique est le dernier verrou de votre compte. Le partager transfère le contrôle, même si vous gardez votre mot de passe.",
      ar: "رمز الاستخدام الواحد هو القفل الأخير لحسابك. مشاركته تسلّم السيطرة حتى لو احتفظت بكلمة المرور.",
    },
    patterns: [
      String.raw`\b(?:one[- ]?time (?:code|password|pin)|otp|verification code|verification pin|2fa code|two[- ]factor code|code (?:we|i) (?:just )?(?:sent|texted)|security code you received)\b`,
      String.raw`\b(?:code (?:de )?v[ée]rification|code [àa] usage unique|code otp|code 2fa|code de s[ée]curit[ée]|code que (?:vous )?(?:venez de recevoir|nous avons envoy[ée]))\b`,
      String.raw`(رمز التحقق|رمز التأكيد|رمز لمرة واحدة|رمز otp|رمز المصادقة|الرمز الذي (?:أرسلناه|استلمته))`,
    ],
  },
  {
    id: "account_threat",
    severity: "high",
    weight: 12,
    category: "phishing",
    techniques: ["fear", "urgency", "impersonation"],
    title: {
      en: "Account suspension or security alert",
      fr: "Suspension de compte ou alerte de sécurité",
      ar: "تعليق الحساب أو تنبيه أمني",
    },
    description: {
      en: "A suspended, blocked or locked account is a common pretext to make you click a link and log in.",
      fr: "Un compte suspendu, bloqué ou verrouillé est un prétexte courant pour vous faire cliquer sur un lien et vous connecter.",
      ar: "الحساب المعلّق أو المحظور أو المقفل ذريعة شائعة لدفعك للنقر على رابط وتسجيل الدخول.",
    },
    patterns: [
      String.raw`\b(?:account|profile|card|membership) (?:has been |is |will be )?(?:suspended|blocked|locked|closed|deactivated|restricted)|suspend(?:ed|ing) (?:your )?(?:account|access)|permanently (?:closed|blocked)|unusual activity|security alert\b`,
      String.raw`\b(?:compte|profil|carte|abonnement) (?:a [ée]t[ée] |est |sera )?(?:suspendu|bloqu[ée]|ferm[ée]|d[ée]sactiv[ée]|restreint)|activit[ée] inhabituelle|alerte de s[ée]curit[ée]|connexion suspecte\b`,
      String.raw`(?:تم|سيتم) (?:تعليق|إغلاق|تجميد|حظر) (?:حسابك|بطاقتك)|نشاط غير عادي|نشاط مشبوه|تنبيه أمني|تم تقييد حسابك`,
    ],
  },
  {
    id: "payment_request",
    severity: "high",
    weight: 15,
    category: "payment_fraud",
    techniques: ["payment_redirection", "urgency"],
    title: {
      en: "Money transfer or payment request",
      fr: "Demande de virement ou de paiement",
      ar: "طلب تحويل أو دفع مبلغ",
    },
    description: {
      en: "The message asks you to move money. Bank transfers and irreversible payment methods are heavily used by fraudsters.",
      fr: "Le message vous demande de transférer de l'argent. Les virements et moyens de paiement irréversibles sont très utilisés par les fraudeurs.",
      ar: "تطلب الرسالة تحويل أموال. يستخدم المحتالون بكثافة التحويلات البنكية ووسائل الدفع غير القابلة للاسترداد.",
    },
    patterns: [
      String.raw`\b(?:send|transfer|wire|remit|deposit|pay) (?:me |us |the )?(?:money|funds|amount|payment|invoice)\b|\bwire transfer\b|\bbank transfer\b|\bwestern union\b|\bmoneygram\b|\bcash ?app\b|\bzelle\b|\bvenmo\b|\bfriends and family\b|\bbank details\b`,
      String.raw`\b(?:envoyer|virer|transf[ée]rer|d[ée]poser|payer) (?:de l'argent|les fonds|le montant|un paiement|la facture)\b|\bvirement bancaire\b|\bwestern union\b|\bmoneygram\b|\bcoordonn[ée]es bancaires\b`,
      String.raw`(?:أرسل|حوّل|تحويل|ادفع|إيداع) (?:المال|المبلغ|الأموال|الدفعة|الفاتورة)|حوالة بنكية|ويسترن يونيون|بيانات البنك|رقم الحساب`,
    ],
  },
  {
    id: "gift_card_payment",
    severity: "high",
    weight: 16,
    category: "payment_fraud",
    techniques: ["payment_redirection", "secrecy"],
    title: {
      en: "Gift card payment requested",
      fr: "Paiement par carte cadeau demandé",
      ar: "طلب دفع ببطاقة هدايا",
    },
    description: {
      en: "Gift cards are a preferred fraud currency because they are instant, irreversible and hard to trace.",
      fr: "Les cartes cadeaux sont une monnaie de fraude privilégiée : instantanées, irréversibles et difficiles à tracer.",
      ar: "بطاقات الهدايا عملة احتيال مفضلة لأنها فورية وغير قابلة للاسترداد ويصعب تتبعها.",
    },
    patterns: [
      String.raw`\b(?:gift|itunes|apple|google play|steam|amazon|prepaid|vanilla) (?:card|voucher)s?\b|\bgift ?card code\b`,
      String.raw`\bcartes? cadeau(?:x)?\b|\bbons? (?:pr[ée]pay[ée]|amazon|google play|itunes)\b|\bcode de carte cadeau\b`,
      String.raw`بطاق(?:ة|ات) هدايا|بطاقة جوجل بلاي|بطاقة آيتونز|بطاقة أمازون|رصيد بطاقة`,
    ],
  },
  {
    id: "crypto_payment",
    severity: "high",
    weight: 15,
    category: "investment_fraud",
    techniques: ["payment_redirection", "greed"],
    title: {
      en: "Cryptocurrency payment or wallet",
      fr: "Paiement ou portefeuille en cryptomonnaie",
      ar: "دفع أو محفظة عملات رقمية",
    },
    description: {
      en: "Crypto transfers are irreversible and a hallmark of investment fraud and ransom demands.",
      fr: "Les transferts en cryptomonnaie sont irréversibles et caractéristiques des fraudes à l'investissement et des demandes de rançon.",
      ar: "تحويلات العملات الرقمية غير قابلة للاسترداد وهي سمة بارزة لاحتيال الاستثمار ومطالب الفدية.",
    },
    patterns: [
      String.raw`\b(?:bitcoin|btc|usdt|tether|ethereum|eth|usdc|binance|trust wallet|metamask|crypto wallet|digital wallet)\b`,
      String.raw`\b(?:bitcoin|btc|usdt|tether|ethereum|crypto|portefeuille num[ée]rique|binance)\b`,
      String.raw`(بيتكوين|عملة رقمية|عملات رقمية|محفظة رقمية|تيثر|إيثريوم|بينانس)`,
    ],
  },
  {
    id: "prize_claim",
    severity: "high",
    weight: 12,
    category: "giveaway_scam",
    techniques: ["greed", "scarcity", "curiosity"],
    title: {
      en: "Prize, lottery or giveaway claim",
      fr: "Gain, loterie ou cadeau à réclamer",
      ar: "مطالبة بجائزة أو يانصيب أو هدية",
    },
    description: {
      en: "Unexpected wins are a classic lure. Real promotions do not require a fee, OTP or bank login to release a prize.",
      fr: "Les gains inattendus sont un leurre classique. Une promotion réelle ne demande ni frais, ni OTP, ni identifiants bancaires pour remettre un prix.",
      ar: "المكاسب غير المتوقعة طُعم كلاسيكي. العروض الحقيقية لا تطلب رسومًا أو رمز OTP أو بيانات بنكية لتسليم الجائزة.",
    },
    patterns: [
      String.raw`\b(?:congratulations|congrats)[!,.]? (?:you(?:'ve| have)? )?(?:won|been selected)|you (?:have |'ve )?won\b|\bwinner\b|\blottery\b|\bgiveaway\b|\bprize\b|\bclaim your (?:reward|prize|gift)\b|\bfree (?:iphone|gift|trip|vacation)\b|\bselected (?:as a )?winner\b`,
      String.raw`\bf[ée]licitations[!,.]? (?:vous avez gagn[ée]|gagnant)\b|\bvous avez gagn[ée]\b|\bgagnant\b|\bloterie\b|\bconcours\b|\bprix\b|\br[ée]clamez (?:votre )?(?:prix|cadeau|r[ée]compense)\b|\biphone gratuit\b|\bvoyage gratuit\b`,
      String.raw`(?:مبروك|تهانينا)[!،.]? (?:لقد فزت|أنت الفائز)|لقد فزت|الفائز|يانصيب|سحب|جائزة|استلم جائزتك|اربح (?:آيفون|جائزة)|هدية مجانية`,
    ],
  },
  {
    id: "job_lure",
    severity: "high",
    weight: 11,
    category: "job_scam",
    techniques: ["greed", "scarcity"],
    title: {
      en: "Unrealistic job or earning offer",
      fr: "Offre d'emploi ou de revenus irréaliste",
      ar: "عرض عمل أو دخل غير واقعي",
    },
    description: {
      en: "High pay for minimal experience, hiring purely over chat, or vague online tasks are common job-scam patterns.",
      fr: "Une rémunération élevée sans expérience, un recrutement uniquement par messagerie ou des tâches en ligne vagues sont des schémas fréquents d'arnaque à l'emploi.",
      ar: "الراتب المرتفع دون خبرة، أو التوظيف عبر الدردشة فقط، أو المهام الغامضة عبر الإنترنت أنماط شائعة لاحتيال التوظيف.",
    },
    patterns: [
      String.raw`\b(?:work from home|remote (?:job|position)|earn (?:up to )?\$?\d[\d,.]* ?(?:per|/|a) ?(?:day|week|hour)|no experience (?:needed|required|necessary)|hiring immediately|part[- ]time online|data entry (?:job|position)|package (?:forwarding|reshipping)|mystery shopper)\b`,
      String.raw`\b(?:travail [àa] domicile|t[ée]l[ée]travail|gagner (?:jusqu'[àa] )?\d[\d .,]* ?(?:€|\$)? ?(?:par|/|le) ?(?:jour|semaine|heure)|sans exp[ée]rience|recrutement imm[ée]diat|emploi en ligne|saisie de donn[ée]es|client myst[èe]re)\b`,
      String.raw`(عمل من المنزل|وظيفة عن بعد|اربح (?:حتى )?\d+ ?(?:دولار|درهم|يورو)? ?(?:يوميا|يوميًا|أسبوعيا|في اليوم|في الأسبوع)|بدون خبرة|توظيف فوري|عمل عبر الإنترنت|إدخال بيانات)`,
    ],
  },
  {
    id: "recruitment_fee",
    severity: "critical",
    weight: 17,
    category: "job_scam",
    techniques: ["payment_redirection", "greed"],
    title: {
      en: "Upfront fee for a job or training",
      fr: "Frais initiaux pour un emploi ou une formation",
      ar: "رسوم مسبقة مقابل عمل أو تدريب",
    },
    description: {
      en: "Employers pay you. Any fee for training, equipment, a background check or onboarding is a strong scam signal.",
      fr: "Un employeur vous paie. Des frais de formation, d'équipement, de vérification ou d'intégration sont un signal fort d'arnaque.",
      ar: "صاحب العمل يدفع لك. أي رسوم للتدريب أو المعدات أو التحقق أو بدء العمل مؤشر قوي على الاحتيال.",
    },
    patterns: [
      String.raw`\b(?:registration|training|application|processing|onboarding|background check|equipment) fee\b|\bpay (?:a|the) (?:fee|deposit) (?:for|to) (?:the )?(?:job|training|position)\b|\brefundable (?:deposit|fee)\b`,
      String.raw`\bfrais (?:d'inscription|de formation|de dossier|de traitement)\b|\bpayer (?:les )?frais\b|\bcaution remboursable\b|\bd[ée]p[ôo]t remboursable\b`,
      String.raw`رسوم (?:التسجيل|التدريب|المعالجة|التقديم)|ادفع (?:رسوم|مبلغ)|تأمين قابل للاسترداد`,
    ],
  },
  {
    id: "investment_promise",
    severity: "high",
    weight: 15,
    category: "investment_fraud",
    techniques: ["greed", "scarcity", "social_proof"],
    title: {
      en: "Guaranteed or unusually high returns",
      fr: "Rendements garantis ou anormalement élevés",
      ar: "عوائد مضمونة أو مرتفعة بشكل غير عادي",
    },
    description: {
      en: "Guaranteed profit and double-digit monthly returns do not exist in regulated markets. This is a core investment-fraud claim.",
      fr: "Un profit garanti et des rendements mensuels à deux chiffres n'existent pas sur les marchés régulés. C'est un argument central de fraude à l'investissement.",
      ar: "الأرباح المضمونة والعوائد الشهرية بنسبة مضاعفة لا وجود لها في الأسواق المنظمة. هذا ادعاء أساسي في احتيال الاستثمار.",
    },
    patterns: [
      String.raw`\b(?:guaranteed|assured|risk[- ]free) (?:returns?|profits?|income)\b|\bdouble your (?:money|investment|crypto)\b|\b\d{2,3} ?% (?:monthly|weekly|daily|per month|per week|per day)\b|\bforex signals?\b|\bpassive income\b|\bfinancial freedom\b|\bhigh[- ]yield\b|\bprofit ?guarantee\b`,
      String.raw`\b(?:rendement|profit|gain)s? (?:garanti|assur[ée])\b|\bsans risque\b|\bdoublez (?:votre argent|votre investissement)\b|\b\d{2,3} ?% (?:par mois|par semaine|par jour)\b|\bsignaux forex\b|\brevenu passif\b|\blibert[ée] financi[èe]re\b`,
      String.raw`(?:أرباح|عوائد) (?:مضمونة|مؤكدة)|بدون مخاطر|ضاعف (?:أموالك|استثمارك)|\d{2,3} ?% (?:شهريا|شهريًا|أسبوعيا|يوميا)|توصيات فوركس|دخل سلبي|حرية مالية`,
    ],
  },
  {
    id: "impersonation",
    severity: "high",
    weight: 13,
    category: "impersonation",
    techniques: ["impersonation", "authority"],
    title: {
      en: "Official team or executive impersonation",
      fr: "Usurpation d'une équipe officielle ou d'un dirigeant",
      ar: "انتحال هوية فريق رسمي أو مسؤول",
    },
    description: {
      en: "The sender claims to be a support, security or fraud team, or a senior executive. Verify through an independent channel.",
      fr: "L'expéditeur se présente comme une équipe support, sécurité ou fraude, ou comme un dirigeant. Vérifiez par un canal indépendant.",
      ar: "يدّعي المرسل أنه فريق دعم أو أمن أو مكافحة احتيال أو مسؤول تنفيذي. تحقق عبر قناة مستقلة.",
    },
    patterns: [
      String.raw`\b(?:microsoft|apple|google|amazon|paypal|netflix|facebook|instagram|whatsapp|dhl|fedex|ups|bank|hsbc|chase|coinbase|binance) (?:support|security|team|service|fraud department|verification team|billing)\b|\bfraud (?:team|department)\b|\baccount security team\b|\bfrom the (?:ceo|cfo|director|manager)\b|\bit (?:support|department)\b`,
      String.raw`\b(?:support|service|s[ée]curit[ée]|[ée]quipe) (?:officiel(?:le)?|de (?:microsoft|paypal|amazon|netflix|facebook|google|la banque))\b|\bservice (?:s[ée]curit[ée]|fraude)\b|\bd[ée]partement (?:fraude|s[ée]curit[ée])\b|\bdirection g[ée]n[ée]rale\b|\bservice informatique\b`,
      String.raw`(?:الدعم الفني|فريق الأمن|فريق الحماية|إدارة مكافحة الاحتيال|قسم الأمن|خدمة العملاء) (?:الرسمي|لمايكروسوفت|لابل|جوجل|أمازون|باي بال)|من (?:المدير التنفيذي|الإدارة|قسم تقنية المعلومات)`,
    ],
  },
  {
    id: "remote_access",
    severity: "critical",
    weight: 17,
    category: "social_engineering",
    techniques: ["remote_access", "authority"],
    title: {
      en: "Remote-access software requested",
      fr: "Logiciel d'accès à distance demandé",
      ar: "طلب تثبيت برنامج وصول عن بُعد",
    },
    description: {
      en: "Screen-sharing or remote-control tools give a stranger direct access to your banking apps and files.",
      fr: "Les outils de partage d'écran ou de prise de contrôle donnent à un inconnu un accès direct à vos applications bancaires et à vos fichiers.",
      ar: "تمنح أدوات مشاركة الشاشة أو التحكم عن بُعد شخصًا غريبًا وصولًا مباشرًا إلى تطبيقاتك البنكية وملفاتك.",
    },
    patterns: [
      String.raw`\b(?:anydesk|teamviewer|quick ?support|rustdesk|logmein|remote desktop|screen shar(?:e|ing))\b|\binstall (?:this|the) app\b|\bdownload (?:this|the) app\b`,
      String.raw`\b(?:anydesk|teamviewer|quick ?support|rustdesk|bureau [àa] distance|partage d'[ée]cran)\b|\binstallez (?:cette|une) application\b`,
      String.raw`(أنيديسك|تيم فيور|سطح المكتب البعيد|مشاركة الشاشة|ثبّت (?:هذا )?التطبيق|حمّل التطبيق)`,
    ],
  },
  {
    id: "secrecy",
    severity: "medium",
    weight: 9,
    category: "social_engineering",
    techniques: ["secrecy", "isolation"],
    title: {
      en: "Secrecy or isolation request",
      fr: "Demande de secret ou d'isolement",
      ar: "طلب سرية أو عزل",
    },
    description: {
      en: "Asking you not to tell anyone, including your bank or family, removes the people most likely to spot the fraud.",
      fr: "Vous demander de ne rien dire, y compris à votre banque ou à votre famille, vous prive des personnes les plus susceptibles de détecter la fraude.",
      ar: "طلب عدم إخبار أي شخص، بما في ذلك البنك أو العائلة، يحرمك من الأشخاص الأقدر على كشف الاحتيال.",
    },
    patterns: [
      String.raw`\b(?:don'?t tell (?:anyone|anybody)|keep (?:this )?(?:secret|confidential|between us)|do not (?:tell|inform|mention)|without telling|confidential(?:ly)?|between you and me|delete this message)\b`,
      String.raw`\b(?:ne dites rien|ne pas (?:dire|informer|mentionner)|gardez (?:cela )?confidentiel|entre nous|restez discret|supprimez ce message)\b`,
      String.raw`(لا تخبر (?:أحدا|أحدًا)|بيننا فقط|سري للغاية|لا تفصح|احذف هذه الرسالة|بسرية تامة)`,
    ],
  },
  {
    id: "legal_threat",
    severity: "high",
    weight: 9,
    category: "social_engineering",
    techniques: ["fear", "authority"],
    title: {
      en: "Threats of legal or police action",
      fr: "Menaces de poursuites ou d'action policière",
      ar: "تهديدات بإجراء قانوني أو شرطي",
    },
    description: {
      en: "Threats of arrest, court or fines are used to create panic. Real authorities do not collect payment by message.",
      fr: "Les menaces d'arrestation, de tribunal ou d'amende servent à créer la panique. Les autorités réelles ne collectent pas de paiement par message.",
      ar: "تُستخدم تهديدات الاعتقال أو المحكمة أو الغرامة لإحداث الذعر. السلطات الحقيقية لا تحصّل المدفوعات عبر الرسائل.",
    },
    patterns: [
      String.raw`\b(?:arrest|police|legal action|lawsuit|law ?suit|court|prosecution|fine|penalty|criminal (?:case|charges)|warrant)\b`,
      String.raw`\b(?:arrestation|police|poursuites?|tribunal|amende|p[ée]nal|action en justice|mandat)\b`,
      String.raw`(اعتقال|الشرطة|ملاحقة قانونية|قضية|محكمة|غرامة|عقوبة|مذكرة توقيف|إجراءات قانونية)`,
    ],
  },
  {
    id: "too_good",
    severity: "medium",
    weight: 9,
    category: "giveaway_scam",
    techniques: ["greed", "scarcity"],
    title: {
      en: "Offer that is too good to be true",
      fr: "Offre trop belle pour être vraie",
      ar: "عرض أفضل من أن يكون حقيقيًا",
    },
    description: {
      en: "Extreme discounts, free high-value items or once-in-a-lifetime access are used to bypass normal caution.",
      fr: "Des réductions extrêmes, des articles gratuits de grande valeur ou un accès unique servent à contourner la prudence habituelle.",
      ar: "تُستخدم الخصومات المبالغ فيها أو العناصر المجانية عالية القيمة أو الفرص الفريدة لتجاوز الحذر الطبيعي.",
    },
    patterns: [
      String.raw`\b(?:(?:9[05]|99) ?% off|free (?:iphone|gift|vacation|trip|money|crypto)|100% free|no cost|exclusive (?:deal|offer)|once in a lifetime|today only)\b`,
      String.raw`\b(?:r[ée]duction de (?:9[05]|99) ?%|gratuit|offre exclusive|occasion unique|aujourd'?hui seulement|sans frais)\b`,
      String.raw`(خصم (?:90|95|99) ?%|مجانا|مجانًا|عرض حصري|فرصة العمر|اليوم فقط|بدون تكلفة)`,
    ],
  },
  {
    id: "dangerous_attachment",
    severity: "high",
    weight: 13,
    category: "phishing",
    techniques: ["curiosity"],
    title: {
      en: "Executable or script attachment",
      fr: "Pièce jointe exécutable ou script",
      ar: "مرفق تنفيذي أو نص برمجي",
    },
    description: {
      en: "Invoices and receipts should not arrive as .exe, .js, .apk, .iso or .lnk files. These can install malware.",
      fr: "Une facture ou un reçu n'arrive pas en .exe, .js, .apk, .iso ou .lnk. Ces fichiers peuvent installer un logiciel malveillant.",
      ar: "لا تصل الفواتير والإيصالات بصيغة .exe أو .js أو .apk أو .iso أو .lnk. هذه الملفات قد تثبّت برمجيات خبيثة.",
    },
    patterns: [
      String.raw`\b[\w\-. ]+\.(?:exe|scr|js|vbs|hta|bat|cmd|com|pif|iso|img|lnk|apk|msi|jar|ps1|reg)\b`,
    ],
  },
  {
    id: "link_shortener",
    severity: "medium",
    weight: 8,
    category: "malicious_url",
    techniques: ["curiosity"],
    title: {
      en: "Shortened or disguised link",
      fr: "Lien raccourci ou masqué",
      ar: "رابط مختصر أو مموّه",
    },
    description: {
      en: "Short links hide the final destination. Fraudsters use them to make a malicious domain invisible.",
      fr: "Les liens courts cachent la destination finale. Les fraudeurs les utilisent pour rendre un domaine malveillant invisible.",
      ar: "تخفي الروابط المختصرة الوجهة النهائية. يستخدمها المحتالون لإخفاء نطاق خبيث.",
    },
    patterns: [
      String.raw`\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|buff\.ly|ow\.ly|rebrand\.ly|rb\.gy|shorturl\.at|cutt\.ly|tiny\.cc|s\.id)\b`,
    ],
  },
  {
    id: "ip_host",
    severity: "high",
    weight: 13,
    category: "malicious_url",
    techniques: ["impersonation"],
    title: {
      en: "Link points to a raw IP address",
      fr: "Le lien pointe vers une adresse IP brute",
      ar: "الرابط يشير إلى عنوان IP مباشر",
    },
    description: {
      en: "Banks and reputable services use domain names, not bare IP addresses, for customer-facing pages.",
      fr: "Les banques et services réputés utilisent des noms de domaine, pas des adresses IP brutes, pour leurs pages clients.",
      ar: "تستخدم البنوك والخدمات الموثوقة أسماء نطاقات، لا عناوين IP خام، لصفحات العملاء.",
    },
    patterns: [String.raw`https?://\d{1,3}(?:\.\d{1,3}){3}`],
  },
  {
    id: "insecure_http",
    severity: "low",
    weight: 5,
    category: "malicious_url",
    techniques: [],
    title: {
      en: "Unencrypted HTTP link",
      fr: "Lien HTTP non chiffré",
      ar: "رابط HTTP غير مشفر",
    },
    description: {
      en: "An http:// login or payment page exposes what you type to anyone on the network path.",
      fr: "Une page de connexion ou de paiement en http:// expose vos saisies à toute personne sur le réseau.",
      ar: "صفحة تسجيل الدخول أو الدفع عبر http:// تكشف ما تكتبه لأي شخص على مسار الشبكة.",
    },
    patterns: [String.raw`\bhttp://`],
  },
  {
    id: "punycode_host",
    severity: "high",
    weight: 12,
    category: "malicious_url",
    techniques: ["impersonation"],
    title: {
      en: "Punycode domain detected",
      fr: "Domaine punycode détecté",
      ar: "تم اكتشاف نطاق punycode",
    },
    description: {
      en: "Punycode can encode lookalike non-Latin characters that visually imitate a trusted brand.",
      fr: "Le punycode peut encoder des caractères non latins imitant visuellement une marque de confiance.",
      ar: "قد يشفر punycode أحرفًا غير لاتينية تشبه بصريًا علامة موثوقة.",
    },
    patterns: [String.raw`\bxn--[a-z0-9-]+`],
  },
  {
    id: "high_abuse_tld",
    severity: "medium",
    weight: 6,
    category: "malicious_url",
    techniques: [],
    title: {
      en: "High-abuse top-level domain",
      fr: "Extension de domaine fréquemment abusive",
      ar: "نطاق علوي كثير الاستغلال",
    },
    description: {
      en: "This TLD is inexpensive or free and appears disproportionately in phishing campaigns. It is a weak signal on its own.",
      fr: "Cette extension est bon marché ou gratuite et apparaît de façon disproportionnée dans les campagnes de phishing. C'est un signal faible à lui seul.",
      ar: "هذا النطاق العلوي رخيص أو مجاني ويظهر بشكل غير متناسب في حملات التصيد. وهو مؤشر ضعيف بمفرده.",
    },
    patterns: [
      String.raw`\.(?:xyz|top|icu|buzz|click|rest|cam|sbs|cfd|cyou|gq|tk|ml|ga|cf|monster|vip|win|bid|loan|download|quest|bond)\b`,
    ],
  },
  {
    id: "url_userinfo",
    severity: "high",
    weight: 13,
    category: "malicious_url",
    techniques: ["impersonation"],
    title: {
      en: "Deceptive @ in the link",
      fr: "@ trompeur dans le lien",
      ar: "علامة @ خادعة في الرابط",
    },
    description: {
      en: "Text before @ can look like a trusted domain while the browser actually visits the domain after it.",
      fr: "Le texte avant @ peut ressembler à un domaine de confiance alors que le navigateur visite le domaine situé après.",
      ar: "قد يبدو النص قبل @ نطاقًا موثوقًا بينما يزور المتصفح النطاق الذي بعده.",
    },
    patterns: [String.raw`https?://[^\s/@]+@`],
  },
  {
    id: "crypto_wallet",
    severity: "high",
    weight: 14,
    category: "payment_fraud",
    techniques: ["payment_redirection"],
    title: {
      en: "Cryptocurrency wallet address",
      fr: "Adresse de portefeuille crypto",
      ar: "عنوان محفظة عملات رقمية",
    },
    description: {
      en: "A wallet address in a message usually means payment is expected in an irreversible form.",
      fr: "Une adresse de portefeuille dans un message signifie souvent qu'un paiement irréversible est attendu.",
      ar: "وجود عنوان محفظة في رسالة يعني عادةً توقع دفع بصيغة غير قابلة للاسترداد.",
    },
    patterns: [
      String.raw`\b(?:0x[a-fA-F0-9]{40}|bc1[a-z0-9]{25,62}|T[1-9A-HJ-NP-Za-km-z]{33})\b`,
    ],
  },
  {
    id: "messaging_only",
    severity: "medium",
    weight: 7,
    category: "social_engineering",
    techniques: ["isolation"],
    title: {
      en: "Contact only through WhatsApp or Telegram",
      fr: "Contact uniquement via WhatsApp ou Telegram",
      ar: "التواصل عبر واتساب أو تلجرام فقط",
    },
    description: {
      en: "Legitimate organisations offer official phone numbers and websites, not chat-only contact run by an individual.",
      fr: "Les organisations légitimes proposent des numéros et sites officiels, pas un contact uniquement géré par un individu sur une messagerie.",
      ar: "توفّر الجهات الشرعية أرقامًا ومواقع رسمية، لا تواصلًا فرديًا عبر تطبيقات الدردشة فقط.",
    },
    patterns: [
      String.raw`(?:contact|reach|message|write|text) (?:us|me) (?:only )?(?:on|via|through) (?:whatsapp|telegram|signal)|(?:whatsapp|telegram) (?:only|me|us)\b`,
      String.raw`(?:contactez|joignez)[- ]?(?:nous|moi) (?:uniquement )?(?:sur|via) (?:whatsapp|telegram)|(?:whatsapp|telegram) uniquement`,
      String.raw`(?:تواصل|راسل)(?: معنا| معي)? (?:فقط )?(?:عبر|على) (?:واتساب|تلجرام|تيليجرام)|واتساب فقط|تلجرام فقط`,
    ],
  },
  {
    id: "qr_code",
    severity: "medium",
    weight: 6,
    category: "social_engineering",
    techniques: ["curiosity"],
    title: {
      en: "QR code payment or verification",
      fr: "Paiement ou vérification par QR code",
      ar: "دفع أو تحقق عبر رمز QR",
    },
    description: {
      en: "A QR code can hide a malicious URL or a payment request. Preview the destination before scanning.",
      fr: "Un QR code peut cacher une URL malveillante ou une demande de paiement. Vérifiez la destination avant de scanner.",
      ar: "قد يخفي رمز QR رابطًا خبيثًا أو طلب دفع. تحقق من الوجهة قبل المسح.",
    },
    patterns: [
      String.raw`(?:\bscan(?:ning)?\b[^.\n]{0,50}\bqr\b|\bqr code\b|\bcode qr\b|رمز qr|امسح[^.]{0,40}qr)`,
    ],
  },
  {
    id: "refund_overpayment",
    severity: "high",
    weight: 10,
    category: "payment_fraud",
    techniques: ["payment_redirection", "urgency"],
    title: {
      en: "Overpayment or refund manoeuvre",
      fr: "Manœuvre de trop-perçu ou de remboursement",
      ar: "مناورة دفع زائد أو استرداد",
    },
    description: {
      en: "Fraudsters 'accidentally' overpay, then ask you to return the difference from your own funds before the original payment reverses.",
      fr: "Des fraudeurs versent un faux trop-perçu, puis vous demandent de rendre la différence avant l'annulation du virement initial.",
      ar: "يدفع المحتالون مبلغًا زائدًا وهميًا ثم يطلبون إعادة الفرق من أموالك قبل إلغاء الدفعة الأصلية.",
    },
    patterns: [
      String.raw`\b(?:overpayment|overpaid|accidentally (?:sent|transferred)|refund|reimburse|return the (?:money|funds)|excess (?:amount|payment))\b`,
      String.raw`\b(?:trop[- ]per[çc]u|remboursement|rembourser|virement par erreur|montant exc[ée]dentaire|rendre l'argent)\b`,
      String.raw`(مبلغ زائد|دفع بالخطأ|استرداد|إعادة المبلغ|حوّلت بالخطأ|المبلغ الإضافي)`,
    ],
  },
  {
    id: "verify_bait",
    severity: "high",
    weight: 10,
    category: "phishing",
    techniques: ["impersonation", "urgency"],
    title: {
      en: "Verify or update your account",
      fr: "Vérifiez ou mettez à jour votre compte",
      ar: "تحقق من حسابك أو حدّثه",
    },
    description: {
      en: "Requests to 'verify', 'confirm' or 'reactivate' an account are the standard opening of a credential-phishing page.",
      fr: "Les demandes de « vérification », de « confirmation » ou de « réactivation » sont l'ouverture classique d'une page d'hameçonnage.",
      ar: "طلبات \"التحقق\" أو \"التأكيد\" أو \"إعادة التفعيل\" هي المدخل المعتاد لصفحة تصيد بيانات الدخول.",
    },
    patterns: [
      String.raw`\b(?:verify (?:your )?(?:account|identity|information|details|email)|confirm (?:your )?(?:account|identity|payment|details)|update (?:your )?(?:account|payment|billing) (?:information|details)|reactivate (?:your )?account)\b`,
      String.raw`\b(?:v[ée]rifiez (?:votre )?(?:compte|identit[ée]|informations)|confirmez (?:votre )?(?:compte|identit[ée]|paiement)|mettre [àa] jour (?:vos )?(?:informations|coordonn[ée]es)|r[ée]activer (?:votre )?compte)\b`,
      String.raw`(تحقق من (?:حسابك|هويتك|بياناتك)|أكّد (?:حسابك|هويتك|بياناتك)|حدّث (?:بيانات|معلومات) (?:حسابك|الدفع)|أعد تفعيل حسابك)`,
    ],
  },
  {
    id: "delivery_fee",
    severity: "medium",
    weight: 9,
    category: "smishing",
    techniques: ["urgency", "payment_redirection"],
    title: {
      en: "Parcel or customs fee request",
      fr: "Demande de frais de colis ou de douane",
      ar: "طلب رسوم توصيل أو جمارك",
    },
    description: {
      en: "Fake delivery notifications ask for a small fee to collect a parcel that does not exist, then harvest card details.",
      fr: "De fausses notifications de livraison demandent une petite somme pour un colis inexistant, puis collectent les données de carte.",
      ar: "تطلب إشعارات توصيل مزيفة مبلغًا صغيرًا لاستلام طرد غير موجود، ثم تجمع بيانات البطاقة.",
    },
    patterns: [
      String.raw`\b(?:delivery|shipping|customs|redelivery|handling) (?:fee|charge|payment)\b|\bparcel (?:is )?(?:held|waiting|on hold)\b|\bpackage (?:could not be delivered|couldn'?t be delivered)\b`,
      String.raw`\bfrais de (?:livraison|douane|transport)\b|\bcolis (?:en attente|bloqu[ée])\b|\blivraison (?:impossible|[ée]chou[ée])\b`,
      String.raw`(رسوم (?:التوصيل|الشحن|الجمارك)|طرد (?:بانتظار|محجوز)|تعذر توصيل الشحنة)`,
    ],
  },
  {
    id: "advance_fee",
    severity: "high",
    weight: 14,
    category: "payment_fraud",
    techniques: ["payment_redirection", "greed"],
    title: {
      en: "Advance fee to release money",
      fr: "Frais à payer pour débloquer des fonds",
      ar: "رسوم مسبقة للإفراج عن أموال",
    },
    description: {
      en: "A fee, tax or charge to release a larger sum is the defining move of advance-fee fraud. The larger sum does not exist.",
      fr: "Des frais, une taxe ou des charges pour débloquer une somme plus importante caractérisent la fraude aux frais anticipés. La somme n'existe pas.",
      ar: "طلب رسوم أو ضريبة أو عمولة للإفراج عن مبلغ أكبر هو جوهر احتيال الرسوم المسبقة. المبلغ الأكبر غير موجود.",
    },
    patterns: [
      String.raw`\b(?:processing|clearance|release|administrative|service|transaction|withdrawal) fee\b|\bpay (?:a|the) (?:small )?fee (?:to|before) (?:release|receive|withdraw|claim)\b|\btax (?:payment|fee) (?:required|needed)\b`,
      String.raw`\bfrais de (?:dossier|d[ée]blocage|traitement|retrait|transaction)\b|\bpayer (?:une )?(?:petite )?somme (?:pour|avant) (?:recevoir|retirer|r[ée]clamer)\b`,
      String.raw`(رسوم (?:المعالجة|الإفراج|السحب|المعاملة)|ادفع (?:رسوم|مبلغ) (?:صغير )?(?:لاستلام|لسحب|قبل))`,
    ],
  },
  {
    id: "romance_lure",
    severity: "medium",
    weight: 8,
    category: "social_engineering",
    techniques: ["familiarity", "isolation"],
    title: {
      en: "Emotional or romantic pressure",
      fr: "Pression émotionnelle ou romantique",
      ar: "ضغط عاطفي أو رومانسي",
    },
    description: {
      en: "Emotional bonds are built quickly, then used to justify an urgent payment or investment.",
      fr: "Un lien émotionnel est créé rapidement, puis utilisé pour justifier un paiement ou un investissement urgent.",
      ar: "تُبنى روابط عاطفية بسرعة ثم تُستخدم لتبرير دفعة أو استثمار عاجل.",
    },
    patterns: [
      String.raw`\b(?:i feel (?:a )?(?:real |deep )?connection|my love|soulmate|you are (?:my )?(?:everything|destiny)|send me (?:a )?gift|our future together)\b`,
      String.raw`\b(?:je ressens (?:une )?(?:vraie )?connexion|mon amour|[âa]me s[œo]ur|tu es (?:mon )?tout|envoie[- ]moi un cadeau|notre avenir ensemble)\b`,
      String.raw`(أشعر (?:باتصال|بارتباط)|حبيبي|توأم روحي|أنت كل شيء|أرسل لي هدية|مستقبلنا معا|مستقبلنا معًا)`,
    ],
  },
  {
    id: "bank_detail_change",
    severity: "high",
    weight: 14,
    category: "payment_fraud",
    techniques: ["payment_redirection", "impersonation"],
    title: {
      en: "Last-minute bank detail change",
      fr: "Changement de coordonnées bancaires de dernière minute",
      ar: "تغيير بيانات بنكية في اللحظة الأخيرة",
    },
    description: {
      en: "Changed bank details attached to an invoice or deal are a common business-email-compromise pattern.",
      fr: "Des coordonnées bancaires modifiées jointes à une facture ou à un accord sont un schéma courant de fraude au virement.",
      ar: "تغيير البيانات البنكية المرفقة بفاتورة أو صفقة نمط شائع لاختراق البريد التجاري.",
    },
    patterns: [
      String.raw`\b(?:update(?:d)? (?:our |the )?(?:bank|payment) details|new bank account|change of bank (?:details|account)|account (?:number|details) (?:has|have) changed|use (?:this|the) new account|invoice (?:is )?attached|updated invoice)\b`,
      String.raw`\b(?:nouvelles? coordonn[ée]es bancaires|nouveau compte bancaire|changement de (?:banque|compte)|num[ée]ro de compte (?:a chang[ée]|modifi[ée])|facture (?:ci-jointe|jointe)|facture mise [àa] jour)\b`,
      String.raw`(بيانات (?:بنكية|البنك) الجديدة|حساب بنكي جديد|تغيير (?:الحساب|البنك)|تم تغيير رقم الحساب|فاتورة مرفقة|فاتورة محدثة)`,
    ],
  },
  {
    id: "fake_support",
    severity: "high",
    weight: 14,
    category: "social_engineering",
    techniques: ["fear", "authority", "remote_access"],
    title: {
      en: "Fake technical-support alert",
      fr: "Fausse alerte de support technique",
      ar: "تنبيه دعم فني مزيف",
    },
    description: {
      en: "Warnings that your device is infected, combined with a phone number, are designed to sell fake support or gain remote access.",
      fr: "Les alertes d'infection accompagnées d'un numéro de téléphone visent à vendre un faux support ou à obtenir un accès à distance.",
      ar: "تحذيرات إصابة الجهاز المرفقة برقم هاتف تهدف إلى بيع دعم مزيف أو الحصول على وصول عن بُعد.",
    },
    patterns: [
      String.raw`\b(?:your (?:computer|device|pc|phone) (?:is|has been) (?:infected|hacked|compromised)|virus detected|windows (?:defender )?(?:alert|warning)|call (?:this )?(?:number|support)|microsoft certified technician|do not restart your computer)\b`,
      String.raw`\b(?:votre (?:ordinateur|appareil|pc) (?:est|a [ée]t[ée]) (?:infect[ée]|pirat[ée]|compromis)|virus d[ée]tect[ée]|alerte windows|appelez (?:ce )?(?:num[ée]ro|le support)|technicien certifi[ée] microsoft|ne red[ée]marrez pas)\b`,
      String.raw`(جهازك (?:مصاب|مخترق)|تم اكتشاف فيروس|تحذير ويندوز|اتصل (?:بهذا )?(?:الرقم|بالدعم)|فني مايكروسوفت|لا تعد تشغيل جهازك)`,
    ],
  },
];

export const INDICATOR_BY_ID = new Map(INDICATORS.map((item) => [item.id, item]));
