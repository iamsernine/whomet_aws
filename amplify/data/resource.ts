import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  Contact: a
    .model({
      name: a.string(),
      organization: a.string(),
      jobTitle: a.string(),
      skills: a.string().array(),
      tags: a.string().array(),
      summary: a.string(),
      relationshipLabel: a.string(),
      linkedinUrl: a.string(),
      status: a.enum(['named', 'draft']),
      normalizedKey: a.string(),
      memories: a.hasMany('Memory', 'contactId'),
    })
    .secondaryIndexes((index) => [index('normalizedKey')])
    .authorization((allow) => [allow.owner()]),

  Memory: a
    .model({
      contactId: a.id(),
      contact: a.belongsTo('Contact', 'contactId'),
      originalNote: a.string().required(),
      sourceType: a.enum(['typed', 'voice', 'scan', 'linkedin_url', 'linkedin_paste', 'manual']),
      meetingDate: a.string(),
      locationEvent: a.string(),
      conversationSummary: a.string(),
      impression: a.string(),
      potentialHelp: a.string(),
      evidenceType: a.enum(['explicit_offer', 'demonstrated_help', 'inferred_possibility', 'unknown']),
      provenance: a.string(),
      uncertainty: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  ChatMessage: a
    .model({
      role: a.enum(['user', 'assistant', 'system']),
      content: a.string().required(),
      artifacts: a.json(),
      sourceType: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  PendingState: a
    .model({
      kind: a.enum(['missing_name', 'confirm_delete', 'confirm_merge', 'ocr_correction', 'linkedin_paste']),
      payload: a.json().required(),
      prompt: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  UsageLog: a
    .model({
      model: a.string().required(),
      purpose: a.string().required(),
      inputTokens: a.integer(),
      outputTokens: a.integer(),
      latencyMs: a.integer(),
      estimatedCostUsd: a.float(),
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
