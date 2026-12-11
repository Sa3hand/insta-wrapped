const utf8 = new TextDecoder('utf-8', { fatal: true });

/**
 * Instagram's JSON stores UTF-8 bytes as if each byte were a Latin-1 character ("Ã©" for "é").
 * Turn those back into real text. Text that already has characters above 0xFF, or whose bytes are
 * not valid UTF-8, is returned as it is.
 */
export function repairText(s: string): string {
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 0xff) return s;
    bytes[i] = c;
  }
  try {
    return utf8.decode(bytes);
  } catch {
    return s;
  }
}
