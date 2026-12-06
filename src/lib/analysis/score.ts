import {
  CATEGORY_LABELS,
  CONFIDENCE_LABELS,
  LEVEL_LABELS,
  pick,
} from "./catalog";
import type {
  Confidence,
  Lang,
  RiskAssessment,
  RiskLevel,
  Severity,
  ThreatCategory,
} from "./types";

export const SCORING_VERSION = "1.0.0";

export interface ScoredSignal {
  id: string;
  label: string;
  weight: number;
  severity: Severity;
  category?: ThreatCategory;
}

export interface ScoreResult {
  risk: RiskAssessment;
  topContributors: { id: string; label: string; points: number }[];
  effectiveWeight: number;
  independentFamilies: number;
}

const DISCOUNT = 0.82;
const CURVE = 42;
const VERIFIED_FLOOR = 93;
const MAX_SCORE = 97;

export function levelForScore(score: number): RiskLevel {
  if (score >= 75) return "critical";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

export function scoreSignals(
  signals: ScoredSignal[],
  lang: Lang,
  verifiedMatch: boolean,
): ScoreResult {
  // Deduplicate by indicator id, keeping the highest weight seen.
  const byId = new Map<string, ScoredSignal>();
  for (const signal of signals) {
    const existing = byId.get(signal.id);
    if (!existing || signal.weight > existing.weight) {
      byId.set(signal.id, signal);
    }
  }

  const unique = Array.from(byId.values()).sort((a, b) => b.weight - a.weight);

  let effectiveWeight = 0;
  unique.forEach((signal, index) => {
    effectiveWeight += signal.weight * Math.pow(DISCOUNT, index);
  });

  let score = Math.round(100 * (1 - Math.exp(-effectiveWeight / CURVE)));
  if (verifiedMatch) score = Math.max(score, VERIFIED_FLOOR);
  score = Math.max(0, Math.min(MAX_SCORE, score));

  const level = levelForScore(score);

  const categoryWeights = new Map<ThreatCategory, number>();
  for (const signal of unique) {
    const category = signal.category ?? "malicious_url";
    categoryWeights.set(
      category,
      (categoryWeights.get(category) ?? 0) + signal.weight,
    );
  }

  let category: ThreatCategory = "unknown";
  let maxCategoryWeight = 0;
  for (const [candidate, weight] of categoryWeights.entries()) {
    if (weight > maxCategoryWeight) {
      category = candidate;
      maxCategoryWeight = weight;
    }
  }
  if (category === "unknown" && verifiedMatch) category = "malicious_url";

  const families = new Set(unique.map((signal) => signal.category ?? "malicious_url")).size;

  let confidence: Confidence;
  if (verifiedMatch) {
    confidence = {
      level: "high",
      label: pick(CONFIDENCE_LABELS.high, lang),
      reason:
        lang === "fr"
          ? "Une correspondance vérifiée a été renvoyée par un service de renseignement sur les menaces."
          : lang === "ar"
            ? "أُعيدت مطابقة موثقة من خدمة استخبارات التهديدات."
            : "A verified match was returned by a threat-intelligence service.",
    };
  } else if (unique.length === 0) {
    confidence = {
      level: "low",
      label: pick(CONFIDENCE_LABELS.low, lang),
      reason:
        lang === "fr"
          ? "Aucun indicateur connu n'a été détecté. Cela ne prouve pas que le contenu est sûr."
          : lang === "ar"
            ? "لم يُكتشف أي مؤشر معروف. هذا لا يثبت أن المحتوى آمن."
            : "No known indicators were detected. This does not prove the content is safe.",
    };
  } else if (effectiveWeight >= 45 || families >= 3) {
    confidence = {
      level: "high",
      label: pick(CONFIDENCE_LABELS.high, lang),
      reason:
        lang === "fr"
          ? `${unique.length} indicateurs issus de ${families} familles distinctes se renforcent mutuellement.`
          : lang === "ar"
            ? `${unique.length} مؤشرات من ${families} عائلات مختلفة تعزز بعضها.`
            : `${unique.length} indicators across ${families} distinct families reinforce each other.`,
    };
  } else if (effectiveWeight >= 18 || families >= 2) {
    confidence = {
      level: "medium",
      label: pick(CONFIDENCE_LABELS.medium, lang),
      reason:
        lang === "fr"
          ? `${unique.length} indicateur(s) observé(s) dans ${families} famille(s). Le contexte reste nécessaire avant toute conclusion.`
          : lang === "ar"
            ? `لوحظ ${unique.length} مؤشرًا في ${families} عائلة. لا يزال السياق ضروريًا قبل أي استنتاج.`
            : `${unique.length} indicator(s) observed across ${families} family(ies). Context is still needed before a conclusion.`,
    };
  } else {
    confidence = {
      level: "low",
      label: pick(CONFIDENCE_LABELS.low, lang),
      reason:
        lang === "fr"
          ? "Seuls quelques signaux faibles ont été observés. Le niveau de risque reste prudent."
          : lang === "ar"
            ? "لوحظت إشارات ضعيفة قليلة فقط. يبقى مستوى المخاطر حذرًا."
            : "Only a few weak signals were observed. The risk level remains cautious.",
    };
  }

  const totalPointsWeight = unique.reduce((sum, item) => sum + item.weight, 0) || 1;
  const topContributors = unique.slice(0, 6).map((signal) => ({
    id: signal.id,
    label: signal.label,
    points: Math.max(1, Math.round((signal.weight / totalPointsWeight) * score)),
  }));

  return {
    risk: {
      score,
      level,
      category,
      categoryLabel: pick(CATEGORY_LABELS[category], lang),
      confidence,
    },
    topContributors,
    effectiveWeight,
    independentFamilies: families,
  };
}

export function levelLabel(level: RiskLevel, lang: Lang) {
  return pick(LEVEL_LABELS[level], lang);
}
