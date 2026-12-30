export function validateQrUrl(raw: string): { valid: boolean; normalized: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, normalized: '' };
    }
    if (!parsed.hostname || parsed.hostname.length < 2) {
      return { valid: false, normalized: '' };
    }
    return { valid: true, normalized: parsed.toString().replace(/\/$/, '') || parsed.origin };
  } catch {
    return { valid: false, normalized: '' };
  }
}

export function isLocalOrPreviewHost(rawUrl: string): boolean {
  try {
    const { hostname } = new URL(rawUrl);
    const lower = hostname.toLowerCase();
    return (
      lower === 'localhost' ||
      lower === '127.0.0.1' ||
      lower === '0.0.0.0' ||
      lower.endsWith('.local') ||
      lower.includes('ais-dev-') ||
      lower.includes('ais-pre-') ||
      lower.endsWith('.webcontainer.io') ||
      lower.endsWith('.stackblitz.io')
    );
  } catch {
    return false;
  }
}
