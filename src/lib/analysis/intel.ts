import dns from "node:dns/promises";
import tls from "node:tls";
import type {
  IntelligenceCheck,
  Lang,
  UrlIntelligence,
} from "./types";
import type { UrlStructure, WeightedUrlSignal } from "./urls";

export type IntelSignal = WeightedUrlSignal;

export interface IntelResult {
  intel: UrlIntelligence;
  signals: IntelSignal[];
  verifiedMatch: boolean;
}

const intelTimeout = 4500;

function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function resolveDns(host: string) {
  const resolver = new dns.Resolver({ timeout: 3000, tries: 1 });
  try {
    resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  } catch {
    // Fall back to the system resolver if custom servers are unavailable.
  }
  return Promise.allSettled([
    timeout(resolver.resolve4(host), intelTimeout),
    timeout(resolver.resolve6(host), intelTimeout),
    timeout(resolver.resolveMx(host), intelTimeout),
    timeout(resolver.resolveNs(host), intelTimeout),
  ]);
}

function tlsLookup(host: string): Promise<{
  valid: boolean;
  issuer?: string;
  validTo?: string;
  error?: string;
}> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: {
      valid: boolean;
      issuer?: string;
      validTo?: string;
      error?: string;
    }) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(value);
    };

    const socket = tls.connect(
      {
        host,
        servername: /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) ? undefined : host,
        port: 443,
        rejectUnauthorized: false,
        timeout: intelTimeout,
      },
      () => {
        try {
          const certificate = socket.getPeerCertificate();
          if (!certificate || !certificate.subject) {
            finish({ valid: false, error: "No certificate presented" });
            return;
          }
          const issuer =
            (certificate.issuer?.O as string) ||
            (certificate.issuer?.CN as string) ||
            undefined;
          finish({
            valid: Boolean(socket.authorized),
            issuer,
            validTo: certificate.valid_to,
            error: socket.authorized ? undefined : "Certificate not trusted",
          });
        } catch {
          finish({ valid: false, error: "Certificate could not be read" });
        }
      },
    );

    socket.on("error", () => finish({ valid: false, error: "TLS unavailable" }));
    socket.on("timeout", () => finish({ valid: false, error: "TLS timeout" }));
  });
}

async function rdapLookup(domain: string): Promise<{
  createdAt?: string;
  ageDays?: number;
  registrar?: string;
}> {
  const endpoints = [
    `https://rdap.org/domain/${encodeURIComponent(domain)}`,
    `https://rdap.verisign.com/com/v1/domain/${encodeURIComponent(domain)}`,
  ];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        headers: {
          Accept: "application/rdap+json, application/json",
          "User-Agent": "AIScamShield/1.0 (domain-reputation-check)",
        },
        signal: AbortSignal.timeout(intelTimeout),
        redirect: "follow",
      });
      if (!response.ok) continue;
      const data = (await response.json()) as {
        events?: { eventAction?: string; eventDate?: string }[];
        entities?: {
          roles?: string[];
          vcardArray?: unknown[];
        }[];
      };
      const registration = data.events?.find(
        (event) => event.eventAction === "registration",
      );
      if (!registration?.eventDate) continue;
      const created = new Date(registration.eventDate);
      if (Number.isNaN(created.getTime())) continue;
      const ageDays = Math.max(
        0,
        Math.floor((Date.now() - created.getTime()) / 86400000),
      );
      let registrar: string | undefined;
      const registrarEntity = data.entities?.find((entity) =>
        entity.roles?.includes("registrar"),
      );
      const vcard = registrarEntity?.vcardArray?.[1];
      if (Array.isArray(vcard)) {
        const fn = vcard.find(
          (entry) => Array.isArray(entry) && entry[0] === "fn",
        );
        if (Array.isArray(fn) && typeof fn[3] === "string") {
          registrar = fn[3];
        }
      }
      return {
        createdAt: created.toISOString(),
        ageDays,
        registrar,
      };
    } catch {
      // Try the next registry endpoint.
    }
  }
  return {};
}

let openPhishCache: {
  at: number;
  hosts: Set<string>;
  urls: Set<string>;
} | null = null;

async function openPhishMatch(host: string, url: string): Promise<boolean | null> {
  try {
    if (!openPhishCache || Date.now() - openPhishCache.at > 15 * 60 * 1000) {
      const response = await fetch("https://openphish.com/feed.txt", {
        headers: { "User-Agent": "AIScamShield/1.0 (phishing-feed)" },
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return null;
      const text = await response.text();
      const hosts = new Set<string>();
      const urls = new Set<string>();
      for (const line of text.split(/\r?\n/)) {
        const value = line.trim();
        if (!value || !value.startsWith("http")) continue;
        try {
          const parsed = new URL(value);
          hosts.add(parsed.hostname.toLowerCase());
          urls.add(parsed.toString());
        } catch {
          // ignore malformed feed entries
        }
      }
      openPhishCache = { at: Date.now(), hosts, urls };
    }
    return (
      openPhishCache.urls.has(url) ||
      openPhishCache.hosts.has(host.toLowerCase())
    );
  } catch {
    return null;
  }
}

async function safeBrowsingCheck(url: string): Promise<boolean | null> {
  const key = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!key) return null;
  try {
    const response = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(intelTimeout),
        body: JSON.stringify({
          client: {
            clientId: "ai-scam-shield",
            clientVersion: "1.0.0",
          },
          threatInfo: {
            threatTypes: [
              "MALWARE",
              "SOCIAL_ENGINEERING",
              "UNWANTED_SOFTWARE",
              "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
          },
        }),
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { matches?: unknown[] };
    return Array.isArray(data.matches) && data.matches.length > 0;
  } catch {
    return null;
  }
}

async function virusTotalCheck(url: string): Promise<{
  malicious: number;
  suspicious: number;
} | null> {
  const key = process.env.VIRUSTOTAL_API_KEY;
  if (!key) return null;
  try {
    const id = Buffer.from(url)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const response = await fetch(`https://www.virustotal.com/api/v3/urls/${id}`, {
      headers: { "x-apikey": key },
      signal: AbortSignal.timeout(intelTimeout),
    });
    if (response.status === 404) return { malicious: 0, suspicious: 0 };
    if (!response.ok) return null;
    const data = (await response.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: { malicious?: number; suspicious?: number };
        };
      };
    };
    const stats = data.data?.attributes?.last_analysis_stats;
    return {
      malicious: stats?.malicious ?? 0,
      suspicious: stats?.suspicious ?? 0,
    };
  } catch {
    return null;
  }
}

async function urlhausCheck(host: string): Promise<boolean | null> {
  const key = process.env.URLHAUS_AUTH_KEY;
  if (!key) return null;
  try {
    const response = await fetch("https://urlhaus-api.abuse.ch/v1/host/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Auth-Key": key,
      },
      signal: AbortSignal.timeout(intelTimeout),
      body: new URLSearchParams({ host }).toString(),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { query_status?: string };
    return data.query_status === "ok";
  } catch {
    return null;
  }
}

function check(
  id: string,
  name: string,
  provider: string,
  status: IntelligenceCheck["status"],
  detail: string,
): IntelligenceCheck {
  return {
    id,
    name,
    provider,
    status,
    detail,
    evidenceClass: status === "match" ? "verified_intel" : "technical_indicator",
  };
}

const copy = {
  dnsOk: {
    en: "DNS records resolved.",
    fr: "Enregistrements DNS résolus.",
    ar: "تم حل سجلات DNS.",
  },
  dnsFail: {
    en: "DNS lookup unavailable from the analysis server.",
    fr: "Résolution DNS indisponible depuis le serveur d'analyse.",
    ar: "بحث DNS غير متاح من خادم التحليل.",
  },
  dnsNone: {
    en: "No address record found. The domain may not resolve.",
    fr: "Aucun enregistrement d'adresse trouvé. Le domaine pourrait ne pas résoudre.",
    ar: "لم يُعثر على سجل عنوان. قد لا يتم حل النطاق.",
  },
  rdapOk: {
    en: "Registry registration data retrieved.",
    fr: "Données d'enregistrement du registre récupérées.",
    ar: "تم استرداد بيانات التسجيل من السجل.",
  },
  rdapFail: {
    en: "Registry (RDAP) lookup unavailable. Domain age is unknown.",
    fr: "Consultation du registre (RDAP) indisponible. L'âge du domaine est inconnu.",
    ar: "بحث السجل (RDAP) غير متاح. عمر النطاق غير معروف.",
  },
  tlsOk: {
    en: "TLS certificate is trusted for this hostname.",
    fr: "Le certificat TLS est approuvé pour ce nom d'hôte.",
    ar: "شهادة TLS موثوقة لهذا المضيف.",
  },
  tlsFail: {
    en: "TLS certificate is missing or not trusted.",
    fr: "Le certificat TLS est absent ou non approuvé.",
    ar: "شهادة TLS مفقودة أو غير موثوقة.",
  },
  tlsUnknown: {
    en: "TLS inspection unavailable from the analysis server.",
    fr: "Inspection TLS indisponible depuis le serveur d'analyse.",
    ar: "فحص TLS غير متاح من خادم التحليل.",
  },
  configured: {
    en: "Not configured on this deployment.",
    fr: "Non configuré sur ce déploiement.",
    ar: "غير مهيأ على هذا النشر.",
  },
  unavailable: {
    en: "Service unreachable from the analysis server.",
    fr: "Service inaccessible depuis le serveur d'analyse.",
    ar: "الخدمة غير قابلة للوصول من خادم التحليل.",
  },
  noMatch: {
    en: "No match returned at analysis time. This is not a guarantee of safety.",
    fr: "Aucune correspondance renvoyée au moment de l'analyse. Ce n'est pas une garantie de sécurité.",
    ar: "لم تُرجع أي مطابقة وقت التحليل. هذا ليس ضمانًا للسلامة.",
  },
  match: {
    en: "Verified match in threat intelligence.",
    fr: "Correspondance vérifiée dans le renseignement sur les menaces.",
    ar: "مطابقة موثقة في استخبارات التهديدات.",
  },
};

function t(lang: Lang, value: Record<Lang, string>) {
  return value[lang] ?? value.en;
}

export async function runUrlIntelligence(
  structure: UrlStructure,
  lang: Lang,
): Promise<IntelResult> {
  const { url, host, domain, isIp } = structure;
  const normalized = url.toString();
  const checks: IntelligenceCheck[] = [];
  const signals: IntelSignal[] = [];

  const verifiedPromise = Promise.all([
    openPhishMatch(host, normalized),
    safeBrowsingCheck(normalized),
    virusTotalCheck(normalized),
    urlhausCheck(host),
  ]);

  const [dnsResults, registry, certificate] = await Promise.all([
    resolveDns(host),
    isIp
      ? Promise.resolve({} as {
          createdAt?: string;
          ageDays?: number;
          registrar?: string;
        })
      : rdapLookup(domain),
    tlsLookup(host),
  ]);

  const [a4, a6, mx, ns] = dnsResults;
  const addresses =
    (a4.status === "fulfilled" ? a4.value.length : 0) +
    (a6.status === "fulfilled" ? a6.value.length : 0);
  const dnsResolved = addresses > 0;
  const dnsAvailable =
    a4.status === "fulfilled" || a6.status === "fulfilled";
  const mxCount = mx.status === "fulfilled" ? mx.value.length : 0;
  const nsCount = ns.status === "fulfilled" ? ns.value.length : 0;

  if (!isIp) {
    checks.push(
      check(
        "dns",
        "DNS records",
        "Resolver",
        !dnsAvailable
          ? "unavailable"
          : dnsResolved
            ? "clean"
            : "error",
        !dnsAvailable
          ? t(lang, copy.dnsFail)
          : dnsResolved
            ? `${t(lang, copy.dnsOk)} (${addresses} address record${addresses === 1 ? "" : "s"}, ${mxCount} MX, ${nsCount} NS)`
            : t(lang, copy.dnsNone),
      ),
    );
  }

  if (!isIp) {
    if (registry.ageDays === undefined) {
      checks.push(
        check("rdap", "Domain registry (RDAP)", "RDAP", "unavailable", t(lang, copy.rdapFail)),
      );
    } else {
      checks.push(
        check(
          "rdap",
          "Domain registry (RDAP)",
          "RDAP",
          "clean",
          `${t(lang, copy.rdapOk)} ${registry.ageDays} day(s) old.`,
        ),
      );
      if (registry.ageDays <= 30) {
        signals.push({
          id: "very_new_domain",
          severity: "critical",
          weight: 16,
          evidenceClass: "technical_indicator",
          label:
            lang === "fr"
              ? "Domaine enregistré très récemment"
              : lang === "ar"
                ? "نطاق مسجل حديثًا جدًا"
                : "Very recently registered domain",
          description:
            lang === "fr"
              ? `Le registre indique que ce domaine a été créé il y a ${registry.ageDays} jour(s). Les domaines très récents sont surreprésentés dans les campagnes d'hameçonnage, mais ce n'est pas une preuve à lui seul.`
              : lang === "ar"
                ? `يشير السجل إلى أن هذا النطاق أُنشئ قبل ${registry.ageDays} يوم. النطاقات الحديثة جدًا تظهر بكثرة في حملات التصيد، لكن هذا ليس دليلًا بمفرده.`
                : `Registry records show this domain was created ${registry.ageDays} day(s) ago. Very new domains are over-represented in phishing campaigns, but this alone is not proof.`,
        });
      } else if (registry.ageDays <= 120) {
        signals.push({
          id: "new_domain",
          severity: "high",
          weight: 12,
          evidenceClass: "technical_indicator",
          label:
            lang === "fr"
              ? "Domaine récent"
              : lang === "ar"
                ? "نطاق حديث"
                : "Recently registered domain",
          description:
            lang === "fr"
              ? `Le domaine a été créé il y a ${registry.ageDays} jours. Les fraudeurs utilisent souvent des domaines neufs avant qu'ils ne soient signalés.`
              : lang === "ar"
                ? `أُنشئ النطاق قبل ${registry.ageDays} يومًا. غالبًا ما يستخدم المحتالون نطاقات جديدة قبل الإبلاغ عنها.`
                : `The domain was registered ${registry.ageDays} days ago. Fraudsters often use fresh domains before they are reported.`,
        });
      }
    }
  }

  if (certificate.valid) {
    checks.push(
      check(
        "tls",
        "TLS certificate",
        "Direct TLS handshake",
        "clean",
        `${t(lang, copy.tlsOk)}${certificate.issuer ? ` Issuer: ${certificate.issuer}.` : ""}`,
      ),
    );
  } else if (certificate.error === "TLS unavailable" || certificate.error === "TLS timeout") {
    checks.push(
      check("tls", "TLS certificate", "Direct TLS handshake", "unavailable", t(lang, copy.tlsUnknown)),
    );
  } else {
    checks.push(
      check(
        "tls",
        "TLS certificate",
        "Direct TLS handshake",
        "error",
        `${t(lang, copy.tlsFail)}${certificate.error ? ` (${certificate.error})` : ""}`,
      ),
    );
    signals.push({
      id: "tls_untrusted",
      severity: "medium",
      weight: 8,
      evidenceClass: "technical_indicator",
      label:
        lang === "fr"
          ? "Certificat TLS absent ou non approuvé"
          : lang === "ar"
            ? "شهادة TLS مفقودة أو غير موثوقة"
            : "Missing or untrusted TLS certificate",
      description:
        lang === "fr"
          ? "La connexion chiffrée n'a pas pu être validée. Cela peut indiquer une mauvaise configuration ou une infrastructure temporaire, mais certains sites légitimes mal configurés présentent aussi ce défaut."
          : lang === "ar"
            ? "تعذر التحقق من الاتصال المشفر. قد يشير ذلك إلى سوء إعداد أو بنية مؤقتة، لكن بعض المواقع الشرعية سيئة الإعداد تعاني أيضًا من هذا."
            : "The encrypted connection could not be validated. This can indicate misconfiguration or temporary infrastructure, but some legitimate sites are also misconfigured.",
    });
  }

  if (!isIp && dnsAvailable && !dnsResolved) {
    signals.push({
      id: "dns_nxdomain",
      severity: "medium",
      weight: 7,
      evidenceClass: "technical_indicator",
      label:
        lang === "fr"
          ? "Le domaine ne résout pas"
          : lang === "ar"
            ? "النطاق لا يُحل"
            : "Domain does not resolve",
      description:
        lang === "fr"
          ? "Aucun enregistrement d'adresse n'a été trouvé. Le domaine peut être expiré, mal configuré ou déjà retiré."
          : lang === "ar"
            ? "لم يُعثر على سجل عنوان. قد يكون النطاق منتهيًا أو سيئ الإعداد أو أُزيل بالفعل."
            : "No address record was found. The domain may be expired, misconfigured, or already taken down.",
    });
  }

  // --- Verified threat intelligence (only when a service is configured) ---

  const [openPhish, safeBrowsing, virusTotal, urlhaus] = await verifiedPromise;

  checks.push(
    check(
      "openphish",
      "OpenPhish feed",
      "OpenPhish",
      openPhish === null ? "unavailable" : openPhish ? "match" : "clean",
      openPhish === null
        ? t(lang, copy.unavailable)
        : openPhish
          ? t(lang, copy.match)
          : t(lang, copy.noMatch),
    ),
  );

  checks.push(
    check(
      "safe_browsing",
      "Google Safe Browsing",
      "Google",
      safeBrowsing === null
        ? process.env.GOOGLE_SAFE_BROWSING_API_KEY
          ? "unavailable"
          : "not_configured"
        : safeBrowsing
          ? "match"
          : "clean",
      safeBrowsing === null
        ? process.env.GOOGLE_SAFE_BROWSING_API_KEY
          ? t(lang, copy.unavailable)
          : t(lang, copy.configured)
        : safeBrowsing
          ? t(lang, copy.match)
          : t(lang, copy.noMatch),
    ),
  );

  checks.push(
    check(
      "virustotal",
      "VirusTotal",
      "VirusTotal",
      virusTotal === null
        ? process.env.VIRUSTOTAL_API_KEY
          ? "unavailable"
          : "not_configured"
        : virusTotal.malicious > 0
          ? "match"
          : "clean",
      virusTotal === null
        ? process.env.VIRUSTOTAL_API_KEY
          ? t(lang, copy.unavailable)
          : t(lang, copy.configured)
        : virusTotal.malicious > 0
          ? `${virusTotal.malicious} engine(s) flag this URL as malicious, ${virusTotal.suspicious} as suspicious.`
          : virusTotal.suspicious > 0
            ? `${virusTotal.suspicious} engine(s) flag this URL as suspicious.`
            : t(lang, copy.noMatch),
    ),
  );

  checks.push(
    check(
      "urlhaus",
      "URLhaus",
      "abuse.ch",
      urlhaus === null
        ? process.env.URLHAUS_AUTH_KEY
          ? "unavailable"
          : "not_configured"
        : urlhaus
          ? "match"
          : "clean",
      urlhaus === null
        ? process.env.URLHAUS_AUTH_KEY
          ? t(lang, copy.unavailable)
          : t(lang, copy.configured)
        : urlhaus
          ? t(lang, copy.match)
          : t(lang, copy.noMatch),
    ),
  );

  const verifiedMatch =
    openPhish === true ||
    safeBrowsing === true ||
    urlhaus === true ||
    (virusTotal?.malicious ?? 0) > 0;

  if (verifiedMatch) {
    const sources = [
      openPhish ? "OpenPhish" : null,
      safeBrowsing ? "Google Safe Browsing" : null,
      urlhaus ? "URLhaus" : null,
      virusTotal && virusTotal.malicious > 0 ? "VirusTotal" : null,
    ].filter(Boolean);

    signals.push({
      id: "verified_malicious",
      severity: "critical",
      weight: 40,
      evidenceClass: "verified_intel",
      label:
        lang === "fr"
          ? "URL signalée par un service de renseignement"
          : lang === "ar"
            ? "الرابط مُبلغ عنه من خدمة استخبارات"
            : "URL reported by threat intelligence",
      description:
        lang === "fr"
          ? `${sources.join(", ")} a signalé cette URL au moment de l'analyse. C'est un renseignement vérifié, pas une supposition.`
          : lang === "ar"
            ? `أبلغت ${sources.join("، ")} عن هذا الرابط وقت التحليل. هذه معلومات موثقة وليست تخمينًا.`
            : `${sources.join(", ")} reported this URL at analysis time. This is verified intelligence, not a guess.`,
    });
  }

  const intel: UrlIntelligence = {
    submitted: structure.normalized,
    normalized,
    host,
    domain,
    protocol: url.protocol.replace(":", ""),
    isIp,
    facts: structure.facts,
    signals: [...structure.signals, ...signals],
    checks,
    registry:
      registry.ageDays !== undefined
        ? {
            createdAt: registry.createdAt,
            ageDays: registry.ageDays,
            registrar: registry.registrar,
          }
        : undefined,
    tls: certificate
      ? {
          valid: certificate.valid,
          issuer: certificate.issuer,
          validTo: certificate.validTo,
          error: certificate.error,
        }
      : undefined,
    dns: {
      addresses,
      mx: mxCount,
      nameservers: nsCount,
      resolved: dnsResolved,
    },
  };

  return { intel, signals, verifiedMatch };
}
