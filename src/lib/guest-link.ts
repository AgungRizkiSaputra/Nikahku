// Deterministic tamper-evident signature for personalized guest invitation URLs
const LINK_SALT = 'MAVENA_ATELIER_INVITE_2026';

export function signGuestLink(slug: string, guestName: string): string {
  const payload = `${LINK_SALT}:${slug.trim().toLowerCase()}:${guestName.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).slice(0, 12);
}

export function verifyGuestLink(slug: string, guestName: string, sig: string): boolean {
  if (!slug || !guestName || !sig) return false;
  return signGuestLink(slug, guestName) === sig.trim();
}
