import { z } from "zod";
import { SEVERITIES, THREAT_CATEGORIES } from "../analysis/types";

/** Model output contract. Anything outside this shape is discarded. */
export const adaptionClassificationSchema = z.object({
  classification: z.enum(["scam", "suspicious", "legitimate"]),
  category: z.enum(THREAT_CATEGORIES),
  severity: z.enum(SEVERITIES),
  confidence: z.number().min(0).max(1),
  indicators: z
    .array(
      z.object({
        id: z.string().min(2).max(60),
        quote: z.string().min(2).max(280),
        note: z.string().max(280).default(""),
      }),
    )
    .max(8)
    .default([]),
  techniques: z.array(z.string().min(2).max(80)).max(6).default([]),
  rationale: z.string().min(20).max(1400),
  protective_action: z.string().min(5).max(500),
});

export type AdaptionClassification = z.infer<typeof adaptionClassificationSchema>;

/**
 * JSON Schema passed to `/chat/completions` as
 * `response_format: { type: "json_schema", json_schema: { ... } }`.
 */
export function buildResponseSchema(indicatorIds: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "classification",
      "category",
      "severity",
      "confidence",
      "indicators",
      "techniques",
      "rationale",
      "protective_action",
    ],
    properties: {
      classification: {
        type: "string",
        enum: ["scam", "suspicious", "legitimate"],
        description: "scam = active fraud; suspicious = credible signs but not conclusive; legitimate = no fraud pattern found.",
      },
      category: {
        type: "string",
        enum: [...THREAT_CATEGORIES],
      },
      severity: {
        type: "string",
        enum: [...SEVERITIES],
      },
      confidence: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description: "Calibrated confidence in the classification, not in the severity.",
      },
      indicators: {
        type: "array",
        maxItems: 8,
        description: "Only indicators from the provided catalog. Quote must be copied verbatim from the content.",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "quote", "note"],
          properties: {
            id: { type: "string", enum: indicatorIds },
            quote: { type: "string" },
            note: { type: "string" },
          },
        },
      },
      techniques: {
        type: "array",
        maxItems: 6,
        items: { type: "string" },
      },
      rationale: { type: "string" },
      protective_action: { type: "string" },
    },
  } as const;
}

export interface AdaptionChatResponse {
  id?: string;
  model?: string;
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    cost?: number;
  };
}

export interface AdaptionModel {
  id: string;
  object?: string;
  owned_by?: string;
  display_name?: string;
  max_input_tokens?: number;
}

export interface AdaptionModelList {
  object?: string;
  data?: AdaptionModel[];
}

export interface AdaptionDatasetSummary {
  id: string;
  name?: string;
  status?: string;
  rowCount?: number;
  createdAt?: string;
}

export interface AdaptionRunSummary {
  id: string;
  status?: string;
  model?: string;
  datasetId?: string;
  bestWinRate?: number;
  iterations?: number;
  maxIterations?: number;
  downloadAvailable?: boolean;
  createdAt?: string;
  completedAt?: string;
  error?: string;
}
