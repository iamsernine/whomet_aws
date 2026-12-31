export function normalizeName(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeOrg(value: string | null | undefined): string {
  return normalizeName(value);
}

export function contactKey(name: string | null | undefined, organization: string | null | undefined): string | null {
  const n = normalizeName(name);
  if (!n) return null;
  const org = normalizeOrg(organization);
  return org ? `${n}::${org}` : n;
}

export function namesLookAmbiguous(a: string, b: string): boolean {
  const left = normalizeName(a);
  const right = normalizeName(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return left.includes(right) || right.includes(left);
}
