import type { ContentType, Lang } from "./types";

export interface SampleContent {
  id: string;
  label: Record<Lang, string>;
  contentType: ContentType;
  sender?: string;
  subject?: string;
  content: Record<Lang, string>;
}

export const SAMPLES: SampleContent[] = [
  {
    id: "bank-sms",
    label: {
      en: "Bank suspension SMS",
      fr: "SMS de suspension bancaire",
      ar: "رسالة تعليق حساب بنكي",
    },
    contentType: "message",
    sender: "+1 (555) 010-2233",
    content: {
      en: "URGENT: Your account has been suspended due to unusual activity. Verify your identity within 24 hours at http://secure-verify-login.xyz/account or your card will be permanently blocked. Enter your password and the OTP we sent you.",
      fr: "URGENT : votre compte a été suspendu suite à une activité inhabituelle. Vérifiez votre identité dans les 24 heures sur http://secure-verify-login.xyz/compte, sinon votre carte sera définitivement bloquée. Saisissez votre mot de passe et le code OTP que nous vous avons envoyé.",
      ar: "عاجل: تم تعليق حسابك بسبب نشاط غير عادي. تحقق من هويتك خلال 24 ساعة عبر http://secure-verify-login.xyz/account وإلا ستُحظر بطاقتك نهائيًا. أدخل كلمة المرور ورمز التحقق الذي أرسلناه.",
    },
  },
  {
    id: "delivery-sms",
    label: {
      en: "Fake delivery notice",
      fr: "Faux avis de livraison",
      ar: "إشعار توصيل مزيف",
    },
    contentType: "message",
    sender: "DHL-INFO",
    content: {
      en: "DHL: Your parcel is on hold. A customs clearance fee of $2.99 is required. Pay now at https://dhl-redelivery.click/pay?track=8842 to avoid return to sender.",
      fr: "DHL : votre colis est en attente. Des frais de douane de 2,99 € sont requis. Payez maintenant sur https://dhl-redelivery.click/pay?track=8842 pour éviter le retour à l'expéditeur.",
      ar: "DHL: طردك بانتظار الإفراج. مطلوب رسوم جمارك بقيمة 2.99 دولار. ادفع الآن عبر https://dhl-redelivery.click/pay?track=8842 لتجنب إعادة الإرسال.",
    },
  },
  {
    id: "job-offer",
    label: {
      en: "Too-good job offer",
      fr: "Offre d'emploi trop belle",
      ar: "عرض عمل مغرٍ",
    },
    contentType: "job",
    sender: "hr.global.recruiting@mail-box.top",
    subject: "Remote data entry — $850/day — start today",
    content: {
      en: "Work from home and earn $850 per day! No experience needed. We are hiring immediately for a part-time data entry position. Contact us only on WhatsApp. A refundable training fee of $50 is required to activate your account.",
      fr: "Travail à domicile : gagnez 850 € par jour ! Sans expérience. Nous recrutons immédiatement pour un poste de saisie de données à temps partiel. Contactez-nous uniquement sur WhatsApp. Des frais de formation remboursables de 50 € sont requis pour activer votre compte.",
      ar: "اعمل من المنزل واربح 850 دولارًا يوميًا! بدون خبرة. نوظف فورًا لوظيفة إدخال بيانات بدوام جزئي. تواصل معنا عبر واتساب فقط. مطلوب رسوم تدريب قابلة للاسترداد بقيمة 50 دولارًا لتفعيل حسابك.",
    },
  },
  {
    id: "investment",
    label: {
      en: "Guaranteed-return pitch",
      fr: "Promesse de rendement garanti",
      ar: "عرض عوائد مضمونة",
    },
    contentType: "investment",
    sender: "wealth-ai@protonmail.example",
    subject: "40% monthly — limited seats",
    content: {
      en: "Our AI forex signals deliver a guaranteed 40% monthly return with zero risk. Double your money in 90 days. Send USDT to wallet 0x7f9a2c41b8e3d5a6c0b1e2d3f4a5b6c7d8e9f012 to reserve your seat. Only 7 slots left. Keep this confidential.",
      fr: "Nos signaux forex IA offrent un rendement mensuel garanti de 40 % sans aucun risque. Doublez votre argent en 90 jours. Envoyez des USDT au portefeuille 0x7f9a2c41b8e3d5a6c0b1e2d3f4a5b6c7d8e9f012 pour réserver votre place. Il ne reste que 7 places. Gardez cela confidentiel.",
      ar: "توصيات الفوركس بالذكاء الاصطناعي تقدم عائدًا شهريًا مضمونًا بنسبة 40% دون أي مخاطر. ضاعف أموالك في 90 يومًا. أرسل USDT إلى المحفظة 0x7f9a2c41b8e3d5a6c0b1e2d3f4a5b6c7d8e9f012 لحجز مقعدك. بقي 7 مقاعد فقط. اجعل هذا سريًا.",
    },
  },
  {
    id: "giveaway",
    label: {
      en: "Prize giveaway",
      fr: "Concours de cadeaux",
      ar: "سحب على جائزة",
    },
    contentType: "offer",
    sender: "promo@apple-prize-winner.top",
    subject: "Congratulations — you have won",
    content: {
      en: "Congratulations! You have won a free iPhone 16 in our anniversary giveaway. Claim your prize now at http://apple-prize-winner.top/claim and pay a small clearance fee of $9.99. Today only!",
      fr: "Félicitations ! Vous avez gagné un iPhone 16 gratuit lors de notre concours anniversaire. Réclamez votre prix maintenant sur http://apple-prize-winner.top/claim et payez de petits frais de déblocage de 9,99 €. Aujourd'hui seulement !",
      ar: "مبروك! لقد فزت بجهاز iPhone 16 مجاني في سحب الذكرى السنوية. استلم جائزتك الآن عبر http://apple-prize-winner.top/claim وادفع رسوم إفراج صغيرة بقيمة 9.99 دولار. اليوم فقط!",
    },
  },
  {
    id: "ceo-fraud",
    label: {
      en: "Executive gift-card request",
      fr: "Demande de cartes cadeaux du dirigeant",
      ar: "طلب بطاقات هدايا من المدير",
    },
    contentType: "social",
    sender: "ceo.office@company-mail.top",
    subject: "Quick confidential favor",
    content: {
      en: "Hi, are you available? I need a quick favor. I'm in a meeting and need five Amazon gift cards for a client. Keep this confidential and send me the codes as soon as possible. Do not call — just reply with the codes.",
      fr: "Bonjour, êtes-vous disponible ? J'ai besoin d'un petit service. Je suis en réunion et il me faut cinq cartes cadeaux Amazon pour un client. Gardez cela confidentiel et envoyez-moi les codes dès que possible. N'appelez pas — répondez simplement avec les codes.",
      ar: "مرحبًا، هل أنت متاح؟ أحتاج خدمة سريعة. أنا في اجتماع وأحتاج خمس بطاقات هدايا أمازون لعميل. اجعل هذا سريًا وأرسل لي الرموز في أقرب وقت. لا تتصل — فقط أرسل الرموز.",
    },
  },
  {
    id: "safe-message",
    label: {
      en: "Benign appointment",
      fr: "Rendez-vous légitime",
      ar: "موعد طبي عادي",
    },
    contentType: "message",
    sender: "+1 (555) 014-8890",
    content: {
      en: "Hi Amina, this is Dr. Rossi's office confirming your appointment on Tuesday at 3:00 pm. Reply only if you need to reschedule. No payment is required.",
      fr: "Bonjour Amina, c'est le cabinet du Dr Rossi qui confirme votre rendez-vous mardi à 15 h. Répondez uniquement si vous devez le reporter. Aucun paiement n'est requis.",
      ar: "مرحبًا أمينة، هذا مكتب الدكتور روسي لتأكيد موعدك يوم الثلاثاء الساعة 3:00 مساءً. رد فقط إذا احتجت إلى تغييره. لا يُطلب أي دفع.",
    },
  },
];

export function samplesFor(lang: Lang) {
  return SAMPLES.map((sample) => ({
    id: sample.id,
    label: sample.label[lang],
    contentType: sample.contentType,
    sender: sample.sender,
    subject: sample.subject,
    content: sample.content[lang],
  }));
}
