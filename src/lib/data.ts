import type { BackendClient } from '@aws-amplifygen3/backend-client-js';
import {
  contactToRow,
  mapChat,
  mapContact,
  mapMemory,
  mapPending,
  type ChatRecord,
  type ContactRecord,
  type MemoryRecord,
  type PendingRecord,
} from '@/lib/records';

type Client = BackendClient;

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function listContacts(client: Client, limit = 100): Promise<ContactRecord[]> {
  const { data, error } = await client.from('contacts').select('*').order('updated_at', { ascending: false }).limit(limit);
  fail(error);
  return (data ?? []).map(mapContact);
}

export async function listMemories(client: Client, limit = 200): Promise<MemoryRecord[]> {
  const { data, error } = await client.from('memories').select('*').order('created_at', { ascending: false }).limit(limit);
  fail(error);
  return (data ?? []).map(mapMemory);
}

export async function listChat(client: Client, limit = 50): Promise<ChatRecord[]> {
  const { data, error } = await client.from('chat_messages').select('*').order('created_at', { ascending: true }).limit(limit);
  fail(error);
  return (data ?? []).map(mapChat);
}

export async function listPending(client: Client, limit = 20): Promise<PendingRecord[]> {
  const { data, error } = await client.from('pending_state').select('*').order('created_at', { ascending: false }).limit(limit);
  fail(error);
  return (data ?? []).map(mapPending);
}

export async function createChat(
  client: Client,
  input: { role: string; content: string; artifacts?: unknown; sourceType?: string },
) {
  const { error } = await client.from('chat_messages').insert({
    role: input.role,
    content: input.content,
    artifacts: input.artifacts ?? null,
    source_type: input.sourceType ?? null,
  });
  fail(error);
}

export async function createContact(client: Client, contact: Partial<ContactRecord>) {
  const { data, error } = await client.from('contacts').insert(contactToRow(contact)).select('id').single();
  fail(error);
  return data?.id as string | undefined;
}

export async function updateContact(client: Client, id: string, contact: Partial<ContactRecord>) {
  const { error } = await client.from('contacts').update(contactToRow(contact, { partial: true })).eq('id', id);
  fail(error);
}

export async function deleteContact(client: Client, id: string) {
  const { error } = await client.from('contacts').delete().eq('id', id);
  fail(error);
}

export async function createMemory(
  client: Client,
  input: {
    contactId: string;
    originalNote: string;
    sourceType?: string | null;
    meetingDate?: string | null;
    locationEvent?: string | null;
    conversationSummary?: string | null;
    impression?: string | null;
    potentialHelp?: string | null;
    evidenceType?: string | null;
    provenance?: string | null;
    uncertainty?: string | null;
  },
) {
  const { error } = await client.from('memories').insert({
    contact_id: input.contactId,
    original_note: input.originalNote,
    source_type: input.sourceType ?? null,
    meeting_date: input.meetingDate ?? null,
    location_event: input.locationEvent ?? null,
    conversation_summary: input.conversationSummary ?? null,
    impression: input.impression ?? null,
    potential_help: input.potentialHelp ?? null,
    evidence_type: input.evidenceType ?? null,
    provenance: input.provenance ?? null,
    uncertainty: input.uncertainty ?? null,
  });
  fail(error);
}

export async function deleteMemory(client: Client, id: string) {
  const { error } = await client.from('memories').delete().eq('id', id);
  fail(error);
}

export async function createPending(client: Client, input: { kind: string; payload: unknown; prompt?: string }) {
  const { error } = await client.from('pending_state').insert({
    kind: input.kind,
    payload: input.payload,
    prompt: input.prompt ?? null,
  });
  fail(error);
}

export async function clearPending(client: Client) {
  const pending = await listPending(client);
  for (const item of pending) {
    const { error } = await client.from('pending_state').delete().eq('id', item.id);
    fail(error);
  }
}

export async function createUsage(
  client: Client,
  usage: {
    model: string;
    purpose: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
    estimatedCostUsd: number;
  },
) {
  const { error } = await client.from('usage_logs').insert({
    model: usage.model,
    purpose: usage.purpose,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    latency_ms: usage.latencyMs,
    estimated_cost_usd: usage.estimatedCostUsd,
  });
  fail(error);
}

export async function deleteAllRows(client: Client, table: string) {
  const { data, error } = await client.from(table).select('id').limit(1000);
  fail(error);
  for (const row of data ?? []) {
    const deleted = await client.from(table).delete().eq('id', row.id);
    fail(deleted.error);
  }
}
