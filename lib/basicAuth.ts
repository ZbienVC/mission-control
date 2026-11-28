// Checks the browser's "Basic" login header against the expected user and password.
// Kept apart from middleware.ts so it can be tested with plain `node --test`.

// Compare two strings in the same amount of time whether they differ at the
// first character or the last. A plain === stops at the first difference, and
// that tiny timing gap can help someone guess a password one character at a time.
export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// True only when the header carries exactly the expected user and password.
export function checkBasicAuth(header: string | null | undefined, user: string, pass: string): boolean {
  if (!user || !pass || !header || !header.startsWith('Basic ')) return false;
  let decoded: string;
  try { decoded = atob(header.slice(6).trim()); }
  catch { return false; }
  const colon = decoded.indexOf(':');
  if (colon < 0) return false;                       // no "user:password" shape at all
  // Check both parts every time, so a wrong user name takes as long as a wrong password.
  const userOk = safeEqual(decoded.slice(0, colon), user);
  const passOk = safeEqual(decoded.slice(colon + 1), pass);
  return userOk && passOk;
}
