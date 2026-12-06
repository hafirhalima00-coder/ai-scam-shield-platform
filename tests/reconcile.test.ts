import { describe, expect, it } from "vitest";
import type { AdaptionAssessment } from "@/lib/adaption/classifier";
import { reconcileAdaption } from "@/lib/adaption/reconcile";
import type { ScoredSignal } from "@/lib/analysis/score";

const BASE: ScoredSignal[] = [
  {
    id: "urgency",
    label: "Urgency",
    weight: 14,
    severity: "medium",
    category: "phishing",
  },
  {
    id: "account_threat",
    label: "Account threat",
    weight: 18,
    severity: "high",
    category: "phishing",
  },
];

function assessment(overrides: Partial<AdaptionAssessment> = {}): AdaptionAssessment {
  return {
    classification: "scam",
    category: "phishing",
    severity: "high",
    confidence: 0.9,
    indicators: [
      {
        id: "otp_request",
        quote: "send the code",
        note: "",
        accepted: true,
      },
    ],
    techniques: ["credential_theft"],
    rationale: "The message asks for a one-time code under time pressure.",
    protectiveAction: "Do not share the code.",
    model: "test-model",
    latencyMs: 120,
    redactedInput: false,
    ...overrides,
  };
}

describe("reconcileAdaption", () => {
  it("adds anchored model indicators to the deterministic signals", () => {
    const result = reconcileAdaption({
      assessment: assessment(),
      lang: "en",
      deterministicLevel: "high",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    expect(result.block.status).toBe("used");
    expect(result.block.appliedIndicators).toHaveLength(1);
    expect(result.signals).toHaveLength(BASE.length + 1);
  });

  it("never adds more than 3 total weight, so the score moves at most 8 points", () => {
    const result = reconcileAdaption({
      assessment: assessment({
        indicators: [
          { id: "otp_request", quote: "send the code", note: "", accepted: true },
          { id: "secrecy", quote: "do not tell anyone", note: "", accepted: true },
          { id: "urgent", quote: "now", note: "", accepted: true },
        ],
      }),
      lang: "en",
      deterministicLevel: "high",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    const added = result.signals.slice(BASE.length);
    const addedWeight = added.reduce((sum, signal) => sum + signal.weight, 0);
    expect(addedWeight).toBeLessThanOrEqual(3.000001);
    expect(result.scoreAfter - result.scoreBefore).toBeLessThanOrEqual(8);
    expect(result.scoreAfter).toBeGreaterThanOrEqual(result.scoreBefore);
  });

  it("ignores the model entirely when threat intelligence already verified a match", () => {
    const result = reconcileAdaption({
      assessment: assessment(),
      lang: "en",
      deterministicLevel: "critical",
      deterministicCategory: "malicious_url",
      baseSignals: BASE,
      verifiedMatch: true,
    });

    expect(result.block.appliedIndicators).toHaveLength(0);
    expect(result.changed).toBe(false);
  });

  it("ignores the model when confidence is below the 0.6 floor", () => {
    const result = reconcileAdaption({
      assessment: assessment({ confidence: 0.55 }),
      lang: "en",
      deterministicLevel: "high",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    expect(result.block.appliedIndicators).toHaveLength(0);
    expect(result.changed).toBe(false);
  });

  it("ignores the model when it classifies the content as legitimate", () => {
    const result = reconcileAdaption({
      assessment: assessment({ classification: "legitimate" }),
      lang: "en",
      deterministicLevel: "low",
      deterministicCategory: "unknown",
      baseSignals: [],
      verifiedMatch: false,
    });

    expect(result.block.appliedIndicators).toHaveLength(0);
    expect(result.changed).toBe(false);
  });

  it("does not double-count an indicator the rule engine already found", () => {
    const result = reconcileAdaption({
      assessment: assessment({
        indicators: [
          { id: "urgency", quote: "urgent", note: "", accepted: true },
        ],
      }),
      lang: "fr",
      deterministicLevel: "high",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    expect(result.block.appliedIndicators).toHaveLength(0);
    expect(result.changed).toBe(false);
  });

  it("reports disagreement instead of hiding it", () => {
    const result = reconcileAdaption({
      assessment: assessment({ classification: "legitimate", indicators: [] }),
      lang: "en",
      deterministicLevel: "critical",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    expect(result.block.agreement).toBe("disagree");
  });

  it("flags suspicious content with partial agreement against a high rule score", () => {
    const result = reconcileAdaption({
      assessment: assessment({ classification: "suspicious" }),
      lang: "en",
      deterministicLevel: "high",
      deterministicCategory: "phishing",
      baseSignals: BASE,
      verifiedMatch: false,
    });

    expect(result.block.agreement).toBe("partial");
  });
});
