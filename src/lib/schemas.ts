import { z } from 'zod';

export const IntentSchema = z.enum([
  'create',
  'update',
  'search',
  'recommend',
  'delete',
  'scan',
  'enrich',
  'merge',
  'out_of_scope',
]);

export const RouterResultSchema = z.object({
  intent: IntentSchema,
  confidence: z.enum(['high', 'medium', 'low']),
  escalate: z.boolean(),
  query: z.string().nullable(),
  name: z.string().nullable(),
  targetHint: z.string().nullable(),
});

export const EvidenceSchema = z.object({
  type: z.enum(['explicit_offer', 'demonstrated_help', 'inferred_possibility', 'unknown']),
  text: z.string(),
});

export const ExtractionSchema = z.object({
  intent: IntentSchema,
  inScope: z.boolean(),
  name: z.string().nullable(),
  organization: z.string().nullable(),
  jobTitle: z.string().nullable(),
  skills: z.array(z.string()),
  tags: z.array(z.string()),
  summary: z.string().nullable(),
  relationshipLabel: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  meetingDate: z.string().nullable(),
  locationEvent: z.string().nullable(),
  conversationSummary: z.string().nullable(),
  impression: z.string().nullable(),
  potentialHelp: z.string().nullable(),
  evidence: z.array(EvidenceSchema),
  nameUnknown: z.boolean(),
  clarification: z.string().nullable(),
  reply: z.string(),
});

export const RecommendationSchema = z.object({
  inScope: z.boolean(),
  reply: z.string(),
  noSuitablePerson: z.boolean(),
  results: z.array(
    z.object({
      contactId: z.string(),
      fit: z.enum(['high', 'medium', 'low', 'unknown']),
      reason: z.string(),
      evidence: z.array(z.string()),
      uncertainty: z.string(),
      draftMessage: z.string().nullable(),
    }),
  ),
});

export type RouterResult = z.infer<typeof RouterResultSchema>;
export type ExtractionResult = z.infer<typeof ExtractionSchema>;
export type RecommendationResult = z.infer<typeof RecommendationSchema>;
