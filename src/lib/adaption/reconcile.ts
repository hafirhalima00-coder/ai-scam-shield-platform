import { INDICATOR_BY_ID, CATEGORY_LABELS, SEVERITY_LABELS, pick } from "../analysis/catalog";
import { scoreSignals, type ScoredSignal } from "../analysis/score";
import type {
  AdaptionBlock,
  Lang,
  RiskLevel,
  ThreatCategory,
} from "../analysis/types";
import type { AdaptionAssessment } from "./classifier";

/** Maximum score influence the external model may have. */
const MAX_ADDED_WEIGHT = 3;
const MIN_CONFIDENCE = 0.6;

const LEVEL_ORDER: Record<RiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

const CLASS_TO_LEVEL: Record<AdaptionAssessment["classification"], number> = {
  legitimate: 0,
  suspicious: 1,
  scam: 3,
};

function agreementFor(
  level: RiskLevel,
  classification: AdaptionAssessment["classification"],
): AdaptionBlock["agreement"] {
  const deterministic = LEVEL_ORDER[level];
  const model = CLASS_TO_LEVEL[classification];
  const gap = Math.abs(deterministic - model);
  if (gap === 0) return "agree";
  if (gap === 1) return "partial";
  return "disagree";
}

const NOTES = {
  agree: {
    en: "An independent Adaption model reviewed the same content and reached the same conclusion.",
    fr: "Un modèle Adaption indépendant a examiné le même contenu et abouti à la même conclusion.",
    ar: "راجع نموذج Adaption مستقل المحتوى نفسه ووصل إلى الاستنتاج ذاته.",
  },
  partial: {
    en: "The Adaption model sees the same warning signs but rates the confidence differently. The rule engine remains authoritative.",
    fr: "Le modèle Adaption relève les mêmes signaux mais évalue la confiance différemment. Le moteur de règles reste la référence.",
    ar: "يرصد نموذج Adaption المؤشرات نفسها لكنه يقيّم الثقة بشكل مختلف. يبقى محرك القواعد هو المرجع.",
  },
  disagree: {
    en: "The Adaption model disagrees with the rule engine. This is shown rather than hidden: treat the disagreement as a reason to verify manually.",
    fr: "Le modèle Adaption est en désaccord avec le moteur de règles. Ce désaccord est affiché, pas masqué : considérez-le comme une raison de vérifier manuellement.",
    ar: "يختلف نموذج Adaption مع محرك القواعد. يُعرض هذا الاختلاف بدل إخفائه: اعتبره سببًا للتحقق يدويًا.",
  },
  insufficient: {
    en: "The Adaption model did not return a usable assessment for this content.",
    fr: "Le modèle Adaption n'a pas renvoyé d'évaluation exploitable pour ce contenu.",
    ar: "لم يُرجع نموذج Adaption تقييمًا صالحًا لهذا المحتوى.",
  },
  capped: {
    en: "Model-reported indicators can add at most 8 points, and only when the quoted evidence appears verbatim in the content.",
    fr: "Les indicateurs du modèle peuvent ajouter au maximum 8 points, et uniquement si la preuve citée apparaît mot pour mot dans le contenu.",
    ar: "يمكن لمؤشرات النموذج أن تضيف 8 نقاط كحد أقصى، وفقط إذا ظهر الدليل المقتبس حرفيًا في المحتوى.",
  },
} as const;

export interface ReconcileInput {
  assessment: AdaptionAssessment;
  lang: Lang;
  deterministicLevel: RiskLevel;
  deterministicCategory: ThreatCategory;
  baseSignals: ScoredSignal[];
  verifiedMatch: boolean;
}

export interface ReconcileResult {
  signals: ScoredSignal[];
  block: AdaptionBlock;
  scoreBefore: number;
  scoreAfter: number;
  changed: boolean;
}

export function reconcileAdaption(input: ReconcileInput): ReconcileResult {
  const { assessment, lang, baseSignals, verifiedMatch } = input;

  const scoreBefore = scoreSignals(baseSignals, lang, verifiedMatch).risk.score;
  const agreement = agreementFor(input.deterministicLevel, assessment.classification);

  const baseIds = new Set(baseSignals.map((signal) => signal.id));
  const accepted = assessment.indicators.filter(
    (vote) => vote.accepted && !baseIds.has(vote.id),
  );

  const canApply =
    !verifiedMatch &&
    assessment.classification !== "legitimate" &&
    assessment.confidence >= MIN_CONFIDENCE &&
    accepted.length > 0;

  const applied: AdaptionBlock["appliedIndicators"] = [];
  const addedSignals: ScoredSignal[] = [];

  if (canApply) {
    const perVote = Math.min(1.5, MAX_ADDED_WEIGHT / accepted.length);
    for (const vote of accepted) {
      const definition = INDICATOR_BY_ID.get(vote.id);
      if (!definition) continue;
      addedSignals.push({
        id: vote.id,
        label: pick(definition.title, lang),
        weight: perVote,
        severity: definition.severity,
        category: definition.category,
      });
      applied.push({
        id: vote.id,
        label: pick(definition.title, lang),
        quote: vote.quote,
      });
    }
  }

  const signals = addedSignals.length ? [...baseSignals, ...addedSignals] : baseSignals;
  const scoreAfter = scoreSignals(signals, lang, verifiedMatch).risk.score;

  const rejectedIndicators = assessment.indicators.filter((vote) => !vote.accepted).length;
  const categoryLabel = pick(CATEGORY_LABELS[assessment.category], lang);
  const severityLabel = pick(SEVERITY_LABELS[assessment.severity], lang);

  const noteParts = [pick(NOTES[agreement], lang)];
  if (applied.length > 0) {
    noteParts.push(pick(NOTES.capped, lang));
  }
  if (rejectedIndicators > 0) {
    noteParts.push(
      lang === "fr"
        ? `${rejectedIndicators} indicateur(s) du modèle ont été écartés car la citation exacte était introuvable.`
        : lang === "ar"
          ? `تم استبعاد ${rejectedIndicators} من مؤشرات النموذج لتعذر العثور على الاقتباس الحرفي.`
          : `${rejectedIndicators} model indicator(s) were discarded because the exact quote could not be found.`,
    );
  }
  if (verifiedMatch) {
    noteParts.push(
      lang === "fr"
        ? "Une correspondance vérifiée existe déjà : la contribution du modèle est ignorée."
        : lang === "ar"
          ? "توجد مطابقة موثقة بالفعل: يُتجاهل إسهام النموذج."
          : "A verified intelligence match already exists, so the model's weight is ignored.",
    );
  }

  const block: AdaptionBlock = {
    status: "used",
    model: assessment.model,
    latencyMs: assessment.latencyMs,
    classification: assessment.classification,
    category: assessment.category,
    categoryLabel,
    severity: assessment.severity,
    confidence: assessment.confidence,
    appliedIndicators: applied,
    rejectedIndicators,
    agreement,
    note: `${noteParts.join(" ")} (${severityLabel} · ${categoryLabel})`,
    rationale: assessment.rationale,
    protectiveAction: assessment.protectiveAction,
    scoreBefore,
    scoreAfter,
  };

  return {
    signals,
    block,
    scoreBefore,
    scoreAfter,
    changed: scoreAfter !== scoreBefore,
  };
}

export function unavailableAdaptionBlock(params: {
  status: "unavailable" | "not_configured" | "disabled" | "rejected";
  code?: string;
  lang: Lang;
  score: number;
}): AdaptionBlock {
  const { status, code, lang, score } = params;
  const messages = {
    not_configured: {
      en: "Adaption is not configured on this deployment. The deterministic engine produced this report alone.",
      fr: "Adaption n'est pas configuré sur ce déploiement. Le moteur déterministe a produit ce rapport seul.",
      ar: "Adaption غير مهيأ على هذا النشر. أنتج المحرك الحتمي هذا التقرير بمفرده.",
    },
    disabled: {
      en: "Adaption is configured but disabled for this environment.",
      fr: "Adaption est configuré mais désactivé pour cet environnement.",
      ar: "Adaption مهيأ لكنه معطّل في هذه البيئة.",
    },
    unavailable: {
      en: "Adaption was unreachable or timed out during this scan. The report is complete without it.",
      fr: "Adaption était inaccessible ou a expiré pendant cette analyse. Le rapport est complet sans lui.",
      ar: "تعذر الوصول إلى Adaption أو انتهت المهلة أثناء هذا الفحص. التقرير مكتمل بدونه.",
    },
    rejected: {
      en: "Adaption returned output that failed validation and was discarded.",
      fr: "Adaption a renvoyé une sortie invalide, qui a été écartée.",
      ar: "أرجع Adaption مخرجات فشلت في التحقق وتم استبعادها.",
    },
  } as const;

  return {
    status,
    code,
    appliedIndicators: [],
    rejectedIndicators: 0,
    agreement: "insufficient",
    note: messages[status][lang],
    scoreBefore: score,
    scoreAfter: score,
  };
}
