import { randomUUID } from "node:crypto";
import { classifyWithAdaption } from "../adaption/classifier";
import { reconcileAdaption, unavailableAdaptionBlock } from "../adaption/reconcile";
import { generateNarrative } from "./ai";
import { INDICATOR_BY_ID, pick } from "./catalog";
import { runUrlIntelligence } from "./intel";
import { buildFindingsWithContext, buildPhrases, matchIndicators } from "./matcher";
import {
  buildActions,
  buildDeterministicNarrative,
  buildTechniques,
} from "./narrative";
import { SCORING_VERSION, scoreSignals } from "./score";
import type { ScoredSignal } from "./score";
import type {
  AdaptionBlock,
  AnalysisReport,
  AnalysisRequest,
  CheckState,
  Finding,
  IntelligenceCheck,
  Lang,
  Technique,
  ThreatCategory,
  UrlIntelligence,
  UrlSignal,
} from "./types";
import { analyzeUrlStructure, extractUrls, normalizeUrlInput } from "./urls";

export class AnalysisError extends Error {
  code: string;
  status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "AnalysisError";
    this.code = code;
    this.status = status;
  }
}

const SEVERITY_RANK: Record<Finding["severity"], number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const URL_CATEGORY: Record<string, ThreatCategory> = {
  brand_lookalike: "fake_website",
  credential_path: "fake_website",
  verified_malicious: "malicious_url",
  punycode_host: "fake_website",
  mixed_script: "fake_website",
};

const LIMITATIONS: Record<Lang, string[]> = {
  en: [
    "Pattern matches are observable indicators, not proof of criminal intent.",
    "Threat-intelligence results only appear when a provider is configured and reachable at analysis time.",
    "We never open, render or execute submitted URLs, so page content, JavaScript and redirect chains are not inspected.",
    "A missing threat-intelligence match does not certify a site or sender as safe.",
    "The AI narrative is generated from a fixed evidence packet; the risk score is computed separately by the deterministic engine.",
  ],
  fr: [
    "Les correspondances de motifs sont des indicateurs observables, pas des preuves d'intention criminelle.",
    "Les résultats de renseignement n'apparaissent que si un fournisseur est configuré et joignable au moment de l'analyse.",
    "Nous n'ouvrons, n'affichons et n'exécutons jamais les URL soumises : le contenu, le JavaScript et les chaînes de redirection ne sont pas inspectés.",
    "L'absence de correspondance dans un service de renseignement ne certifie pas qu'un site ou un expéditeur est sûr.",
    "La narration IA est générée à partir d'un paquet de preuves fixe ; le score de risque est calculé séparément par le moteur déterministe.",
  ],
  ar: [
    "مطابقات الأنماط مؤشرات قابلة للملاحظة وليست دليلًا على نية إجرامية.",
    "تظهر نتائج استخبارات التهديدات فقط عندما يكون المزود مهيأً ومتاحًا وقت التحليل.",
    "لا نفتح الروابط المرسلة أو نعرضها أو نشغّلها أبدًا، لذا لا يُفحص محتوى الصفحة أو JavaScript أو سلاسل إعادة التوجيه.",
    "غياب مطابقة في استخبارات التهديدات لا يشهد بأن الموقع أو المرسل آمن.",
    "يُولَّد السرد بالذكاء الاصطناعي من حزمة أدلة ثابتة؛ ويُحسب درجة المخاطر بشكل منفصل بواسطة المحرك الحتمي.",
  ],
};

const NARRATIVE_NOTE = {
  ai: {
    en: "Narrative generated from the fixed evidence packet. The model cannot change the risk score.",
    fr: "Narration générée à partir du paquet de preuves fixe. Le modèle ne peut pas modifier le score de risque.",
    ar: "وُلّد السرد من حزمة الأدلة الثابتة. لا يمكن للنموذج تغيير درجة المخاطر.",
  },
  failed: {
    en: "AI enrichment was configured but unavailable at analysis time. This report was composed by the deterministic engine.",
    fr: "L'enrichissement IA était configuré mais indisponible au moment de l'analyse. Ce rapport a été composé par le moteur déterministe.",
    ar: "كان إثراء الذكاء الاصطناعي مهيأً لكنه غير متاح وقت التحليل. أُعدّ هذا التقرير بواسطة المحرك الحتمي.",
  },
  none: {
    en: "No AI provider is configured. This report was composed by the deterministic rule engine.",
    fr: "Aucun fournisseur d'IA n'est configuré. Ce rapport a été composé par le moteur de règles déterministe.",
    ar: "لا يوجد مزود ذكاء اصطناعي مهيأ. أُعدّ هذا التقرير بواسطة محرك القواعد الحتمي.",
  },
};

const ANALYST_NOTE = {
  en: "Analyst note",
  fr: "Note d'analyse",
  ar: "ملاحظة تحليلية",
};

const INVALID_URL = {
  en: "The submitted URL could not be parsed. Use a full address such as https://example.com/path.",
  fr: "L'URL soumise n'a pas pu être analysée. Utilisez une adresse complète comme https://exemple.com/chemin.",
  ar: "تعذر تحليل الرابط المرسل. استخدم عنوانًا كاملًا مثل https://example.com/path.",
};

function urlSignalToFinding(
  signal: UrlSignal & { weight?: number },
  lang: Lang,
  intel?: UrlIntelligence,
): Finding {
  const evidence: string[] = [];
  if (intel?.normalized) {
    evidence.push(
      lang === "fr"
        ? `URL analysée : ${intel.normalized}`
        : lang === "ar"
          ? `الرابط الذي تم تحليله: ${intel.normalized}`
          : `Analyzed URL: ${intel.normalized}`,
    );
  }
  if (signal.evidenceClass === "verified_intel") {
    const matches = intel?.checks.filter((check) => check.status === "match") ?? [];
    for (const match of matches) {
      evidence.push(`${match.name}: ${match.detail}`);
    }
  } else {
    evidence.push(
      lang === "fr"
        ? "Détecté lors de l'inspection structurelle de l'URL (sans ouvrir la page)."
        : lang === "ar"
          ? "رُصد أثناء الفحص الهيكلي للرابط (دون فتح الصفحة)."
          : "Detected during structural URL inspection (the page was not opened).",
    );
  }

  return {
    id: signal.id,
    title: signal.label,
    description: signal.description,
    severity: signal.severity,
    evidence,
    evidenceClass: signal.evidenceClass,
    techniqueIds: [],
    scoreContribution: 0,
  };
}

function narrativeCheck(
  lang: Lang,
  usedAi: boolean,
  provider?: string,
  model?: string,
): IntelligenceCheck {
  return {
    id: "narrative",
    name:
      lang === "fr"
        ? "Narration du rapport"
        : lang === "ar"
          ? "سرد التقرير"
          : "Report narrative",
    provider: usedAi ? provider ?? "AI provider" : "Deterministic engine",
    status: usedAi ? "clean" : "unavailable",
    detail: usedAi
      ? lang === "fr"
        ? `Narration générée par ${provider ?? "le fournisseur IA"} (${model ?? "modèle"}) à partir des preuves fixes.`
        : lang === "ar"
          ? `وُلّد السرد بواسطة ${provider ?? "مزود الذكاء الاصطناعي"} (${model ?? "نموذج"}) من الأدلة الثابتة.`
          : `Narrative generated by ${provider ?? "the AI provider"} (${model ?? "model"}) from the fixed evidence.`
      : lang === "fr"
        ? "Narration générée par le moteur déterministe."
        : lang === "ar"
          ? "وُلّد السرد بواسطة المحرك الحتمي."
          : "Narrative generated by the deterministic engine.",
    evidenceClass: usedAi ? "ai_assessment" : "technical_indicator",
  };
}

function adaptionCheck(block: AdaptionBlock, lang: Lang): IntelligenceCheck {
  const used = block.status === "used";
  const state: CheckState = used
    ? block.appliedIndicators.length > 0
      ? "match"
      : "clean"
    : block.status === "rejected"
      ? "error"
      : block.status === "not_configured" || block.status === "disabled"
        ? "not_configured"
        : "unavailable";

  let detail: string;
  if (used) {
    detail =
      lang === "fr"
        ? `Revue indépendante terminée (${Math.round((block.confidence ?? 0) * 100)} % de confiance). ${block.appliedIndicators.length} indicateur(s) ajouté(s) après vérification de la citation exacte.`
        : lang === "ar"
          ? `اكتملت المراجعة المستقلة (ثقة ${Math.round((block.confidence ?? 0) * 100)}٪). أُضيف ${block.appliedIndicators.length} مؤشرًا بعد التحقق من الاقتباس الحرفي.`
          : `Independent review completed (${Math.round((block.confidence ?? 0) * 100)}% confidence). ${block.appliedIndicators.length} indicator(s) added after exact-quote verification.`;
  } else if (block.status === "rejected") {
    detail =
      lang === "fr"
        ? "La sortie du modèle a échoué à la validation et a été écartée."
        : lang === "ar"
          ? "فشلت مخرجات النموذج في التحقق وتم استبعادها."
          : "The model output failed validation and was discarded.";
  } else if (block.status === "not_configured" || block.status === "disabled") {
    detail =
      lang === "fr"
        ? "Aucune clé Adaption n'est configurée côté serveur."
        : lang === "ar"
          ? "لا يوجد مفتاح Adaption مهيأ على الخادم."
          : "No Adaption key is configured on the server.";
  } else {
    detail =
      lang === "fr"
        ? `Modèle indisponible (${block.code ?? "erreur inconnue"}). Le rapport reste complet sans lui.`
        : lang === "ar"
          ? `النموذج غير متاح (${block.code ?? "خطأ غير معروف"}). يبقى التقرير مكتملًا بدونه.`
          : `Model unavailable (${block.code ?? "unknown error"}). The report remains complete without it.`;
  }

  return {
    id: "adaption_classifier",
    name:
      lang === "fr"
        ? "Classificateur Adaption"
        : lang === "ar"
          ? "مصنّف Adaption"
          : "Adaption classifier",
    provider: block.model ? `Adaption · ${block.model}` : "Adaption",
    status: state,
    detail,
    evidenceClass: used ? "ai_assessment" : "technical_indicator",
  };
}

export async function analyzeContent(
  request: AnalysisRequest,
): Promise<AnalysisReport> {
  const lang = request.language;
  const content = request.content
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();

  if (content.length < 6) {
    throw new AnalysisError("content_too_short", 422, "Content is too short.");
  }

  const extracted = extractUrls(content);
  const candidateUrl =
    request.contentType === "url"
      ? extracted[0] ?? content
      : extracted[0];

  let primaryStructure = candidateUrl
    ? analyzeUrlStructure(candidateUrl, lang)
    : null;

  if (request.contentType === "url") {
    if (!primaryStructure) {
      const normalized = normalizeUrlInput(content);
      primaryStructure = normalized
        ? analyzeUrlStructure(normalized.toString(), lang)
        : null;
    }
    if (!primaryStructure) {
      throw new AnalysisError("invalid_url", 422, pick(INVALID_URL, lang));
    }
  }

  // Kick off the external classifier alongside URL intelligence so a scan is
  // bounded by the slowest step, not the sum of both.
  const adaptionOutcomePromise = classifyWithAdaption({
    contentType: request.contentType,
    language: lang,
    content,
    hasUrl: Boolean(candidateUrl),
  });

  const urlIntel = primaryStructure
    ? await runUrlIntelligence(primaryStructure, lang)
    : null;

  const otherStructures = extracted
    .slice(1, 3)
    .map((value) => analyzeUrlStructure(value, lang))
    .filter((value): value is NonNullable<typeof value> => Boolean(value))
    .filter((value) => value.host !== primaryStructure?.host);

  const matches = matchIndicators(content);
  const indicatorFindings = buildFindingsWithContext(matches, lang, content);

  const urlSignals = [
    ...(urlIntel?.signals ?? []),
    ...otherStructures.flatMap((structure) => structure.signals),
  ];

  const findingIds = new Set(indicatorFindings.map((finding) => finding.id));
  const urlFindings = urlSignals
    .filter((signal) => !findingIds.has(signal.id))
    .map((signal) =>
      urlSignalToFinding(
        signal,
        lang,
        signal.id === "verified_malicious" || urlIntel?.signals.includes(signal)
          ? urlIntel?.intel
          : undefined,
      ),
    );

  const findings = [...indicatorFindings, ...urlFindings];

  const scoredSignals: ScoredSignal[] = [];
  for (const { def } of matches) {
    scoredSignals.push({
      id: def.id,
      label: pick(def.title, lang),
      weight: def.weight,
      severity: def.severity,
      category: def.category,
    });
  }
  for (const signal of urlSignals) {
    scoredSignals.push({
      id: signal.id,
      label: signal.label,
      weight: signal.weight,
      severity: signal.severity,
      category: URL_CATEGORY[signal.id] ?? "malicious_url",
    });
  }

  const verifiedMatch = Boolean(urlIntel?.verifiedMatch);
  const baseScore = scoreSignals(scoredSignals, lang, verifiedMatch);

  const adaptionOutcome = await adaptionOutcomePromise;
  let scoreResult = baseScore;
  let adaptionBlock: AdaptionBlock;

  if (adaptionOutcome.status === "ok") {
    const reconciled = reconcileAdaption({
      assessment: adaptionOutcome.assessment,
      lang,
      deterministicLevel: baseScore.risk.level,
      deterministicCategory: baseScore.risk.category,
      baseSignals: scoredSignals,
      verifiedMatch,
    });

    adaptionBlock = reconciled.block;
    if (reconciled.changed) {
      scoreResult = scoreSignals(reconciled.signals, lang, verifiedMatch);
    }

    // Model-reported indicators only become findings once their quote was
    // verified against the submitted content inside reconcileAdaption.
    for (const note of reconciled.block.appliedIndicators) {
      const definition = INDICATOR_BY_ID.get(note.id);
      if (!definition) continue;
      if (findings.some((finding) => finding.id === note.id)) continue;
      findings.push({
        id: note.id,
        title: pick(definition.title, lang),
        description: pick(definition.description, lang),
        severity: definition.severity,
        evidence: [
          lang === "fr"
            ? `Citation du modèle Adaption : « ${note.quote} »`
            : lang === "ar"
              ? `اقتباس نموذج Adaption: «${note.quote}»`
              : `Adaption model quote: “${note.quote}”`,
          lang === "fr"
            ? "Indicateur signalé par un modèle indépendant et retrouvé mot pour mot dans le contenu."
            : lang === "ar"
              ? "مؤشر أبلغ عنه نموذج مستقل ووُجد حرفيًا في المحتوى."
              : "Indicator reported by an independent model and found verbatim in the content.",
        ],
        evidenceClass: "ai_assessment",
        techniqueIds: definition.techniques,
        scoreContribution: 0,
      });
    }
  } else {
    adaptionBlock = unavailableAdaptionBlock({
      status: adaptionOutcome.status,
      code: adaptionOutcome.code,
      lang,
      score: baseScore.risk.score,
    });
  }

  const contribution = new Map(
    scoreResult.topContributors.map((item) => [item.id, item.points]),
  );
  for (const finding of findings) {
    finding.scoreContribution = contribution.get(finding.id) ?? 0;
  }
  findings.sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity],
  );

  const techniqueIds = Array.from(
    new Set([
      ...matches.flatMap(({ def }) => def.techniques),
      ...adaptionBlock.appliedIndicators.flatMap(
        (note) => INDICATOR_BY_ID.get(note.id)?.techniques ?? [],
      ),
    ]),
  );
  let techniques: Technique[] = buildTechniques(lang, techniqueIds);
  const actions = buildActions(
    lang,
    scoreResult.risk,
    findings,
    techniqueIds,
    Boolean(urlIntel),
    Boolean(urlIntel?.verifiedMatch),
  );

  const deterministic = buildDeterministicNarrative({
    lang,
    risk: scoreResult.risk,
    findings,
    urlIntel: urlIntel?.intel,
    verifiedMatch: Boolean(urlIntel?.verifiedMatch),
    contentType: request.contentType,
  });

  const ai = await generateNarrative({
    lang,
    contentType: request.contentType,
    content,
    score: scoreResult.risk.score,
    level: scoreResult.risk.level,
    category: scoreResult.risk.categoryLabel,
    verifiedMatch: Boolean(urlIntel?.verifiedMatch),
    findings: findings.map((finding) => ({
      title: finding.title,
      severity: finding.severity,
      evidence: finding.description,
      class: finding.evidenceClass,
    })),
    checks: (urlIntel?.intel.checks ?? []).map((check) => ({
      name: check.name,
      status: check.status,
      detail: check.detail,
    })),
    urlFacts: urlIntel?.intel.facts ?? [],
  });

  let summary = deterministic.summary;
  let explanation = deterministic.explanation;

  if (ai) {
    summary = ai.narrative.summary;
    explanation = ai.narrative.explanation;
    if (ai.narrative.uncertainty.trim()) {
      explanation += `\n\n${pick(ANALYST_NOTE, lang)}: ${ai.narrative.uncertainty.trim()}`;
    }

    const existingTechniques = new Set(
      techniques.map((technique) => technique.name.toLowerCase()),
    );
    for (const technique of ai.narrative.techniques) {
      if (existingTechniques.has(technique.name.toLowerCase())) continue;
      existingTechniques.add(technique.name.toLowerCase());
      techniques.push({
        id: `ai_technique_${techniques.length}`,
        name: technique.name,
        description: technique.description,
        evidenceClass: "ai_assessment",
      });
    }
    techniques = techniques.slice(0, 8);

    const existingActions = new Set(
      actions.map((action) => action.title.toLowerCase()),
    );
    for (const action of ai.narrative.actions) {
      if (actions.length >= 8) break;
      if (existingActions.has(action.title.toLowerCase())) continue;
      existingActions.add(action.title.toLowerCase());
      actions.push({
        id: `ai_action_${actions.length}`,
        title: action.title,
        description: action.description,
        priority: action.priority,
      });
    }
  }

  const checks = [...(urlIntel?.intel.checks ?? [])];
  checks.push(adaptionCheck(adaptionBlock, lang));
  checks.push(
    narrativeCheck(lang, Boolean(ai), ai?.provider, ai?.model),
  );

  const id = randomUUID();
  const report: AnalysisReport = {
    id,
    createdAt: new Date().toISOString(),
    contentType: request.contentType,
    language: lang,
    input: {
      content,
      sender: request.sender,
      subject: request.subject,
      channel: request.channel,
    },
    risk: scoreResult.risk,
    summary,
    explanation,
    findings,
    techniques,
    phrases: buildPhrases(matches, content),
    actions,
    urlIntel: urlIntel?.intel,
    adaption: adaptionBlock,
    engine: {
      narrative: ai ? "ai" : "deterministic",
      provider: ai?.provider,
      model: ai?.model,
      narrativeNote: pick(
        ai ? NARRATIVE_NOTE.ai : urlIntel || process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || process.env.QWEN_API_KEY
          ? NARRATIVE_NOTE.failed
          : NARRATIVE_NOTE.none,
        lang,
      ),
      scoringVersion: SCORING_VERSION,
      checks,
      limitations: LIMITATIONS[lang],
    },
    meta: {
      indicatorCount: findings.length,
      families: scoreResult.independentFamilies,
      textLength: content.length,
      topContributors: scoreResult.topContributors,
    },
  };

  return report;
}
