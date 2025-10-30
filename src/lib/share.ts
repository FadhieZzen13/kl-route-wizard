export function encodeRoutePath(path: string[]): string {
  // simple encoding: comma-separated node ids, then URI encode
  return encodeURIComponent(path.join(','));
}

export function decodeRoutePath(s: string): string[] {
  try {
    const decoded = decodeURIComponent(s);
    if (!decoded) return [];
    return decoded.split(',').filter(Boolean);
  } catch (e) {
    return [];
  }
}
