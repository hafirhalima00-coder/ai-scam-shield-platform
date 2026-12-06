import type { Lang, UrlSignal } from "./types";

const SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "is.gd",
  "buff.ly",
  "ow.ly",
  "rebrand.ly",
  "rb.gy",
  "shorturl.at",
  "cutt.ly",
  "tiny.cc",
  "s.id",
  "t.ly",
  "lnkd.in",
  "shorte.st",
]);

const MULTI_PART_SUFFIXES = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "gov.uk",
  "co.za",
  "org.za",
  "com.au",
  "net.au",
  "org.au",
  "co.nz",
  "co.in",
  "com.br",
  "com.mx",
  "com.tr",
  "com.sa",
  "com.eg",
  "com.ma",
  "co.ma",
  "com.ae",
  "co.jp",
  "co.kr",
  "com.sg",
  "com.hk",
  "com.cn",
  "com.pk",
  "com.ng",
  "co.ke",
]);

const HIGH_ABUSE_TLDS = new Set([
  "xyz",
  "top",
  "icu",
  "buzz",
  "click",
  "rest",
  "cam",
  "sbs",
  "cfd",
  "cyou",
  "gq",
  "tk",
  "ml",
  "ga",
  "cf",
  "monster",
  "vip",
  "win",
  "bid",
  "loan",
  "download",
  "quest",
  "bond",
]);

const CREDENTIAL_WORDS = [
  "login",
  "signin",
  "sign-in",
  "verify",
  "verification",
  "account",
  "secure",
  "security",
  "update",
  "password",
  "wallet",
  "unlock",
  "billing",
  "payment",
  "confirm",
  "auth",
  "otp",
  "recover",
  "support",
];

const REDIRECT_PARAMS = [
  "url",
  "redirect",
  "redirect_uri",
  "next",
  "continue",
  "target",
  "dest",
  "destination",
  "return",
  "returnurl",
  "goto",
  "out",
];

interface Brand {
  name: string;
  domains: string[];
}

const BRANDS: Brand[] = [
  { name: "paypal", domains: ["paypal.com", "paypal.me"] },
  { name: "microsoft", domains: ["microsoft.com", "live.com", "office.com", "microsoftonline.com"] },
  { name: "apple", domains: ["apple.com", "icloud.com"] },
  { name: "google", domains: ["google.com", "gmail.com", "youtube.com"] },
  { name: "amazon", domains: ["amazon.com", "amazon.co.uk", "amazon.de", "amazon.fr", "amazon.ae", "amazon.sa"] },
  { name: "netflix", domains: ["netflix.com"] },
  { name: "facebook", domains: ["facebook.com", "fb.com"] },
  { name: "instagram", domains: ["instagram.com"] },
  { name: "whatsapp", domains: ["whatsapp.com", "wa.me"] },
  { name: "linkedin", domains: ["linkedin.com"] },
  { name: "dhl", domains: ["dhl.com", "dhl.de", "dhlparcel.com"] },
  { name: "fedex", domains: ["fedex.com"] },
  { name: "ups", domains: ["ups.com"] },
  { name: "usps", domains: ["usps.com"] },
  { name: "hsbc", domains: ["hsbc.com", "hsbc.co.uk"] },
  { name: "chase", domains: ["chase.com"] },
  { name: "barclays", domains: ["barclays.co.uk", "barclays.com"] },
  { name: "bankofamerica", domains: ["bankofamerica.com"] },
  { name: "wellsfargo", domains: ["wellsfargo.com"] },
  { name: "santander", domains: ["santander.com", "santander.co.uk"] },
  { name: "bnpparibas", domains: ["bnpparibas.com", "bnpparibas.fr"] },
  { name: "coinbase", domains: ["coinbase.com"] },
  { name: "binance", domains: ["binance.com"] },
  { name: "metamask", domains: ["metamask.io"] },
  { name: "steam", domains: ["steampowered.com", "steamcommunity.com"] },
  { name: "roblox", domains: ["roblox.com"] },
  { name: "tiktok", domains: ["tiktok.com"] },
  { name: "telegram", domains: ["telegram.org", "t.me"] },
  { name: "booking", domains: ["booking.com"] },
  { name: "airbnb", domains: ["airbnb.com"] },
  { name: "uber", domains: ["uber.com"] },
  { name: "revolut", domains: ["revolut.com"] },
  { name: "stripe", domains: ["stripe.com"] },
  { name: "visa", domains: ["visa.com"] },
  { name: "mastercard", domains: ["mastercard.com"] },
  { name: "poste", domains: ["laposte.fr", "poste.ma", "poste.it"] },
  { name: "emirates", domains: ["emirates.com"] },
  { name: "aramco", domains: ["aramco.com"] },
  { name: "etisalat", domains: ["etisalat.ae", "eand.com"] },
  { name: "stc", domains: ["stc.com.sa", "stc.com"] },
];

const HOMOGLYPHS: Record<string, string> = {
  "0": "o",
  "1": "l",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "9": "g",
  "@": "a",
  "$": "s",
};

export interface WeightedUrlSignal extends UrlSignal {
  weight: number;
}

export interface UrlStructure {
  url: URL;
  normalized: string;
  host: string;
  domain: string;
  tld: string;
  isIp: boolean;
  isPrivateIp: boolean;
  signals: WeightedUrlSignal[];
  facts: { label: string; value: string }[];
}

export type UrlSignalSeed = Omit<UrlSignal, "label" | "description"> & {
  labels: Record<Lang, { label: string; description: string }>;
  weight: number;
};

function localized(
  lang: Lang,
  labels: Record<Lang, { label: string; description: string }>,
): { label: string; description: string } {
  return labels[lang] ?? labels.en;
}

function makeSignal(seed: UrlSignalSeed, lang: Lang): WeightedUrlSignal {
  const text = localized(lang, seed.labels);
  return {
    id: seed.id,
    severity: seed.severity,
    evidenceClass: seed.evidenceClass,
    label: text.label,
    description: text.description,
    weight: seed.weight,
  };
}

export function extractUrls(text: string): string[] {
  const matches = text.match(
    /\b(?:https?:\/\/|www\.)[^\s<>"'()]+|\b[a-z0-9][a-z0-9-]{0,62}(?:\.[a-z0-9-]{2,63})+(?:\/[^\s<>"'()]*)?/gi,
  );
  if (!matches) return [];
  const cleaned = matches
    .map((value) => value.replace(/[.,;:!?]+$/g, "").replace(/[)\]}>]+$/g, ""))
    .filter((value) => {
      if (!/^[a-z]+:\/\//i.test(value) && !/^www\./i.test(value)) {
        return /\.[a-z]{2,24}(?:[/:?]|$)/i.test(value);
      }
      return true;
    });
  return Array.from(new Set(cleaned)).slice(0, 5);
}

export function normalizeUrlInput(raw: string): URL | null {
  const trimmed = raw.trim().replace(/^[<("']+|[>)"']+$/g, "");
  if (!trimmed) return null;
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withScheme);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!url.hostname || !url.hostname.includes(".")) return null;
    return url;
  } catch {
    return null;
  }
}

export function getRegistrableDomain(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (isIpHost(host)) return host;
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const lastTwo = parts.slice(-2).join(".");
  if (MULTI_PART_SUFFIXES.has(lastTwo)) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

export function isIpHost(hostname: string): boolean {
  return (
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) ||
    hostname.startsWith("[") ||
    hostname.includes(":")
  );
}

export function isPrivateIp(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const [a, b] = [Number(match[1]), Number(match[2])];
  return (
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    a === 0
  );
}

function stripHomoglyphs(value: string): string {
  return value.replace(/[01345789@$]/g, (char) => HOMOGLYPHS[char] ?? char);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i += 1) {
    const current = [i + 1];
    for (let j = 0; j < b.length; j += 1) {
      current[j + 1] = Math.min(
        current[j] + 1,
        previous[j + 1] + 1,
        previous[j] + (a[i] === b[j] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

function baseName(domain: string): string {
  return domain.split(".")[0] ?? "";
}

function detectLookalike(
  host: string,
  domain: string,
  lang: Lang,
): WeightedUrlSignal | null {
  const hostLower = host.toLowerCase();
  const tokens = hostLower.split(/[^a-z0-9]+/).filter(Boolean);
  const domainTokens = domain
    .split(".")
    .slice(0, -1)
    .flatMap((part) => part.split(/[^a-z0-9]+/))
    .filter(Boolean);

  for (const brand of BRANDS) {
    const official = brand.domains.some(
      (item) => hostLower === item || hostLower.endsWith(`.${item}`),
    );
    if (official) continue;

    const matchedToken = tokens.find((token) => token === brand.name);
    if (matchedToken) {
      return makeSignal(
        {
          id: "brand_lookalike",
          severity: "high",
          weight: 15,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: `Lookalike domain impersonating ${brand.name}`,
              description: `The domain contains the brand name “${brand.name}” but is not one of its official domains (${brand.domains[0]}). This is a common pattern in fake login pages.`,
            },
            fr: {
              label: `Domaine imitant ${brand.name}`,
              description: `Le domaine contient le nom « ${brand.name} » mais ne fait pas partie de ses domaines officiels (${brand.domains[0]}). C'est un schéma fréquent de fausse page de connexion.`,
            },
            ar: {
              label: `نطاق مشابه ينتحل ${brand.name}`,
              description: `يحتوي النطاق على اسم «${brand.name}» لكنه ليس من نطاقاته الرسمية (${brand.domains[0]}). هذا نمط شائع لصفحات تسجيل الدخول المزيفة.`,
            },
          },
        },
        lang,
      );
    }

    const officialBase = baseName(brand.domains[0]);
    const candidates = [...new Set([...tokens, ...domainTokens])];
    for (const candidate of candidates) {
      if (candidate.length < 4 || candidate.length > 24) continue;
      const normalized = stripHomoglyphs(candidate);
      const threshold = officialBase.length <= 6 ? 1 : 2;
      if (
        normalized !== officialBase &&
        levenshtein(normalized, officialBase) <= threshold
      ) {
        return makeSignal(
          {
            id: "brand_lookalike",
            severity: "high",
            weight: 15,
            evidenceClass: "technical_indicator",
            labels: {
              en: {
                label: `Typo-squatted domain resembling ${brand.name}`,
                description: `“${candidate}” is within ${threshold} character${threshold > 1 ? "s" : ""} of the official “${officialBase}” domain name. Fraudsters register close misspellings to intercept logins.`,
              },
              fr: {
                label: `Domaine typosquatté ressemblant à ${brand.name}`,
                description: `« ${candidate} » diffère de ${threshold} caractère${threshold > 1 ? "s" : ""} du nom officiel « ${officialBase} ». Les fraudeurs enregistrent des fautes de frappe proches pour intercepter les connexions.`,
              },
              ar: {
                label: `نطاق مشابه إملائيًا لـ ${brand.name}`,
                description: `«${candidate}» يختلف بمقدار ${threshold} حرف عن الاسم الرسمي «${officialBase}». يسجل المحتالون أخطاء إملائية قريبة لاعتراض عمليات الدخول.`,
              },
            },
          },
          lang,
        );
      }
    }
  }
  return null;
}

function detectMixedScript(host: string): boolean {
  const hasLatin = /[a-z]/i.test(host);
  const hasCyrillic = /[\u0400-\u04ff]/.test(host);
  const hasGreek = /[\u0370-\u03ff]/.test(host);
  const hasArabic = /[\u0600-\u06ff]/.test(host);
  return hasLatin && (hasCyrillic || hasGreek || hasArabic);
}

export function analyzeUrlStructure(raw: string, lang: Lang): UrlStructure | null {
  const url = normalizeUrlInput(raw);
  if (!url) return null;

  const host = url.hostname.toLowerCase();
  const domain = getRegistrableDomain(host);
  const tld = host.split(".").pop() ?? "";
  const ip = isIpHost(host);
  const privateIp = isPrivateIp(host);
  const signals: WeightedUrlSignal[] = [];

  if (ip) {
    signals.push(
      makeSignal(
        {
          id: "ip_host",
          severity: "high",
          weight: 13,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Raw IP address instead of a domain",
              description:
                "Reputable customer-facing services use domain names. A bare IP address is harder to verify and is common in phishing infrastructure.",
            },
            fr: {
              label: "Adresse IP brute au lieu d'un domaine",
              description:
                "Les services clients réputés utilisent des noms de domaine. Une adresse IP brute est plus difficile à vérifier et fréquente dans les infrastructures d'hameçonnage.",
            },
            ar: {
              label: "عنوان IP مباشر بدل اسم نطاق",
              description:
                "تستخدم الخدمات الموثوقة أسماء نطاقات. عنوان IP المباشر أصعب في التحقق وشائع في بنية التصيد التحتية.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (privateIp) {
    signals.push(
      makeSignal(
        {
          id: "private_ip",
          severity: "high",
          weight: 12,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Link targets a private or loopback address",
              description:
                "The URL points inside a local network. Public messages should never direct you to 10.x, 192.168.x, 172.16–31.x or 127.x addresses.",
            },
            fr: {
              label: "Le lien cible une adresse privée ou locale",
              description:
                "L'URL pointe vers un réseau local. Un message public ne doit jamais vous diriger vers une adresse 10.x, 192.168.x, 172.16–31.x ou 127.x.",
            },
            ar: {
              label: "الرابط يستهدف عنوانًا خاصًا أو محليًا",
              description:
                "يشير الرابط إلى داخل شبكة محلية. لا ينبغي أن توجّهك الرسائل العامة إلى عناوين 10.x أو 192.168.x أو 172.16–31.x أو 127.x.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (detectMixedScript(host)) {
    signals.push(
      makeSignal(
        {
          id: "mixed_script",
          severity: "high",
          weight: 14,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Mixed-script (homograph) domain",
              description:
                "The hostname mixes Latin letters with Cyrillic, Greek or Arabic characters. This is a classic technique for visually impersonating a brand.",
            },
            fr: {
              label: "Domaine à scripts mixtes (homographe)",
              description:
                "Le nom d'hôte mélange des lettres latines avec des caractères cyrilliques, grecs ou arabes. C'est une technique classique d'usurpation visuelle.",
            },
            ar: {
              label: "نطاق مختلط الحروف (تشابه بصري)",
              description:
                "يمزج اسم المضيف بين الحروف اللاتينية والسيريلية أو اليونانية أو العربية. هذه تقنية كلاسيكية لانتحال هوية بصرية.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (host.includes("xn--")) {
    signals.push(
      makeSignal(
        {
          id: "punycode_host",
          severity: "high",
          weight: 12,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Internationalised (punycode) domain",
              description:
                "The hostname uses punycode encoding (xn--), which can display lookalike characters that resemble a trusted brand.",
            },
            fr: {
              label: "Domaine internationalisé (punycode)",
              description:
                "Le nom d'hôte utilise l'encodage punycode (xn--), qui peut afficher des caractères ressemblant à une marque de confiance.",
            },
            ar: {
              label: "نطاق دولي (punycode)",
              description:
                "يستخدم اسم المضيف ترميز punycode (xn--)، الذي قد يعرض أحرفًا تشبه علامة موثوقة.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (url.protocol === "http:") {
    signals.push(
      makeSignal(
        {
          id: "insecure_http",
          severity: "low",
          weight: 5,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "No HTTPS encryption",
              description:
                "The link uses http://. Any information entered could be read or modified in transit. HTTPS alone does not prove a site is safe, but its absence on a login page is a warning.",
            },
            fr: {
              label: "Pas de chiffrement HTTPS",
              description:
                "Le lien utilise http://. Les informations saisies pourraient être lues ou modifiées en transit. HTTPS ne prouve pas qu'un site est sûr, mais son absence sur une page de connexion est un avertissement.",
            },
            ar: {
              label: "لا يوجد تشفير HTTPS",
              description:
                "يستخدم الرابط http://. قد تُقرأ المعلومات المدخلة أو تُعدّل أثناء النقل. وجود HTTPS وحده لا يثبت أمان الموقع، لكن غيابه في صفحة تسجيل الدخول تحذير.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (!ip && SHORTENERS.has(domain)) {
    signals.push(
      makeSignal(
        {
          id: "link_shortener",
          severity: "medium",
          weight: 8,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Link shortener hides the destination",
              description: `“${domain}” redirects elsewhere. The final destination cannot be judged from the text alone.`,
            },
            fr: {
              label: "Un raccourcisseur masque la destination",
              description: `« ${domain} » redirige ailleurs. La destination finale ne peut pas être évaluée à partir du texte seul.`,
            },
            ar: {
              label: "مختصر الرابط يخفي الوجهة",
              description: `«${domain}» يعيد التوجيه إلى مكان آخر. لا يمكن الحكم على الوجهة النهائية من النص وحده.`,
            },
          },
        },
        lang,
      ),
    );
  }

  if (!ip && HIGH_ABUSE_TLDS.has(tld)) {
    signals.push(
      makeSignal(
        {
          id: "high_abuse_tld",
          severity: "medium",
          weight: 6,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: `High-abuse domain extension (.${tld})`,
              description: `The .${tld} extension is inexpensive or free and is over-represented in phishing. On its own this is a weak signal, not proof of malice.`,
            },
            fr: {
              label: `Extension de domaine fréquemment abusive (.${tld})`,
              description: `L'extension .${tld} est bon marché ou gratuite et surreprésentée dans l'hameçonnage. Seule, c'est un signal faible, pas une preuve de malveillance.`,
            },
            ar: {
              label: `امتداد نطاق كثير الاستغلال (.${tld})`,
              description: `امتداد .${tld} رخيص أو مجاني ويظهر بكثرة في التصيد. وحده مؤشر ضعيف وليس دليلًا على الخبث.`,
            },
          },
        },
        lang,
      ),
    );
  }

  if (url.username || url.password) {
    signals.push(
      makeSignal(
        {
          id: "url_userinfo",
          severity: "high",
          weight: 13,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Deceptive credentials inside the URL",
              description:
                "Text before “@” is not the real destination. The browser connects to the host after “@”, which may be a completely different domain.",
            },
            fr: {
              label: "Identifiants trompeurs dans l'URL",
              description:
                "Le texte avant « @ » n'est pas la destination réelle. Le navigateur se connecte à l'hôte après « @ », qui peut être un domaine totalement différent.",
            },
            ar: {
              label: "بيانات خادعة داخل الرابط",
              description:
                "النص قبل «@» ليس الوجهة الحقيقية. يتصل المتصفح بالمضيف بعد «@»، وقد يكون نطاقًا مختلفًا تمامًا.",
            },
          },
        },
        lang,
      ),
    );
  }

  const lookalike = detectLookalike(host, domain, lang);
  if (lookalike) signals.push(lookalike);

  const officialBrandDomain = BRANDS.some((brand) =>
    brand.domains.some(
      (item) => host === item || host.endsWith(`.${item}`),
    ),
  );

  const pathLower = decodeURIComponent(url.pathname).toLowerCase();
  const pathHits = CREDENTIAL_WORDS.filter(
    (word) => pathLower.includes(word) || url.search.toLowerCase().includes(word),
  );
  if (pathHits.length > 0 && !officialBrandDomain) {
    signals.push(
      makeSignal(
        {
          id: "credential_path",
          severity: "medium",
          weight: 8,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Credential-related words in the URL path",
              description: `The path or query contains ${pathHits
                .slice(0, 3)
                .map((word) => `“${word}”`)
                .join(", ")}. Phishing pages commonly imitate account flows. This is contextual, not proof.`,
            },
            fr: {
              label: "Mots liés aux identifiants dans le chemin",
              description: `Le chemin ou la requête contient ${pathHits
                .slice(0, 3)
                .map((word) => `« ${word} »`)
                .join(", ")}. Les pages d'hameçonnage imitent souvent les parcours de compte. C'est contextuel, pas une preuve.`,
            },
            ar: {
              label: "كلمات تتعلق ببيانات الدخول في مسار الرابط",
              description: `يحتوي المسار أو الاستعلام على ${pathHits
                .slice(0, 3)
                .map((word) => `«${word}»`)
                .join("، ")}. غالبًا ما تحاكي صفحات التصيد مسارات الحساب. هذا سياقي وليس دليلًا.`,
            },
          },
        },
        lang,
      ),
    );
  }

  const labelCount = host.split(".").filter(Boolean).length;
  if (!ip && labelCount >= 5) {
    signals.push(
      makeSignal(
        {
          id: "excessive_subdomains",
          severity: "low",
          weight: 5,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Deeply nested subdomains",
              description:
                "Long subdomain chains are used to push the real domain out of view, especially on mobile address bars.",
            },
            fr: {
              label: "Sous-domaines profondément imbriqués",
              description:
                "De longues chaînes de sous-domaines servent à masquer le domaine réel, surtout dans la barre d'adresse mobile.",
            },
            ar: {
              label: "نطاقات فرعية متداخلة بعمق",
              description:
                "تُستخدم سلاسل النطاقات الفرعية الطويلة لإبعاد النطاق الحقيقي عن الأنظار، خصوصًا في شريط عنوان الهاتف.",
            },
          },
        },
        lang,
      ),
    );
  }

  if (url.port && !["80", "443", ""].includes(url.port)) {
    signals.push(
      makeSignal(
        {
          id: "unusual_port",
          severity: "medium",
          weight: 7,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: `Unusual network port (:${url.port})`,
              description:
                "Public websites normally use standard ports 80 or 443. A custom port may indicate a private server or testing infrastructure.",
            },
            fr: {
              label: `Port réseau inhabituel (:${url.port})`,
              description:
                "Les sites publics utilisent normalement les ports 80 ou 443. Un port personnalisé peut indiquer un serveur privé ou une infrastructure de test.",
            },
            ar: {
              label: `منفذ شبكة غير معتاد (:${url.port})`,
              description:
                "تستخدم المواقع العامة عادةً المنفذين 80 أو 443. قد يشير منفذ مخصص إلى خادم خاص أو بنية اختبار.",
            },
          },
        },
        lang,
      ),
    );
  }

  for (const [key, value] of url.searchParams.entries()) {
    if (
      REDIRECT_PARAMS.includes(key.toLowerCase()) &&
      /^https?:\/\//i.test(value)
    ) {
      signals.push(
        makeSignal(
          {
            id: "redirect_param",
            severity: "medium",
            weight: 7,
            evidenceClass: "technical_indicator",
            labels: {
              en: {
                label: "Open redirect parameter",
                description: `The parameter “${key}” contains another full URL. Attackers use trusted domains as a bridge to an untrusted destination.`,
              },
              fr: {
                label: "Paramètre de redirection ouverte",
                description: `Le paramètre « ${key} » contient une autre URL complète. Les attaquants utilisent des domaines de confiance comme passerelle vers une destination non fiable.`,
              },
              ar: {
                label: "معامل إعادة توجيه مفتوح",
                description: `يحتوي المعامل «${key}» على رابط كامل آخر. يستخدم المهاجمون نطاقات موثوقة كجسر إلى وجهة غير موثوقة.`,
              },
            },
          },
          lang,
        ),
      );
      break;
    }
  }

  const randomSegment = url.pathname
    .split("/")
    .find((part) => part.length >= 28 && /[a-z]/i.test(part) && /\d/.test(part));
  if (randomSegment) {
    signals.push(
      makeSignal(
        {
          id: "random_path",
          severity: "low",
          weight: 5,
          evidenceClass: "technical_indicator",
          labels: {
            en: {
              label: "Long randomised path segment",
              description:
                "Personalised, high-entropy paths are often used to make each phishing link unique and evade blocklists.",
            },
            fr: {
              label: "Long segment de chemin aléatoire",
              description:
                "Les chemins personnalisés à forte entropie servent souvent à rendre chaque lien d'hameçonnage unique et à contourner les listes de blocage.",
            },
            ar: {
              label: "مقطع مسار عشوائي طويل",
              description:
                "تُستخدم المسارات المخصصة عالية العشوائية لجعل كل رابط تصيد فريدًا ولتجاوز قوائم الحظر.",
            },
          },
        },
        lang,
      ),
    );
  }

  const facts = buildFacts(url, domain, host, ip, lang);

  return {
    url,
    normalized: url.toString(),
    host,
    domain,
    tld,
    isIp: ip,
    isPrivateIp: privateIp,
    signals,
    facts,
  };
}

function buildFacts(
  url: URL,
  domain: string,
  host: string,
  ip: boolean,
  lang: Lang,
): { label: string; value: string }[] {
  const labels = {
    domain: { en: "Registrable domain", fr: "Domaine enregistrable", ar: "النطاق المسجل" },
    host: { en: "Hostname", fr: "Nom d'hôte", ar: "اسم المضيف" },
    scheme: { en: "Scheme", fr: "Protocole", ar: "البروتوكول" },
    subdomains: {
      en: "Subdomain labels",
      fr: "Niveaux de sous-domaine",
      ar: "مستويات النطاق الفرعي",
    },
    path: { en: "Path length", fr: "Longueur du chemin", ar: "طول المسار" },
    query: { en: "Query parameters", fr: "Paramètres de requête", ar: "معاملات الاستعلام" },
    addressType: {
      en: "Address type",
      fr: "Type d'adresse",
      ar: "نوع العنوان",
    },
  };

  const subdomainCount = Math.max(0, host.split(".").length - 2);
  return [
    { label: labels.domain[lang], value: domain },
    { label: labels.host[lang], value: host },
    { label: labels.scheme[lang], value: url.protocol.replace(":", "").toUpperCase() },
    {
      label: labels.addressType[lang],
      value: ip
        ? lang === "fr"
          ? "Adresse IP"
          : lang === "ar"
            ? "عنوان IP"
            : "IP address"
        : lang === "fr"
          ? "Nom de domaine"
          : lang === "ar"
            ? "اسم نطاق"
            : "Domain name",
    },
    { label: labels.subdomains[lang], value: String(subdomainCount) },
    { label: labels.path[lang], value: String(url.pathname.replace(/^\//, "").length) },
    { label: labels.query[lang], value: String(Array.from(url.searchParams.keys()).length) },
  ];
}
