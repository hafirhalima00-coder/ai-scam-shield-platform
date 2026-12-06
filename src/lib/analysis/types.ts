import { z } from "zod";

export const LANGUAGES = ["en", "fr", "ar"] as const;
export type Lang = (typeof LANGUAGES)[number];

export const CONTENT_TYPES = [
  "message",
  "email",
  "url",
  "offer",
  "job",
  "investment",
  "payment",
  "social",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CHANNELS = [
  "sms",
  "whatsapp",
  "email",
  "web",
  "social",
  "other",
] as const;
export type Channel = (typeof CHANNELS)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const RISK_LEVELS = ["low", "medium", "high", "critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const THREAT_CATEGORIES = [
  "phishing",
  "smishing",
  "malicious_url",
  "fake_website",
  "giveaway_scam",
  "job_scam",
  "investment_fraud",
  "payment_fraud",
  "impersonation",
  "social_engineering",
  "unknown",
] as const;
export type ThreatCategory = (typeof THREAT_CATEGORIES)[number];

export const EVIDENCE_CLASSES = [
  "verified_intel",
  "technical_indicator",
  "ai_assessment",
  "unverified",
] as const;
export type EvidenceClass = (typeof EVIDENCE_CLASSES)[number];

export type Localized = Record<Lang, string>;

export const analysisRequestSchema = z.object({
  contentType: z.enum(CONTENT_TYPES),
  content: z
    .string()
    .trim()
    .min(6, "Content is too short to analyze.")
    .max(8000, "Content exceeds the 8,000 character limit."),
  sender: z.string().trim().max(200).optional(),
  subject: z.string().trim().max(300).optional(),
  channel: z.enum(CHANNELS).optional(),
  language: z.enum(LANGUAGES).default("en"),
});

export type AnalysisRequest = z.infer<typeof analysisRequestSchema>;

export interface Finding {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  evidence: string[];
  evidenceClass: EvidenceClass;
  techniqueIds: string[];
  scoreContribution: number;
}

export interface Technique {
  id: string;
  name: string;
  description: string;
  evidenceClass: EvidenceClass;
}

export type ActionPriority = "immediate" | "recommended" | "if_compromised";

export interface RecommendedAction {
  id: string;
  title: string;
  description: string;
  priority: ActionPriority;
}

export interface Phrase {
  text: string;
  start: number;
  end: number;
  severity: Severity;
  indicatorId: string;
}

export type CheckState =
  | "match"
  | "clean"
  | "not_configured"
  | "unavailable"
  | "error"
  | "skipped";

export interface IntelligenceCheck {
  id: string;
  name: string;
  provider: string;
  status: CheckState;
  detail: string;
  evidenceClass: EvidenceClass;
}

export interface UrlSignal {
  id: string;
  label: string;
  description: string;
  severity: Severity;
  evidenceClass: EvidenceClass;
}

export interface UrlIntelligence {
  submitted: string;
  normalized?: string;
  host?: string;
  domain?: string;
  protocol?: string;
  isIp: boolean;
  facts: { label: string; value: string }[];
  signals: UrlSignal[];
  checks: IntelligenceCheck[];
  registry?: {
    createdAt?: string;
    ageDays?: number;
    registrar?: string;
  };
  tls?: {
    valid: boolean;
    issuer?: string;
    validTo?: string;
    error?: string;
  };
  dns?: {
    addresses: number;
    mx: number;
    nameservers: number;
    resolved: boolean;
  };
}

export interface Confidence {
  level: "low" | "medium" | "high";
  label: string;
  reason: string;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  category: ThreatCategory;
  categoryLabel: string;
  confidence: Confidence;
}

export interface EngineInfo {
  narrative: "ai" | "deterministic";
  provider?: string;
  model?: string;
  narrativeNote: string;
  scoringVersion: string;
  checks: IntelligenceCheck[];
  limitations: string[];
}

export interface AdaptionIndicatorNote {
  id: string;
  label: string;
  quote: string;
}

export interface AdaptionBlock {
  status: "used" | "unavailable" | "not_configured" | "disabled" | "rejected";
  code?: string;
  model?: string;
  latencyMs?: number;
  classification?: "scam" | "suspicious" | "legitimate";
  category?: ThreatCategory;
  categoryLabel?: string;
  severity?: Severity;
  confidence?: number;
  appliedIndicators: AdaptionIndicatorNote[];
  rejectedIndicators: number;
  agreement: "agree" | "partial" | "disagree" | "insufficient";
  note: string;
  rationale?: string;
  protectiveAction?: string;
  scoreBefore: number;
  scoreAfter: number;
}

export interface AnalysisReport {
  id: string;
  createdAt: string;
  contentType: ContentType;
  language: Lang;
  input: {
    content: string;
    sender?: string;
    subject?: string;
    channel?: Channel;
  };
  risk: RiskAssessment;
  summary: string;
  explanation: string;
  findings: Finding[];
  techniques: Technique[];
  phrases: Phrase[];
  actions: RecommendedAction[];
  urlIntel?: UrlIntelligence;
  adaption?: AdaptionBlock;
  engine: EngineInfo;
  meta: {
    indicatorCount: number;
    families: number;
    textLength: number;
    topContributors: { id: string; label: string; points: number }[];
  };
}

export type StoredScan = AnalysisReport;

export const aiNarrativeSchema = z.object({
  summary: z.string().min(10).max(600),
  explanation: z.string().min(20).max(2600),
  techniques: z
    .array(
      z.object({
        name: z.string().min(2).max(90),
        description: z.string().min(5).max(400),
      }),
    )
    .max(6)
    .default([]),
  actions: z
    .array(
      z.object({
        title: z.string().min(3).max(120),
        description: z.string().min(5).max(400),
        priority: z.enum(["immediate", "recommended", "if_compromised"]),
      }),
    )
    .max(6)
    .default([]),
  uncertainty: z.string().min(3).max(500).default(""),
});

export type AiNarrative = z.infer<typeof aiNarrativeSchema>;
