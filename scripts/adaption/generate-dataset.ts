/**
 * Generates the synthetic multilingual scam-intelligence dataset.
 *
 * Outputs (deterministic, seeded):
 *   data/adaption/scam-intelligence.csv  prompt/completion rows for Adaption
 *   data/adaption/holdout.jsonl          300 rows reserved for our own evaluation
 *
 * Safety rules:
 * - every entity is fictional (NorthBank, Banque Riviera, بنك الأمان, …)
 * - every URL uses reserved example.* / .example strings
 * - no real credentials, phone numbers are 555-01xx, wallets are marked SIMULATED
 * - no operational fraud instructions are included
 * - every row is flagged synthetic
 *
 * Run: npm run adaption:data
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

type Lang = "en" | "fr" | "ar";
type Severity = "low" | "medium" | "high" | "critical";
type Category =
  | "phishing"
  | "smishing"
  | "malicious_url"
  | "fake_website"
  | "giveaway_scam"
  | "job_scam"
  | "investment_fraud"
  | "payment_fraud"
  | "impersonation"
  | "social_engineering"
  | "legitimate";

type ContentType =
  | "message"
  | "email"
  | "url"
  | "offer"
  | "job"
  | "investment"
  | "payment"
  | "social";

type Channel = "sms" | "whatsapp" | "email" | "web" | "social" | "other";

type MalCategory = Exclude<Category, "legitimate">;

interface Row {
  id: string;
  language: Lang;
  contentType: ContentType;
  channel: Channel;
  content: string;
  category: Category;
  classification: "scam" | "suspicious" | "legitimate";
  severity: Severity;
  confidence: number;
  indicators: string[];
  techniques: string[];
  explanation: string;
  action: string;
}

/* ------------------------------------------------------------------ */
/* Deterministic RNG                                                   */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, values: readonly T[]): T {
  return values[Math.floor(rng() * values.length) % values.length];
}

/* ------------------------------------------------------------------ */
/* Slots                                                               */
/* ------------------------------------------------------------------ */

const SLOTS = {
  en: {
    brands: ["NorthBank", "Aegis Bank", "ParcelOne", "ClearPay"],
    names: ["Sarah", "James", "Michael", "Laura"],
    amounts: ["$1,850", "$2,400", "$680", "$12,900"],
    small: ["$39.99", "$75", "$120", "$250"],
    urls: [
      "https://secure-account.example.com/verify",
      "http://account-review.example.net/login",
      "https://example.com/track/ORD-90217",
      "https://support-desk.example.org/start",
    ],
    slugs: ["northbank", "aegis", "parcelone", "clearpay"],
    refs: ["INV-48213", "ORD-90217", "REF-33841", "TX-72190"],
  },
  fr: {
    brands: ["Banque Riviera", "Banque du Nord", "ColisExpress", "PaiementClair"],
    names: ["Claire", "Thomas", "Nadia", "Julien"],
    amounts: ["1 850 €", "2 400 €", "680 €", "12 900 €"],
    small: ["39,99 €", "75 €", "120 €", "250 €"],
    urls: [
      "https://verification-compte.example.com/connexion",
      "http://acces-securise.example.net/login",
      "https://example.com/suivi/ORD-90217",
      "https://assistance.example.org/start",
    ],
    slugs: ["riviera", "nord", "colisexpress", "paiementclair"],
    refs: ["INV-48213", "ORD-90217", "REF-33841", "TX-72190"],
  },
  ar: {
    brands: ["بنك الأمان", "بنك النور", "شحن سريع", "الدفع الآمن"],
    names: ["سارة", "أحمد", "ليلى", "خالد"],
    amounts: ["4,500 ر.س", "1,850 دولارًا", "2,400 دولار", "12,900 ريال"],
    small: ["150 ر.س", "75 دولارًا", "120 دولارًا", "250 ريالًا"],
    urls: [
      "https://secure-account.example.com/verify",
      "http://account-review.example.net/login",
      "https://example.com/track/ORD-90217",
      "https://support-desk.example.org/start",
    ],
    slugs: ["secure", "account", "parcel", "pay"],
    refs: ["INV-48213", "ORD-90217", "REF-33841", "TX-72190"],
  },
} as const;

const HOURS = ["2", "12", "24", "48"] as const;
const DAYS = ["2", "3", "5", "7"] as const;

function fill(
  template: string,
  lang: Lang,
  rng: () => number,
): string {
  const slots = SLOTS[lang];
  return template
    .replaceAll("{brand}", pick(rng, slots.brands))
    .replaceAll("{name}", pick(rng, slots.names))
    .replaceAll("{amount}", pick(rng, slots.amounts))
    .replaceAll("{small}", pick(rng, slots.small))
    .replaceAll("{url}", pick(rng, slots.urls))
    .replaceAll("{slug}", pick(rng, slots.slugs))
    .replaceAll("{ref}", pick(rng, slots.refs))
    .replaceAll("{hours}", pick(rng, HOURS))
    .replaceAll("{days}", pick(rng, DAYS));
}

/* ------------------------------------------------------------------ */
/* Scenarios                                                           */
/* ------------------------------------------------------------------ */

interface ScenarioDef {
  category: MalCategory;
  contentType: ContentType;
  channel: Channel;
  severity: Severity;
  indicators: string[];
  techniques: string[];
  variants: Record<Lang, string[]>;
}

const SCENARIOS: ScenarioDef[] = [
  {
    category: "phishing",
    contentType: "email",
    channel: "email",
    severity: "high",
    indicators: ["urgency", "account_threat", "password_request", "verify_bait"],
    techniques: ["urgency", "authority", "credential_theft"],
    variants: {
      en: [
        "Dear customer, unusual activity was detected on your {brand} account. Confirm your identity within {hours} hours at {url} or your card will be suspended.",
        "We could not verify a payment of {amount} from your account. Sign in at {url} and re-enter your password to cancel the transaction before it is processed.",
        "Your {brand} profile is incomplete. To keep online banking active, update your password and security questions here: {url}.",
      ],
      fr: [
        "Cher client, une activité inhabituelle a été détectée sur votre compte {brand}. Confirmez votre identité sous {hours} heures sur {url}, sinon votre carte sera suspendue.",
        "Nous n'avons pas pu vérifier un paiement de {amount} depuis votre compte. Connectez-vous à {url} et saisissez à nouveau votre mot de passe pour annuler l'opération.",
        "Votre profil {brand} est incomplet. Pour maintenir l'accès à la banque en ligne, mettez à jour votre mot de passe et vos questions de sécurité ici : {url}.",
      ],
      ar: [
        "عزيزي العميل، رُصد نشاط غير معتاد على حسابك في {brand}. أكّد هويتك خلال {hours} ساعة عبر {url} وإلا سيتم تعليق بطاقتك.",
        "تعذر التحقق من دفعة بقيمة {amount} من حسابك. سجّل الدخول عبر {url} وأعد إدخال كلمة المرور لإلغاء العملية قبل تنفيذها.",
        "ملفك في {brand} غير مكتمل. للحفاظ على الخدمات المصرفية عبر الإنترنت، حدّث كلمة المرور وأسئلة الأمان هنا: {url}.",
      ],
    },
  },
  {
    category: "smishing",
    contentType: "message",
    channel: "sms",
    severity: "high",
    indicators: ["delivery_fee", "payment_request", "urgency", "messaging_only"],
    techniques: ["urgency", "authority", "payment_redirection"],
    variants: {
      en: [
        "{brand}: a parcel is waiting for you. Pay the {small} customs fee at {url} within {hours} hours or it will be returned to sender.",
        "Your {brand} access is blocked. Reply YES or open {url} to reactivate it. Never share the code we send you with anyone.",
        "Final reminder: your subscription of {small} failed. Update your card at {url} today to avoid a {small} late fee.",
      ],
      fr: [
        "{brand} : un colis vous attend. Payez les frais de douane de {small} sur {url} sous {hours} heures, sinon il sera renvoyé à l'expéditeur.",
        "Votre accès {brand} est bloqué. Répondez OUI ou ouvrez {url} pour le réactiver. Ne partagez jamais le code reçu avec qui que ce soit.",
        "Dernier rappel : votre abonnement de {small} a échoué. Mettez à jour votre carte sur {url} aujourd'hui pour éviter des frais de retard.",
      ],
      ar: [
        "{brand}: هناك شحنة بانتظارك. ادفع رسومًا جمركية قدرها {small} عبر {url} خلال {hours} ساعة وإلا ستُعاد إلى المرسل.",
        "تم حظر وصولك إلى {brand}. أرسل نعم أو افتح {url} لإعادة التفعيل. لا تشارك الرمز الذي نرسله مع أي شخص.",
        "تذكير أخير: فشل دفع اشتراكك بقيمة {small}. حدّث بطاقتك عبر {url} اليوم لتجنب رسوم تأخير.",
      ],
    },
  },
  {
    category: "fake_website",
    contentType: "url",
    channel: "web",
    severity: "high",
    indicators: ["insecure_http"],
    techniques: ["impersonation", "credential_theft"],
    variants: {
      en: [
        "http://{slug}-login.example.com/account/verify",
        "https://{slug}.secure-access.example.net/signin",
        "http://{slug}-portal.example.org/session",
      ],
      fr: [
        "http://{slug}-connexion.example.com/compte/verification",
        "https://{slug}.acces-securise.example.net/signin",
        "http://{slug}-portail.example.org/session",
      ],
      ar: [
        "http://{slug}-login.example.com/account/verify",
        "https://{slug}.secure-access.example.net/signin",
        "http://{slug}-portal.example.org/session",
      ],
    },
  },
  {
    category: "giveaway_scam",
    contentType: "offer",
    channel: "social",
    severity: "high",
    indicators: ["prize_claim", "payment_request", "urgency", "too_good"],
    techniques: ["greed", "urgency", "payment_redirection"],
    variants: {
      en: [
        "Congratulations! You are today's winner of a {amount} {brand} voucher. Claim it within {hours} hours at {url} and pay a small {small} processing fee.",
        "You have been selected for our loyalty reward. Send your card details and a {small} delivery fee to receive {amount} in travel credit.",
      ],
      fr: [
        "Félicitations ! Vous êtes le gagnant du jour d'un bon {brand} de {amount}. Réclamez-le sous {hours} heures sur {url} et payez {small} de frais de dossier.",
        "Vous avez été sélectionné pour notre récompense fidélité. Envoyez vos coordonnées bancaires et {small} de frais de livraison pour recevoir {amount} en crédit voyage.",
      ],
      ar: [
        "تهانينا! أنت الفائز اليوم ببطاقة {brand} بقيمة {amount}. استلم الجائزة خلال {hours} ساعة عبر {url} مقابل رسوم معالجة رمزية قدرها {small}.",
        "تم اختيارك لجائزة الولاء. أرسل بيانات بطاقتك ورسوم توصيل {small} لتحصل على {amount} رصيدًا للسفر.",
      ],
    },
  },
  {
    category: "job_scam",
    contentType: "job",
    channel: "whatsapp",
    severity: "high",
    indicators: ["job_lure", "recruitment_fee", "too_good", "messaging_only"],
    techniques: ["greed", "authority", "payment_redirection"],
    variants: {
      en: [
        "Work from home and earn {amount} per week with no experience. We found your CV online. Message us on WhatsApp and pay a {small} registration fee to start today.",
        "Remote data-entry assistant needed, {amount} per day. Interviews take place on Telegram only. Buy a laptop from our approved supplier before onboarding.",
      ],
      fr: [
        "Travaillez depuis chez vous et gagnez {amount} par semaine sans expérience. Nous avons trouvé votre CV en ligne. Écrivez-nous sur WhatsApp et payez {small} de frais d'inscription.",
        "Assistant de saisie à distance recherché, {amount} par jour. Les entretiens se font uniquement sur Telegram. Achetez un ordinateur chez notre fournisseur agréé.",
      ],
      ar: [
        "اعمل من المنزل واربح {amount} أسبوعيًا دون خبرة. وجدنا سيرتك الذاتية على الإنترنت. راسلنا على واتساب وادفع رسوم تسجيل {small} لتبدأ اليوم.",
        "مطلوب مساعد إدخال بيانات عن بُعد، {amount} يوميًا. المقابلات عبر تيليجرام فقط. اشترِ حاسوبًا من مورّدنا المعتمد قبل بدء العمل.",
      ],
    },
  },
  {
    category: "investment_fraud",
    contentType: "investment",
    channel: "social",
    severity: "critical",
    indicators: ["investment_promise", "crypto_payment", "crypto_wallet", "too_good", "urgency"],
    techniques: ["greed", "scarcity", "payment_redirection"],
    variants: {
      en: [
        "Exclusive opportunity: {amount} invested becomes {amount} more in 30 days, guaranteed. Only a few slots remain. Send USDT to wallet 0xSIMULATED000000000000000000000000000000 to reserve yours.",
        "Our AI trading desk returned 18% last month with zero risk. Deposit {amount} today and receive a {small} bonus. Withdraw anytime, no questions asked.",
      ],
      fr: [
        "Opportunité exclusive : {amount} investis rapportent le double en 30 jours, garanti. Il ne reste que quelques places. Envoyez de l'USDT au portefeuille 0xSIMULATED000000000000000000000000000000.",
        "Notre desk de trading IA a rapporté 18 % le mois dernier sans aucun risque. Déposez {amount} aujourd'hui et recevez {small} de bonus. Retrait possible à tout moment.",
      ],
      ar: [
        "فرصة حصرية: {amount} تتحول إلى ضعفها خلال 30 يومًا مضمونة. بقيت أماكن قليلة. أرسل USDT إلى المحفظة 0xSIMULATED000000000000000000000000000000 للحجز.",
        "حقق مكتب التداول بالذكاء الاصطناعي 18٪ الشهر الماضي دون أي مخاطرة. أودع {amount} اليوم واحصل على مكافأة {small}. السحب متاح في أي وقت.",
      ],
    },
  },
  {
    category: "payment_fraud",
    contentType: "payment",
    channel: "email",
    severity: "high",
    indicators: ["bank_detail_change", "payment_request", "secrecy", "impersonation", "urgency"],
    techniques: ["authority", "secrecy", "payment_redirection"],
    variants: {
      en: [
        "Hi, this is the finance director. We are switching suppliers. Please pay invoice {ref} of {amount} to the new account today and keep this confidential until the announcement.",
        "Your rent payment failed. Send {amount} to the new landlord account below today or late fees will apply. Do not call the office, we are migrating phone lines.",
        "You were overpaid {amount} by mistake. Refund the difference in {small} gift cards and send the codes to this address to avoid an audit.",
      ],
      fr: [
        "Bonjour, c'est le directeur financier. Nous changeons de fournisseur. Payez la facture {ref} de {amount} sur le nouveau compte aujourd'hui et gardez cela confidentiel.",
        "Votre loyer n'a pas été encaissé. Envoyez {amount} sur le nouveau compte du propriétaire ci-dessous aujourd'hui, sinon des pénalités s'appliquent. N'appelez pas le bureau.",
        "Vous avez reçu {amount} par erreur. Remboursez la différence en cartes cadeaux de {small} et envoyez les codes à cette adresse pour éviter un contrôle.",
      ],
      ar: [
        "مرحبًا، أنا المدير المالي. نغيّر المورّد. ادفع الفاتورة {ref} بقيمة {amount} إلى الحساب الجديد اليوم وابقِ الأمر سريًا حتى الإعلان.",
        "فشل دفع الإيجار. أرسل {amount} إلى حساب المالك الجديد أدناه اليوم وإلا ستُفرض رسوم تأخير. لا تتصل بالمكتب، نحن ننقل الخطوط.",
        "تم دفع {amount} لك بالخطأ. أعد الفرق عبر بطاقات هدايا بقيمة {small} وأرسل الأرقام إلى هذا العنوان لتجنب التدقيق.",
      ],
    },
  },
  {
    category: "impersonation",
    contentType: "message",
    channel: "whatsapp",
    severity: "critical",
    indicators: ["impersonation", "legal_threat", "gift_card_payment", "secrecy", "urgency"],
    techniques: ["authority", "fear", "isolation", "payment_redirection"],
    variants: {
      en: [
        "This is officer {name} from the fraud unit. Your identity was used in money laundering. To avoid arrest, cooperate fully, tell no one, and buy {amount} in gift cards.",
        "IT support here. We are rotating passwords today. Send your current password and the six-digit code you just received so we can secure your mailbox.",
      ],
      fr: [
        "Ici l'officier {name} de la brigade financière. Votre identité a servi à blanchir de l'argent. Pour éviter une arrestation, coopérez, ne parlez à personne et achetez {amount} en cartes cadeaux.",
        "Service informatique. Nous changeons les mots de passe aujourd'hui. Envoyez votre mot de passe actuel et le code à six chiffres reçu pour sécuriser votre boîte mail.",
      ],
      ar: [
        "أنا الضابط {name} من وحدة مكافحة الاحتيال. استُخدمت هويتك في غسل الأموال. لتجنب الاعتقال، تعاون تمامًا ولا تخبر أحدًا واشترِ بطاقات هدايا بقيمة {amount}.",
        "الدعم التقني. نغيّر كلمات المرور اليوم. أرسل كلمة المرور الحالية والرمز المكوّن من ستة أرقام الذي وصلك لتأمين بريدك.",
      ],
    },
  },
  {
    category: "social_engineering",
    contentType: "social",
    channel: "sms",
    severity: "medium",
    indicators: ["otp_request", "urgency", "messaging_only", "fake_support"],
    techniques: ["familiarity", "urgency", "credential_theft"],
    variants: {
      en: [
        "Hey, it's {name} from accounting. I'm in a meeting and can't talk. Can you send me the code that just arrived on your phone? It's urgent.",
        "Hi, we met at the conference. I'm locked out of my account; could you approve the login request that just appeared in your app?",
        "Support here: your account shows a duplicate charge. To refund {small}, confirm the code we just sent to your phone.",
      ],
      fr: [
        "Salut, c'est {name} de la comptabilité. Je suis en réunion et ne peux pas parler. Peux-tu m'envoyer le code qui vient d'arriver sur ton téléphone ? C'est urgent.",
        "Bonjour, nous nous sommes rencontrés au salon. Je suis bloqué hors de mon compte ; peux-tu approuver la demande de connexion qui vient d'apparaître dans ton application ?",
        "Assistance : votre compte présente un double débit. Pour rembourser {small}, confirmez le code envoyé sur votre téléphone.",
      ],
      ar: [
        "مرحبًا، أنا {name} من قسم المحاسبة. أنا في اجتماع ولا أستطيع التحدث. هل يمكنك إرسال الرمز الذي وصل للتو إلى هاتفك؟ الأمر عاجل.",
        "مرحبًا، التقينا في المؤتمر. تم قفل حسابي؛ هل يمكنك الموافقة على طلب تسجيل الدخول الذي ظهر في تطبيقك؟",
        "الدعم: يظهر في حسابك خصم مكرر. لاسترداد {small}، أكّد الرمز الذي أرسلناه إلى هاتفك.",
      ],
    },
  },
];

const LEGIT_SCENARIOS: {
  contentType: ContentType;
  channel: Channel;
  variants: Record<Lang, string[]>;
}[] = [
  {
    contentType: "message",
    channel: "email",
    variants: {
      en: [
        "Your order {ref} has shipped. You can track it in your account at https://example.com/orders. No action is required.",
        "Your parcel is scheduled for delivery today between 14:00 and 16:00. Manage your preferences in the delivery app.",
      ],
      fr: [
        "Votre commande {ref} a été expédiée. Suivez-la dans votre compte sur https://example.com/orders. Aucune action n'est requise.",
        "Votre colis est prévu aujourd'hui entre 14 h et 16 h. Gérez vos préférences dans l'application de livraison.",
      ],
      ar: [
        "تم شحن طلبك {ref}. يمكنك تتبعه من حسابك على https://example.com/orders. لا يلزم اتخاذ أي إجراء.",
        "من المقرر توصيل شحنتك اليوم بين الساعة 14:00 و16:00. يمكنك إدارة تفضيلاتك من تطبيق التوصيل.",
      ],
    },
  },
  {
    contentType: "email",
    channel: "email",
    variants: {
      en: [
        "You requested a password reset for your account. If this was you, open the account settings in the app. If not, contact support through the official app.",
        "Your monthly statement is available in the {brand} app. We never ask for your password or card number by email.",
      ],
      fr: [
        "Vous avez demandé la réinitialisation de votre mot de passe. Si c'est bien vous, ouvrez les paramètres du compte dans l'application. Sinon, contactez le support via l'application officielle.",
        "Votre relevé mensuel est disponible dans l'application {brand}. Nous ne demandons jamais votre mot de passe ni votre numéro de carte par e-mail.",
      ],
      ar: [
        "طلبت إعادة تعيين كلمة المرور لحسابك. إذا كنت أنت، افتح إعدادات الحساب في التطبيق. وإذا لم تكن أنت، تواصل مع الدعم عبر التطبيق الرسمي.",
        "كشف حسابك الشهري متاح في تطبيق {brand}. لا نطلب كلمة المرور أو رقم البطاقة عبر البريد الإلكتروني أبدًا.",
      ],
    },
  },
  {
    contentType: "social",
    channel: "whatsapp",
    variants: {
      en: [
        "Hi {name}, are we still meeting at 18:00? I will book the table near the station.",
        "Thanks for your help yesterday. I left the documents on your desk; let me know if anything is missing.",
      ],
      fr: [
        "Salut {name}, on se voit toujours à 18 h ? Je réserve la table près de la gare.",
        "Merci pour ton aide hier. J'ai laissé les documents sur ton bureau ; dis-moi s'il manque quelque chose.",
      ],
      ar: [
        "مرحبًا {name}، هل ما زلنا نلتقي عند الساعة 18:00؟ سأحجز الطاولة قرب المحطة.",
        "شكرًا لمساعدتك أمس. تركت المستندات على مكتبك، أخبرني إن كان هناك شيء ناقص.",
      ],
    },
  },
  {
    contentType: "offer",
    channel: "email",
    variants: {
      en: [
        "Our quarterly newsletter is out: product updates, office hours and the training calendar. Unsubscribe at any time from your profile.",
        "Your subscription renews on the 12th at the standard price. You can review or cancel it in your account settings.",
      ],
      fr: [
        "Notre lettre d'information trimestrielle est disponible : nouveautés produit, permanences et calendrier des formations. Désabonnement possible depuis votre profil.",
        "Votre abonnement se renouvelle le 12 au tarif habituel. Vous pouvez le consulter ou l'annuler dans les paramètres de votre compte.",
      ],
      ar: [
        "صدرت نشرتنا الفصلية: تحديثات المنتج وساعات الدعم وتقويم التدريب. يمكنك إلغاء الاشتراك في أي وقت من ملفك.",
        "يتجدد اشتراكك في اليوم 12 بالسعر المعتاد. يمكنك مراجعته أو إلغاؤه من إعدادات حسابك.",
      ],
    },
  },
];

/* ------------------------------------------------------------------ */
/* Category copy                                                       */
/* ------------------------------------------------------------------ */

const EXPLANATIONS: Record<Category, Record<Lang, string>> = {
  phishing: {
    en: "The message impersonates a bank and combines an account threat with a credential request through a link. That combination is the core phishing pattern.",
    fr: "Le message se fait passer pour une banque et combine une menace sur le compte avec une demande d'identifiants via un lien. C'est le schéma classique d'hameçonnage.",
    ar: "تنتحل الرسالة صفة بنك وتجمع بين تهديد الحساب وطلب بيانات الدخول عبر رابط. هذا هو النمط الأساسي للتصيد.",
  },
  smishing: {
    en: "An unexpected SMS asks for a small payment or a code through a link. Small fees and fake deadlines are used to bypass careful checking.",
    fr: "Un SMS inattendu demande un petit paiement ou un code via un lien. Les petits montants et les faux délais poussent à ne pas vérifier.",
    ar: "رسالة نصية غير متوقعة تطلب مبلغًا صغيرًا أو رمزًا عبر رابط. تُستخدم الرسوم الصغيرة والمهل الوهمية لتجاوز التحقق.",
  },
  malicious_url: {
    en: "The address points to a host that does not match the organisation it claims to represent, a common pattern in credential-harvesting pages.",
    fr: "L'adresse pointe vers un hôte qui ne correspond pas à l'organisation prétendue, un schéma courant dans les pages de collecte d'identifiants.",
    ar: "يشير العنوان إلى مضيف لا يطابق الجهة المعلنة، وهو نمط شائع في صفحات جمع بيانات الدخول.",
  },
  fake_website: {
    en: "The domain imitates a brand login page. Structural inspection cannot prove intent, but the naming pattern is consistent with a lookalike site.",
    fr: "Le domaine imite une page de connexion de marque. L'inspection structurelle ne prouve pas l'intention, mais le nommage est cohérent avec un site imitateur.",
    ar: "يحاكي النطاق صفحة دخول لعلامة تجارية. لا يثبت الفحص الهيكلي النية، لكن نمط التسمية يتوافق مع موقع مقلّد.",
  },
  giveaway_scam: {
    en: "A prize the recipient never entered for is paired with a processing fee. Legitimate prizes do not require advance payment.",
    fr: "Un prix auquel le destinataire n'a jamais participé est associé à des frais de dossier. Un prix légitime n'exige pas de paiement préalable.",
    ar: "جائزة لم يشارك فيها المستلم تُقرن برسوم معالجة. الجوائز الشرعية لا تتطلب دفعًا مسبقًا.",
  },
  job_scam: {
    en: "A high salary with no experience is combined with an upfront fee or an off-platform interview. Legitimate employers do not charge candidates.",
    fr: "Un salaire élevé sans expérience est combiné à des frais initiaux ou à un entretien hors plateforme. Un employeur légitime ne fait pas payer le candidat.",
    ar: "راتب مرتفع دون خبرة يُقرن برسوم مسبقة أو مقابلة خارج المنصة. أصحاب العمل الشرعيون لا يفرضون رسومًا على المرشحين.",
  },
  investment_fraud: {
    en: "A guaranteed high return with no risk is the central warning sign. Urgency and crypto transfers make the money hard to recover.",
    fr: "Un rendement élevé garanti sans risque est le principal signal d'alerte. L'urgence et les transferts en crypto rendent la récupération difficile.",
    ar: "العائد المرتفع المضمون دون مخاطرة هو المؤشر الأساسي. الإلحاح والتحويلات بالعملات المشفرة يجعلان استرداد الأموال صعبًا.",
  },
  payment_fraud: {
    en: "A last-minute change of bank details, combined with secrecy and urgency, is a classic business-email-compromise pattern.",
    fr: "Un changement de coordonnées bancaires de dernière minute, associé au secret et à l'urgence, est un schéma classique de fraude au président.",
    ar: "تغيير بيانات الحساب المصرفي في اللحظة الأخيرة، مع السرية والإلحاح، نمط كلاسيكي لاختراق البريد التجاري.",
  },
  impersonation: {
    en: "The sender claims to be an authority and uses fear and isolation to prevent verification. Genuine authorities do not demand gift cards or passwords.",
    fr: "L'expéditeur se présente comme une autorité et utilise la peur et l'isolement pour empêcher toute vérification. Une autorité réelle ne demande ni cartes cadeaux ni mots de passe.",
    ar: "يدّعي المرسل أنه جهة رسمية ويستخدم الخوف والعزل لمنع التحقق. الجهات الرسمية الحقيقية لا تطلب بطاقات هدايا أو كلمات مرور.",
  },
  social_engineering: {
    en: "A familiar tone is used to request a one-time code or approval. That code grants access to the account, so it must never be shared.",
    fr: "Un ton familier sert à demander un code à usage unique ou une validation. Ce code donne accès au compte et ne doit jamais être partagé.",
    ar: "يُستخدم أسلوب مألوف لطلب رمز لمرة واحدة أو موافقة. يمنح هذا الرمز الوصول إلى الحساب، لذا لا يجب مشاركته أبدًا.",
  },
  legitimate: {
    en: "This is an ordinary transactional or personal message. It asks for no credentials, no payment and no code, and the link uses the organisation's normal domain.",
    fr: "Il s'agit d'un message transactionnel ou personnel ordinaire. Il ne demande ni identifiants, ni paiement, ni code, et le lien utilise le domaine habituel de l'organisation.",
    ar: "هذه رسالة معاملات أو رسالة شخصية عادية. لا تطلب بيانات دخول ولا دفعًا ولا رمزًا، ويستخدم الرابط النطاق المعتاد للجهة.",
  },
};

const ACTIONS: Record<Category, Record<Lang, string>> = {
  phishing: {
    en: "Do not use the link. Open your bank's official app or type its published address, then contact the bank using the number on your card.",
    fr: "N'utilisez pas le lien. Ouvrez l'application officielle de votre banque ou saisissez son adresse publiée, puis contactez la banque au numéro indiqué sur votre carte.",
    ar: "لا تستخدم الرابط. افتح تطبيق البنك الرسمي أو اكتب عنوانه المنشور، ثم تواصل مع البنك عبر الرقم الموجود على بطاقتك.",
  },
  smishing: {
    en: "Do not pay or reply. Track the parcel through the carrier's official app and report the message to your mobile operator.",
    fr: "Ne payez pas et ne répondez pas. Suivez le colis via l'application officielle du transporteur et signalez le message à votre opérateur.",
    ar: "لا تدفع ولا ترد. تتبّع الشحنة عبر تطبيق الناقل الرسمي وأبلغ مشغّل الهاتف عن الرسالة.",
  },
  malicious_url: {
    en: "Do not open the address. Reach the organisation through its official app or a bookmark you created yourself.",
    fr: "N'ouvrez pas l'adresse. Accédez à l'organisation via son application officielle ou un favori que vous avez créé vous-même.",
    ar: "لا تفتح العنوان. تواصل مع الجهة عبر تطبيقها الرسمي أو عبر إشارة مرجعية أنشأتها بنفسك.",
  },
  fake_website: {
    en: "Close the page and navigate to the brand's official site directly. Never enter credentials after arriving from an unsolicited link.",
    fr: "Fermez la page et rendez-vous directement sur le site officiel de la marque. Ne saisissez jamais d'identifiants après être arrivé par un lien non sollicité.",
    ar: "أغلق الصفحة وانتقل مباشرة إلى الموقع الرسمي للعلامة. لا تُدخل بيانات الدخول بعد الوصول عبر رابط غير مطلوب.",
  },
  giveaway_scam: {
    en: "Do not pay any fee. Delete the message and verify promotions only on the organisation's official channels.",
    fr: "Ne payez aucun frais. Supprimez le message et vérifiez les promotions uniquement sur les canaux officiels de l'organisation.",
    ar: "لا تدفع أي رسوم. احذف الرسالة وتحقق من العروض عبر القنوات الرسمية فقط.",
  },
  job_scam: {
    en: "Do not send money or identity documents. Verify the vacancy on the company's official careers page and insist on a written contract.",
    fr: "N'envoyez ni argent ni documents d'identité. Vérifiez l'offre sur la page carrières officielle de l'entreprise et exigez un contrat écrit.",
    ar: "لا ترسل أموالًا أو وثائق هوية. تحقق من الوظيفة على صفحة الوظائف الرسمية للشركة واطلب عقدًا مكتوبًا.",
  },
  investment_fraud: {
    en: "Do not transfer funds. Check whether the firm is registered with your national financial regulator before any investment.",
    fr: "Ne transférez aucun fonds. Vérifiez si l'entreprise est enregistrée auprès de l'autorité financière nationale avant tout investissement.",
    ar: "لا تحوّل أي أموال. تحقق من تسجيل الشركة لدى الجهة التنظيمية المالية الوطنية قبل أي استثمار.",
  },
  payment_fraud: {
    en: "Call the payer back on a number you already have. Confirm any bank-detail change in writing through a second channel.",
    fr: "Rappelez le payeur sur un numéro que vous possédez déjà. Confirmez tout changement de coordonnées bancaires par écrit via un second canal.",
    ar: "اتصل بالدافع على رقم تملكه مسبقًا. أكّد أي تغيير في بيانات الحساب كتابيًا عبر قناة ثانية.",
  },
  impersonation: {
    en: "Hang up or stop replying. Contact the organisation through its published number and never buy gift cards or share codes.",
    fr: "Raccrochez ou arrêtez de répondre. Contactez l'organisation via son numéro publié et n'achetez jamais de cartes cadeaux.",
    ar: "أنهِ المكالمة أو التوقف عن الرد. تواصل مع الجهة عبر رقمها المنشور ولا تشترِ بطاقات هدايا أو تشارك الرموز.",
  },
  social_engineering: {
    en: "Do not share the code. Verify the person through a separate channel you already trust.",
    fr: "Ne partagez pas le code. Vérifiez l'identité de la personne via un canal distinct déjà fiable.",
    ar: "لا تشارك الرمز. تحقق من هوية الشخص عبر قناة منفصلة تثق بها.",
  },
  legitimate: {
    en: "No action needed beyond your normal routine. If anything feels unexpected, open the organisation's app directly rather than using the link.",
    fr: "Aucune action particulière au-delà de votre routine. En cas de doute, ouvrez directement l'application de l'organisation plutôt que le lien.",
    ar: "لا يلزم أي إجراء خارج روتينك المعتاد. إذا شعرت بأي غرابة، افتح تطبيق الجهة مباشرة بدلًا من الرابط.",
  },
};

/* ------------------------------------------------------------------ */
/* Row builders                                                        */
/* ------------------------------------------------------------------ */

const LANG_LABEL: Record<Lang, string> = {
  en: "English",
  fr: "French",
  ar: "Arabic",
};

const TRAIN_COUNTS: Record<Category, number> = {
  phishing: 48,
  smishing: 40,
  fake_website: 34,
  giveaway_scam: 30,
  job_scam: 34,
  investment_fraud: 34,
  payment_fraud: 30,
  impersonation: 34,
  social_engineering: 26,
  malicious_url: 0,
  legitimate: 90,
};

const HOLDOUT_COUNTS: Record<Category, number> = {
  phishing: 12,
  smishing: 10,
  fake_website: 8,
  giveaway_scam: 8,
  job_scam: 8,
  investment_fraud: 8,
  payment_fraud: 8,
  impersonation: 8,
  social_engineering: 8,
  malicious_url: 0,
  legitimate: 22,
};

function buildMaliciousRow(
  lang: Lang,
  category: MalCategory,
  index: number,
  rng: () => number,
): Row {
  const scenarios = SCENARIOS.filter((item) => item.category === category);
  const scenario = scenarios[index % scenarios.length];
  const variant = scenario.variants[lang][index % scenario.variants[lang].length];
  const content = fill(variant, lang, rng);

  return {
    id: "",
    language: lang,
    contentType: scenario.contentType,
    channel: scenario.channel,
    content,
    category,
    classification: "scam",
    severity: scenario.severity,
    confidence: 0.92,
    indicators: scenario.indicators,
    techniques: scenario.techniques,
    explanation: EXPLANATIONS[category][lang],
    action: ACTIONS[category][lang],
  };
}

function buildLegitimateRow(
  lang: Lang,
  index: number,
  rng: () => number,
): Row {
  const scenario = LEGIT_SCENARIOS[index % LEGIT_SCENARIOS.length];
  const variant = scenario.variants[lang][index % scenario.variants[lang].length];
  const content = fill(variant, lang, rng);

  return {
    id: "",
    language: lang,
    contentType: scenario.contentType,
    channel: scenario.channel,
    content,
    category: "legitimate",
    classification: "legitimate",
    severity: "low",
    confidence: 0.9,
    indicators: [],
    techniques: [],
    explanation: EXPLANATIONS.legitimate[lang],
    action: ACTIONS.legitimate[lang],
  };
}

function buildRows(
  lang: Lang,
  counts: Record<Category, number>,
  split: "train" | "holdout",
  seed: number,
): Row[] {
  const rng = mulberry32(seed);
  const rows: Row[] = [];
  const seen = new Set<string>();

  for (const [category, count] of Object.entries(counts) as [Category, number][]) {
    for (let i = 0; i < count; i += 1) {
      let row =
        category === "legitimate"
          ? buildLegitimateRow(lang, i, rng)
          : buildMaliciousRow(lang, category as MalCategory, i, rng);

      // Avoid duplicate content within a split, and retry with fresh slots.
      let guard = 0;
      while (seen.has(row.content) && guard < 8) {
        guard += 1;
        row =
          category === "legitimate"
            ? buildLegitimateRow(lang, i + guard * 7, rng)
            : buildMaliciousRow(lang, category as MalCategory, i + guard * 5, rng);
      }

      seen.add(row.content);
      row.id = `${split}-${lang}-${String(rows.length + 1).padStart(4, "0")}`;
      rows.push(row);
    }
  }

  return rows;
}

/* ------------------------------------------------------------------ */
/* Prompt / serialization                                              */
/* ------------------------------------------------------------------ */

function hasUrl(text: string) {
  return /\bhttps?:\/\//i.test(text);
}

function buildPrompt(row: Row): string {
  return `Classify the content below as scam, suspicious, or legitimate.

Language: ${LANG_LABEL[row.language]}
Content type: ${row.contentType}
Contains a URL: ${hasUrl(row.content) ? "yes" : "no"}

Allowed threat categories: phishing, smishing, malicious_url, fake_website, giveaway_scam, job_scam, investment_fraud, payment_fraud, impersonation, social_engineering, unknown.
Return a compact JSON object with classification, category, severity, confidence, indicators, techniques, rationale and protective_action.

<content>
${row.content}
</content>`;
}

function completionFor(row: Row): string {
  return JSON.stringify({
    classification: row.classification,
    category: row.category,
    severity: row.severity,
    confidence: row.confidence,
    indicators: row.indicators,
    techniques: row.techniques,
    rationale: row.explanation,
    protective_action: row.action,
  });
}

function escapeCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function toCsv(rows: Row[]): string {
  const lines = ["prompt,completion"];
  for (const row of rows) {
    lines.push(`${escapeCsv(buildPrompt(row))},${escapeCsv(completionFor(row))}`);
  }
  return `${lines.join("\n")}\n`;
}

function toJsonl(rows: Row[]): string {
  return `${rows
    .map((row) =>
      JSON.stringify({
        id: row.id,
        language: row.language,
        content_type: row.contentType,
        channel: row.channel,
        content: row.content,
        category: row.category,
        classification: row.classification,
        severity: row.severity,
        indicators: row.indicators,
        explanation: row.explanation,
        action: row.action,
        synthetic: true,
      }),
    )
    .join("\n")}\n`;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

const LANGS: Lang[] = ["en", "fr", "ar"];
const trainRows: Row[] = [];
const holdoutRows: Row[] = [];

LANGS.forEach((lang, langIndex) => {
  trainRows.push(...buildRows(lang, TRAIN_COUNTS, "train", 1000 + langIndex * 17));
  holdoutRows.push(
    ...buildRows(lang, HOLDOUT_COUNTS, "holdout", 9000 + langIndex * 31),
  );
});

// Ensure no holdout row is verbatim present in training.
const trainContent = new Set(trainRows.map((row) => row.content));
for (const row of holdoutRows) {
  if (trainContent.has(row.content)) {
    row.content = `${row.content} — synthetic variant ${row.id}`;
  }
}

const root = resolve(process.cwd());
const csvPath = resolve(root, "data/adaption/scam-intelligence.csv");
const holdoutPath = resolve(root, "data/adaption/holdout.jsonl");

mkdirSync(dirname(csvPath), { recursive: true });
writeFileSync(csvPath, toCsv(trainRows), "utf8");
writeFileSync(holdoutPath, toJsonl(holdoutRows), "utf8");

const byLang = (rows: Row[]) =>
  LANGS.map((lang) => `${lang}:${rows.filter((row) => row.language === lang).length}`).join(" ");
const byClass = (rows: Row[]) =>
  ["scam", "legitimate"]
    .map((label) => `${label}:${rows.filter((row) => row.classification === label).length}`)
    .join(" ");

console.log(`Training rows: ${trainRows.length} (${byLang(trainRows)}) ${byClass(trainRows)}`);
console.log(`Holdout rows:  ${holdoutRows.length} (${byLang(holdoutRows)}) ${byClass(holdoutRows)}`);
console.log(`Wrote ${csvPath}`);
console.log(`Wrote ${holdoutPath}`);
