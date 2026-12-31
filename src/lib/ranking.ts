export type EvidenceType = 'explicit_offer' | 'demonstrated_help' | 'inferred_possibility' | 'unknown';

export type RankableContact = {
  id: string;
  name: string | null;
  organization: string | null;
  jobTitle: string | null;
  skills: string[] | null;
  summary: string | null;
  tags: string[] | null;
  updatedAt?: string | null;
  memories: Array<{
    conversationSummary: string | null;
    potentialHelp: string | null;
    evidenceType: EvidenceType | null;
    locationEvent: string | null;
    originalNote: string | null;
  }>;
};

export type RankedContact = RankableContact & {
  fit: 'high' | 'medium' | 'low' | 'unknown';
  score: number;
  evidence: string[];
  uncertainty: string;
};

const HELP_WEIGHT: Record<EvidenceType, number> = {
  explicit_offer: 1,
  demonstrated_help: 0.9,
  inferred_possibility: 0.35,
  unknown: 0.1,
};

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((token) => token.length > 2);
}

function overlap(queryTokens: string[], haystack: string): number {
  if (!queryTokens.length) return 0;
  const set = new Set(tokenize(haystack));
  const hits = queryTokens.filter((token) => set.has(token)).length;
  return Math.min(1, hits / Math.max(3, queryTokens.length));
}

export function rankContacts(query: string, contacts: RankableContact[], limit = 5): RankedContact[] {
  const queryTokens = tokenize(query);
  const now = Date.now();

  const ranked = contacts.map((contact) => {
    const blob = [
      contact.name,
      contact.organization,
      contact.jobTitle,
      contact.summary,
      ...(contact.skills ?? []),
      ...(contact.tags ?? []),
      ...contact.memories.flatMap((memory) => [
        memory.conversationSummary,
        memory.potentialHelp,
        memory.locationEvent,
        memory.originalNote,
      ]),
    ]
      .filter(Boolean)
      .join(' ');

    const expertise = overlap(queryTokens, blob);
    const bestEvidence = contact.memories.reduce<EvidenceType>((best, memory) => {
      const current = memory.evidenceType ?? 'unknown';
      return HELP_WEIGHT[current] > HELP_WEIGHT[best] ? current : best;
    }, 'unknown');
    const willingness = HELP_WEIGHT[bestEvidence];

    const updated = contact.updatedAt ? Date.parse(contact.updatedAt) : NaN;
    const ageDays = Number.isFinite(updated) ? (now - updated) / 86_400_000 : 365;
    const recency = Math.max(0, 1 - Math.min(ageDays, 365) / 365);
    const context = Math.min(1, 0.4 + recency * 0.6);

    const raw = 0.45 * expertise + 0.35 * willingness + 0.2 * context;
    const evidence = contact.memories
      .map((memory) => memory.potentialHelp || memory.conversationSummary || memory.originalNote)
      .filter((item): item is string => Boolean(item))
      .slice(0, 3);

    let fit: RankedContact['fit'] = 'unknown';
    if (expertise < 0.08 && bestEvidence === 'unknown') fit = 'unknown';
    else if (raw >= 0.62 && (bestEvidence === 'explicit_offer' || bestEvidence === 'demonstrated_help')) fit = 'high';
    else if (raw >= 0.38) fit = 'medium';
    else fit = 'low';

    const uncertainty =
      fit === 'unknown'
        ? 'No clear evidence that this person can help with that goal.'
        : bestEvidence === 'inferred_possibility' || bestEvidence === 'unknown'
          ? 'Fit is estimated from partial notes. This is not a promise they will help.'
          : 'Fit is estimated from your notes and stated offers, not a guaranteed outcome.';

    return {
      ...contact,
      fit,
      score: Number(raw.toFixed(3)),
      evidence,
      uncertainty,
    };
  });

  return ranked
    .filter((item) => item.fit !== 'unknown' || item.score >= 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
