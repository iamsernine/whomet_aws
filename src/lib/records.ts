export type SourceType = 'typed' | 'voice' | 'scan' | 'linkedin_url' | 'linkedin_paste' | 'manual';

export type ContactRecord = {
  id: string;
  name?: string | null;
  organization?: string | null;
  jobTitle?: string | null;
  skills?: string[] | null;
  tags?: string[] | null;
  summary?: string | null;
  relationshipLabel?: string | null;
  linkedinUrl?: string | null;
  status?: 'named' | 'draft' | null;
  normalizedKey?: string | null;
  updatedAt?: string | null;
};

export type MemoryRecord = {
  id: string;
  contactId?: string | null;
  originalNote?: string | null;
  sourceType?: string | null;
  conversationSummary?: string | null;
  potentialHelp?: string | null;
  evidenceType?: 'explicit_offer' | 'demonstrated_help' | 'inferred_possibility' | 'unknown' | null;
  locationEvent?: string | null;
};

export type ChatRecord = {
  id: string;
  role: string;
  content: string;
  artifacts?: unknown;
  createdAt?: string | null;
};

export type PendingRecord = {
  id: string;
  kind?: string | null;
  payload?: unknown;
  prompt?: string | null;
};

export type ContactRow = {
  id: string;
  name: string | null;
  organization: string | null;
  job_title: string | null;
  skills: string[] | null;
  tags: string[] | null;
  summary: string | null;
  relationship_label: string | null;
  linkedin_url: string | null;
  status: 'named' | 'draft' | null;
  normalized_key: string | null;
  updated_at: string | null;
};

export type MemoryRow = {
  id: string;
  contact_id: string | null;
  original_note: string | null;
  source_type: string | null;
  conversation_summary: string | null;
  potential_help: string | null;
  evidence_type: MemoryRecord['evidenceType'];
  location_event: string | null;
};

export type ChatRow = {
  id: string;
  role: string;
  content: string;
  artifacts: unknown;
  created_at: string | null;
};

export type PendingRow = {
  id: string;
  kind: string | null;
  payload: unknown;
  prompt: string | null;
};

export function mapContact(row: ContactRow): ContactRecord {
  return {
    id: row.id,
    name: row.name,
    organization: row.organization,
    jobTitle: row.job_title,
    skills: row.skills,
    tags: row.tags,
    summary: row.summary,
    relationshipLabel: row.relationship_label,
    linkedinUrl: row.linkedin_url,
    status: row.status,
    normalizedKey: row.normalized_key,
    updatedAt: row.updated_at,
  };
}

export function mapMemory(row: MemoryRow): MemoryRecord {
  return {
    id: row.id,
    contactId: row.contact_id,
    originalNote: row.original_note,
    sourceType: row.source_type,
    conversationSummary: row.conversation_summary,
    potentialHelp: row.potential_help,
    evidenceType: row.evidence_type,
    locationEvent: row.location_event,
  };
}

export function mapChat(row: ChatRow): ChatRecord {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    artifacts: row.artifacts,
    createdAt: row.created_at,
  };
}

export function mapPending(row: PendingRow): PendingRecord {
  return {
    id: row.id,
    kind: row.kind,
    payload: row.payload,
    prompt: row.prompt,
  };
}

export function contactToRow(contact: Partial<ContactRecord>, { partial = false } = {}) {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const assign = (key: string, value: unknown) => {
    if (!partial || value !== undefined) row[key] = value ?? (key === 'skills' || key === 'tags' ? [] : null);
  };
  assign('name', contact.name);
  assign('organization', contact.organization);
  assign('job_title', contact.jobTitle);
  assign('skills', contact.skills);
  assign('tags', contact.tags);
  assign('summary', contact.summary);
  assign('relationship_label', contact.relationshipLabel);
  assign('linkedin_url', contact.linkedinUrl);
  if (!partial || contact.status !== undefined) row.status = contact.status ?? 'draft';
  assign('normalized_key', contact.normalizedKey);
  return row;
}
