import { INDICATORS, pick } from "./catalog";
import type { IndicatorDef } from "./catalog";
import type { Finding, Lang, Phrase, Severity } from "./types";

export interface IndicatorHit {
  def: IndicatorDef;
  hits: { text: string; start: number; end: number }[];
}

const SEVERITY_ORDER: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

/**
 * Runs every catalog pattern against the raw text. Patterns are intentionally
 * language-agnostic: English, French and Arabic rules all run, because a user
 * may paste mixed-language content.
 */
export function matchIndicators(text: string): IndicatorHit[] {
  const results: IndicatorHit[] = [];

  for (const def of INDICATORS) {
    const hits: { text: string; start: number; end: number }[] = [];
    const maxHits = def.maxHits ?? 6;

    for (const source of def.patterns) {
      let regex: RegExp;
      try {
        regex = new RegExp(source, "giu");
      } catch {
        try {
          regex = new RegExp(source, "gi");
        } catch {
          continue;
        }
      }

      let match: RegExpExecArray | null;
      let guard = 0;
      while ((match = regex.exec(text)) !== null && guard < 50) {
        guard += 1;
        const value = match[0];
        if (!value || !value.trim()) {
          if (regex.lastIndex === match.index) regex.lastIndex += 1;
          continue;
        }
        hits.push({
          text: value,
          start: match.index,
          end: match.index + value.length,
        });
        if (hits.length >= maxHits) break;
      }
      if (hits.length >= maxHits) break;
    }

    if (hits.length > 0) {
      const deduped: typeof hits = [];
      for (const hit of hits) {
        if (
          deduped.some(
            (existing) =>
              hit.start < existing.end && hit.end > existing.start,
          )
        ) {
          continue;
        }
        deduped.push(hit);
      }
      results.push({ def, hits: deduped });
    }
  }

  return results;
}

export function buildContext(text: string, start: number, end: number): string {
  const radius = 52;
  const from = Math.max(0, start - radius);
  const to = Math.min(text.length, end + radius);
  const prefix = from > 0 ? "…" : "";
  const suffix = to < text.length ? "…" : "";
  return `${prefix}${text.slice(from, to).replace(/\s+/g, " ").trim()}${suffix}`;
}

export function buildFindingsWithContext(
  hits: IndicatorHit[],
  lang: Lang,
  text: string,
): Finding[] {
  return hits
    .map(({ def, hits: matches }) => {
      const first = matches[0];
      const evidence: string[] = [
        lang === "fr"
          ? `Expression détectée : « ${first.text.trim()} »`
          : lang === "ar"
            ? `العبارة المكتشفة: «${first.text.trim()}»`
            : `Matched phrase: “${first.text.trim()}”`,
        lang === "fr"
          ? `Contexte : « ${buildContext(text, first.start, first.end)} »`
          : lang === "ar"
            ? `السياق: «${buildContext(text, first.start, first.end)}»`
            : `Context: “${buildContext(text, first.start, first.end)}”`,
      ];
      return {
        id: def.id,
        title: pick(def.title, lang),
        description: pick(def.description, lang),
        severity: def.severity,
        evidence,
        evidenceClass: "technical_indicator" as const,
        techniqueIds: def.techniques,
        scoreContribution: 0,
      };
    })
    .sort((a, b) => SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity]);
}

export function buildPhrases(hits: IndicatorHit[], text: string): Phrase[] {
  const phrases: Phrase[] = [];
  for (const { def, hits: matches } of hits) {
    for (const hit of matches) {
      const overlapping = phrases.find(
        (phrase) => hit.start < phrase.end && hit.end > phrase.start,
      );
      if (overlapping) {
        if (SEVERITY_ORDER[def.severity] > SEVERITY_ORDER[overlapping.severity]) {
          overlapping.severity = def.severity;
          overlapping.indicatorId = def.id;
        }
        continue;
      }
      if (hit.end - hit.start > 160) continue;
      phrases.push({
        text: text.slice(hit.start, hit.end),
        start: hit.start,
        end: hit.end,
        severity: def.severity,
        indicatorId: def.id,
      });
    }
  }
  return phrases.sort((a, b) => a.start - b.start).slice(0, 80);
}

export function findOffsets(text: string, phrase: string): number {
  return text.toLowerCase().indexOf(phrase.toLowerCase());
}
