import { OUT_OF_SCOPE_REPLY } from './copy';
import { contactKey, namesLookAmbiguous } from './identity';
import { extractLinkedInUrl, isLinkedInProfileUrl, normalizeLinkedInUrl } from './linkedin';
import { MAX_CANDIDATES, MAX_MESSAGE_CHARS, MAX_OCR_CHARS } from './limits';
import { extractMemory, openaiConfigured, recommendContacts, routeIntent, type UsageRecord } from './openai';
import { rankContacts, type RankableContact } from './ranking';
import { clip, parseJsonField } from './sanitize';
import { getCookieDataClient } from '@/utils/amplify-server-utils';

type SourceType = 'typed' | 'voice' | 'scan' | 'linkedin_url' | 'linkedin_paste' | 'manual';

export type ChatRequestBody = {
  message?: string;
  sourceType?: SourceType;
  ocrText?: string;
  confirm?: boolean;
};

type ContactRecord = {
  id: string;
  name?: string | null;
  organization?: string | null;
  jobTitle?: string | null;
  skills?: Array<string | null> | null;
  tags?: Array<string | null> | null;
  summary?: string | null;
  relationshipLabel?: string | null;
  linkedinUrl?: string | null;
  status?: 'named' | 'draft' | null;
  normalizedKey?: string | null;
  updatedAt?: string | null;
};

type MemoryRecord = {
  id: string;
  contactId?: string | null;
  originalNote?: string | null;
  sourceType?: string | null;
  conversationSummary?: string | null;
  potentialHelp?: string | null;
  evidenceType?: 'explicit_offer' | 'demonstrated_help' | 'inferred_possibility' | 'unknown' | null;
  locationEvent?: string | null;
};

type PendingRecord = {
  id: string;
  kind?: string | null;
  payload?: unknown;
  prompt?: string | null;
};

function cleanList(values: Array<string | null> | null | undefined): string[] {
  return (values ?? []).filter((item): item is string => Boolean(item));
}

async function saveUsage(client: ReturnType<typeof getCookieDataClient>, usage: UsageRecord | null) {
  if (!usage) return;
  await client.models.UsageLog.create({
    model: usage.model,
    purpose: usage.purpose,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    latencyMs: usage.latencyMs,
    estimatedCostUsd: usage.estimatedCostUsd,
  });
}

async function persistAssistant(
  client: ReturnType<typeof getCookieDataClient>,
  content: string,
  artifacts?: unknown,
) {
  await client.models.ChatMessage.create({
    role: 'assistant',
    content,
    artifacts: artifacts ? JSON.stringify(artifacts) : undefined,
  });
}

async function loadContacts(client: ReturnType<typeof getCookieDataClient>): Promise<ContactRecord[]> {
  const { data } = await client.models.Contact.list({ limit: 100 });
  return (data ?? []) as ContactRecord[];
}

async function loadMemories(client: ReturnType<typeof getCookieDataClient>): Promise<MemoryRecord[]> {
  const { data } = await client.models.Memory.list({ limit: 200 });
  return (data ?? []) as MemoryRecord[];
}

async function loadPending(client: ReturnType<typeof getCookieDataClient>): Promise<PendingRecord | null> {
  const { data } = await client.models.PendingState.list({ limit: 5 });
  return ((data ?? [])[0] as PendingRecord | undefined) ?? null;
}

async function clearPending(client: ReturnType<typeof getCookieDataClient>) {
  const { data } = await client.models.PendingState.list({ limit: 20 });
  for (const item of data ?? []) {
    await client.models.PendingState.delete({ id: item.id });
  }
}

function compactCandidates(contacts: ContactRecord[], memories: MemoryRecord[]): RankableContact[] {
  return contacts.slice(0, MAX_CANDIDATES).map((contact) => ({
    id: contact.id,
    name: contact.name ?? null,
    organization: contact.organization ?? null,
    jobTitle: contact.jobTitle ?? null,
    skills: cleanList(contact.skills),
    summary: contact.summary ?? null,
    tags: cleanList(contact.tags),
    updatedAt: contact.updatedAt ?? null,
    memories: memories
      .filter((memory) => memory.contactId === contact.id)
      .slice(0, 4)
      .map((memory) => ({
        conversationSummary: memory.conversationSummary ?? null,
        potentialHelp: memory.potentialHelp ?? null,
        evidenceType: memory.evidenceType ?? 'unknown',
        locationEvent: memory.locationEvent ?? null,
        originalNote: memory.originalNote ?? null,
      })),
  }));
}

function looksLikeUnknownName(message: string): boolean {
  return /\b(i don'?t know|no name|didn'?t get (his|her|their) name|name unknown|anonymous)\b/i.test(message);
}

function looksLikeYes(message: string): boolean {
  return /^(yes|y|yeah|yep|confirm|do it|delete|merge)\b/i.test(message.trim());
}

function looksLikeNo(message: string): boolean {
  return /^(no|n|nope|cancel|stop|keep)\b/i.test(message.trim());
}

export async function handleChat(body: ChatRequestBody) {
  const client = getCookieDataClient();
  const sourceType: SourceType = body.sourceType ?? 'typed';
  const rawMessage = clip(body.ocrText || body.message || '', sourceType === 'scan' ? MAX_OCR_CHARS : MAX_MESSAGE_CHARS);
  if (!rawMessage) {
    return { reply: 'Please type a note, paste a LinkedIn URL, or scan a card.', artifacts: null };
  }

  await client.models.ChatMessage.create({
    role: 'user',
    content: rawMessage,
    sourceType,
  });

  const pending = await loadPending(client);
  const pendingPayload = parseJsonField<Record<string, unknown>>(pending?.payload, {});

  if (pending?.kind === 'confirm_delete') {
    if (looksLikeYes(rawMessage) || body.confirm) {
      const contactId = String(pendingPayload.contactId ?? '');
      const memories = await loadMemories(client);
      for (const memory of memories.filter((item) => item.contactId === contactId)) {
        await client.models.Memory.delete({ id: memory.id });
      }
      if (contactId) await client.models.Contact.delete({ id: contactId });
      await clearPending(client);
      const reply = 'Deleted.';
      await persistAssistant(client, reply);
      return { reply, artifacts: null };
    }
    if (looksLikeNo(rawMessage)) {
      await clearPending(client);
      const reply = 'Okay, I kept that contact.';
      await persistAssistant(client, reply);
      return { reply, artifacts: null };
    }
  }

  if (pending?.kind === 'confirm_merge') {
    if (looksLikeYes(rawMessage) || body.confirm) {
      const existingId = String(pendingPayload.existingId ?? '');
      const extraction = parseJsonField<Record<string, unknown>>(pendingPayload.extraction, {});
      if (existingId) {
        await client.models.Contact.update({
          id: existingId,
          name: (pendingPayload.name as string | null) ?? undefined,
          organization: (pendingPayload.organization as string | null) ?? undefined,
          jobTitle: (extraction.jobTitle as string | null) ?? undefined,
          skills: (extraction.skills as string[]) ?? undefined,
          summary: (extraction.summary as string | null) ?? undefined,
        });
        await client.models.Memory.create({
          contactId: existingId,
          originalNote: String(pendingPayload.originalNote ?? rawMessage),
          sourceType: (pendingPayload.sourceType as SourceType) ?? 'typed',
          conversationSummary: (extraction.conversationSummary as string | null) ?? undefined,
          potentialHelp: (extraction.potentialHelp as string | null) ?? undefined,
          evidenceType: 'unknown',
          provenance: String(pendingPayload.sourceType ?? 'typed'),
        });
      }
      await clearPending(client);
      const reply = 'Merged.';
      await persistAssistant(client, reply);
      return { reply, artifacts: { contactId: existingId } };
    }
    if (looksLikeNo(rawMessage)) {
      await clearPending(client);
      const reply = 'Okay, I kept them separate.';
      await persistAssistant(client, reply);
      return { reply, artifacts: null };
    }
  }

  const linkedinUrl = extractLinkedInUrl(rawMessage);
  if (linkedinUrl && !isLinkedInProfileUrl(linkedinUrl)) {
    const reply = 'That LinkedIn URL is not a valid profile link. Paste a URL like https://www.linkedin.com/in/example and, if you want enrichment, paste the profile text too.';
    await persistAssistant(client, reply);
    return { reply, artifacts: null };
  }

  if (!openaiConfigured()) {
    const reply = 'OpenAI is not configured on the server. Add OPENAI_API_KEY and try again.';
    await persistAssistant(client, reply);
    return { reply, artifacts: null, error: 'missing_openai_key' };
  }

  const pendingSummary = pending ? `${pending.kind}: ${pending.prompt ?? ''}` : null;

  try {
    const routed = await routeIntent({ message: rawMessage, pendingSummary });
    await saveUsage(client, routed.usage);

    if (routed.result.intent === 'out_of_scope' && routed.result.confidence === 'high' && !routed.result.escalate) {
      await persistAssistant(client, OUT_OF_SCOPE_REPLY);
      return { reply: OUT_OF_SCOPE_REPLY, artifacts: null, skippedMain: true };
    }

    if (routed.result.intent === 'delete') {
      const contacts = await loadContacts(client);
      const hint = (routed.result.name || routed.result.targetHint || rawMessage).toLowerCase();
      const match = contacts.find((contact) => (contact.name ?? '').toLowerCase().includes(hint) || hint.includes((contact.name ?? '').toLowerCase()));
      if (!match) {
        const reply = 'I could not find that contact to delete.';
        await persistAssistant(client, reply);
        return { reply, artifacts: null };
      }
      await clearPending(client);
      await client.models.PendingState.create({
        kind: 'confirm_delete',
        payload: JSON.stringify({ contactId: match.id, name: match.name }),
        prompt: `Delete ${match.name ?? 'this contact'}? Reply yes to confirm.`,
      });
      const reply = `Delete ${match.name ?? 'this draft memory'}? Reply yes to confirm.`;
      await persistAssistant(client, reply, { pending: 'confirm_delete', contactId: match.id });
      return { reply, artifacts: { pending: 'confirm_delete', contactId: match.id } };
    }

    if (routed.result.intent === 'search') {
      const contacts = await loadContacts(client);
      const memories = await loadMemories(client);
      const query = (routed.result.query || rawMessage).toLowerCase();
      const hits = contacts.filter((contact) => {
        const blob = [contact.name, contact.organization, contact.jobTitle, contact.summary, ...cleanList(contact.skills)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return blob.includes(query) || query.split(/\s+/).some((token) => token.length > 2 && blob.includes(token));
      });
      const artifacts = {
        contacts: hits.slice(0, 5).map((contact) => ({
          ...contact,
          memories: memories.filter((memory) => memory.contactId === contact.id),
        })),
      };
      const reply = hits.length ? `Found ${hits.length} matching contact${hits.length === 1 ? '' : 's'}.` : 'No matching contacts.';
      await persistAssistant(client, reply, artifacts);
      return { reply, artifacts };
    }

    if (routed.result.intent === 'recommend' || /\bwho (could|can|might) help\b/i.test(rawMessage)) {
      const contacts = await loadContacts(client);
      const memories = await loadMemories(client);
      const ranked = rankContacts(rawMessage, compactCandidates(contacts, memories), 5);
      const recommended = await recommendContacts({
        query: rawMessage,
        candidatesJson: JSON.stringify(
          ranked.map((item) => ({
            contactId: item.id,
            name: item.name,
            organization: item.organization,
            jobTitle: item.jobTitle,
            skills: item.skills,
            fitHint: item.fit,
            evidence: item.evidence,
            uncertainty: item.uncertainty,
          })),
        ),
      });
      await saveUsage(client, recommended.usage);
      if (!recommended.result.inScope) {
        await persistAssistant(client, OUT_OF_SCOPE_REPLY);
        return { reply: OUT_OF_SCOPE_REPLY, artifacts: null };
      }
      const artifacts = {
        recommendations: recommended.result.results.map((result) => {
          const contact = contacts.find((item) => item.id === result.contactId);
          const heuristic = ranked.find((item) => item.id === result.contactId);
          return {
            contactId: result.contactId,
            name: contact?.name ?? null,
            organization: contact?.organization ?? null,
            jobTitle: contact?.jobTitle ?? null,
            fit: result.fit === 'high' && heuristic?.fit !== 'high' ? heuristic?.fit ?? result.fit : result.fit,
            reason: result.reason,
            evidence: result.evidence,
            uncertainty: result.uncertainty,
            draftMessage: result.draftMessage,
          };
        }),
      };
      const reply = recommended.result.reply;
      await persistAssistant(client, reply, artifacts);
      return { reply, artifacts };
    }

    const extracted = await extractMemory({
      message: pending?.kind === 'missing_name' ? `${String(pendingPayload.originalNote ?? '')}\nFollow-up: ${rawMessage}` : rawMessage,
      sourceType: pending?.kind === 'linkedin_paste' ? 'linkedin_paste' : sourceType,
      pendingSummary,
    });
    await saveUsage(client, extracted.usage);
    const extraction = extracted.result;

    if (!extraction.inScope || extraction.intent === 'out_of_scope') {
      await persistAssistant(client, OUT_OF_SCOPE_REPLY);
      return { reply: OUT_OF_SCOPE_REPLY, artifacts: null };
    }

    const nameFromFollowUp =
      pending?.kind === 'missing_name' && !looksLikeUnknownName(rawMessage) && rawMessage.split(/\s+/).length <= 6
        ? rawMessage.replace(/^(his|her|their) name is\s+/i, '').trim()
        : extraction.name;

    const nameUnknown = extraction.nameUnknown || looksLikeUnknownName(rawMessage) || (pending?.kind === 'missing_name' && looksLikeUnknownName(rawMessage));
    const name = nameUnknown ? null : nameFromFollowUp;
    const organization = extraction.organization;
    const contacts = await loadContacts(client);

    if (!name && !nameUnknown && (extraction.intent === 'create' || sourceType === 'typed' || sourceType === 'voice' || sourceType === 'scan')) {
      await clearPending(client);
      await client.models.PendingState.create({
        kind: 'missing_name',
        payload: JSON.stringify({
          originalNote: pending?.kind === 'missing_name' ? pendingPayload.originalNote : rawMessage,
          extraction,
          sourceType,
        }),
        prompt: 'Did you get their name?',
      });
      const reply = 'Did you get their name?';
      await persistAssistant(client, reply, { pending: 'missing_name' });
      return { reply, artifacts: { pending: 'missing_name' } };
    }

    const normalizedLinkedIn = normalizeLinkedInUrl(extraction.linkedinUrl || linkedinUrl || '') ?? (linkedinUrl ? normalizeLinkedInUrl(linkedinUrl) : null);
    if ((sourceType === 'linkedin_url' || linkedinUrl) && !normalizedLinkedIn) {
      const reply = 'That LinkedIn URL is not valid. Paste a profile URL such as https://www.linkedin.com/in/example.';
      await persistAssistant(client, reply);
      return { reply, artifacts: null };
    }

    const key = contactKey(name, organization);
    const duplicate = key
      ? contacts.find((contact) => contact.normalizedKey === key)
      : name
        ? contacts.find((contact) => namesLookAmbiguous(contact.name ?? '', name) && (!organization || !contact.organization || contact.organization === organization))
        : undefined;

    if (duplicate && extraction.intent !== 'update' && extraction.intent !== 'enrich') {
      await clearPending(client);
      await client.models.PendingState.create({
        kind: 'confirm_merge',
        payload: JSON.stringify({ fromDraft: true, existingId: duplicate.id, extraction, originalNote: rawMessage, sourceType, name, organization }),
        prompt: `${duplicate.name} at ${duplicate.organization ?? 'an unknown organization'} may already exist. Merge?`,
      });
      const reply = `${duplicate.name ?? 'That person'} may already be saved. Merge this note into the existing contact? Reply yes to confirm.`;
      await persistAssistant(client, reply, { pending: 'confirm_merge', contactId: duplicate.id });
      return { reply, artifacts: { pending: 'confirm_merge', contact: duplicate } };
    }

    if (pending?.kind === 'confirm_merge' && looksLikeYes(rawMessage)) {
      // handled above
    }

    const contactInput = {
      name,
      organization,
      jobTitle: extraction.jobTitle,
      skills: extraction.skills,
      tags: extraction.tags,
      summary: extraction.summary,
      relationshipLabel: extraction.relationshipLabel,
      linkedinUrl: normalizedLinkedIn,
      status: name ? ('named' as const) : ('draft' as const),
      normalizedKey: key,
    };

    let contactId = duplicate?.id;
    if (pending?.kind === 'confirm_merge' && pendingPayload.existingId) {
      contactId = String(pendingPayload.existingId);
    }

    if (contactId && (extraction.intent === 'update' || extraction.intent === 'enrich' || duplicate)) {
      await client.models.Contact.update({ id: contactId, ...contactInput });
    } else {
      const created = await client.models.Contact.create(contactInput);
      contactId = created.data?.id;
    }

    const evidenceType = extraction.evidence[0]?.type ?? 'unknown';
    if (contactId) {
      await client.models.Memory.create({
        contactId,
        originalNote: pending?.kind === 'missing_name' ? String(pendingPayload.originalNote ?? rawMessage) : rawMessage,
        sourceType: pending?.kind === 'linkedin_paste' ? 'linkedin_paste' : sourceType,
        meetingDate: extraction.meetingDate,
        locationEvent: extraction.locationEvent,
        conversationSummary: extraction.conversationSummary,
        impression: extraction.impression,
        potentialHelp: extraction.potentialHelp,
        evidenceType,
        provenance: sourceType,
        uncertainty: name ? null : 'Name unknown; stored as a draft memory.',
      });
    }

    if ((sourceType === 'linkedin_url' || linkedinUrl) && sourceType !== 'linkedin_paste' && extraction.intent !== 'enrich') {
      await clearPending(client);
      await client.models.PendingState.create({
        kind: 'linkedin_paste',
        payload: JSON.stringify({ contactId, linkedinUrl: normalizedLinkedIn }),
        prompt: 'Paste profile details if you want me to enrich this contact. A URL alone is not profile content.',
      });
      const reply = 'Saved. A LinkedIn URL is stored, but I did not fetch the profile. Paste the profile text if you want enrichment.';
      const artifacts = { contact: { id: contactId, ...contactInput } };
      await persistAssistant(client, reply, artifacts);
      return { reply, artifacts };
    }

    await clearPending(client);
    const reply = extraction.clarification && !name ? extraction.clarification : 'Saved.';
    const artifacts = { contact: { id: contactId, ...contactInput }, memoryNote: rawMessage };
    await persistAssistant(client, reply, artifacts);
    return { reply, artifacts };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    const reply = /quota|429|rate/i.test(message)
      ? 'The AI quota was reached. Try again later.'
      : /API key|401|incorrect/i.test(message)
        ? 'The OpenAI API key was rejected. Check the server configuration.'
        : 'I could not complete that request. Please try again.';
    console.error('[whomet.chat]', message);
    await persistAssistant(client, reply);
    return { reply, artifacts: null, error: 'chat_failed' };
  }
}
