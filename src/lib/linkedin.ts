const LINKEDIN_PROFILE =
  /^https?:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+\/?(?:\?.*)?$/i;

export function extractLinkedInUrl(text: string): string | null {
  const match = text.match(/https?:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+\/?/i);
  return match ? match[0] : null;
}

export function isLinkedInProfileUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    return LINKEDIN_PROFILE.test(url.toString());
  } catch {
    return false;
  }
}

export function normalizeLinkedInUrl(value: string): string | null {
  if (!isLinkedInProfileUrl(value)) return null;
  const url = new URL(value.trim());
  url.hash = '';
  url.search = '';
  const path = url.pathname.replace(/\/+$/, '');
  return `https://www.linkedin.com${path}`;
}
