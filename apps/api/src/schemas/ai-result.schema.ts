import { AI_VERDICTS, DOCUMENT_SLOTS } from '@visago/shared-types';
import { z } from 'zod';

const qualitySchema = z
  .object({
    blurScore: z.number().nullable().optional(),
    resolution: z
      .object({ width: z.number().nonnegative(), height: z.number().nonnegative() })
      .nullable()
      .optional(),
    glareScore: z.number().nullable().optional(),
  })
  .optional();

const extractedSchema = z
  .object({
    fullNameMasked: z.string().nullable().optional(),
    documentNumberMasked: z.string().nullable().optional(),
    expiryDate: z.string().nullable().optional(),
    mrzValid: z.boolean().nullable().optional(),
  })
  .optional();

const findingSchema = z.object({
  documentId: z.string().min(1),
  slot: z.enum(DOCUMENT_SLOTS),
  verdict: z.enum(AI_VERDICTS),
  confidence: z.number().min(0).max(1),
  reasons: z.array(z.string().max(500)).max(50).default([]),
  quality: qualitySchema,
  extracted: extractedSchema,
});

/** Payload du webhook IA (`POST /v1/internal/ai-results`). */
export const aiResultSchema = z.object({
  applicationId: z.string().min(1),
  reference: z.string().trim().min(1),
  provider: z.string().trim().min(1).default('ai-agent'),
  model: z.string().trim().nullable().optional(),
  overallVerdict: z.enum(AI_VERDICTS),
  summary: z.string().trim().min(1).max(4000),
  generatedAt: z.string().optional(),
  documents: z.array(findingSchema).max(20).default([]),
});

export type AiResultInput = z.infer<typeof aiResultSchema>;
export type AiFindingInput = z.infer<typeof findingSchema>;
