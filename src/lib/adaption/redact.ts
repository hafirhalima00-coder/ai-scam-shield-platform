/**
 * Privacy reduction before content is sent to a third-party model.
 *
 * The classifier needs the *shape* of a message (urgency, requests, links),
 * not the identity of the person who received it. We therefore mask direct
 * identifiers while preserving the fraud-relevant structure.
 */

const EMAIL_RE = /\b([a-z0-9._%+-]{1,64})@([a-z0-9.-]+\.[a-z]{2,24})\b/gi;
const PHONE_RE = /(?:\+|00)?\d[\d\s().-]{7,17}\d/g;
const CARD_RE = /\b(?:\d[ -]?){13,19}\b/g;
const IBAN_RE = /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g;
const WALLET_RE = /\b(?:0x[a-fA-F0-9]{40}|bc1[a-z0-9]{25,62}|T[1-9A-HJ-NP-Za-km-z]{33})\b/g;

function maskMiddle(value: string, visibleStart = 2, visibleEnd = 2): string {
  const clean = value.replace(/\s+/g, "");
  if (clean.length <= visibleStart + visibleEnd) return "•".repeat(clean.length);
  return (
    clean.slice(0, visibleStart) +
    "•".repeat(Math.min(10, clean.length - visibleStart - visibleEnd)) +
    clean.slice(-visibleEnd)
  );
}

/** Keep the host and path; drop personal query values. */
export function sanitizeUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.search) {
      for (const key of Array.from(url.searchParams.keys())) {
        url.searchParams.set(key, "•••");
      }
    }
    if (url.username) url.username = "•••";
    if (url.password) url.password = "•••";
    return url.toString();
  } catch {
    return raw;
  }
}

export function redactForModel(input: string): string {
  let text = input.slice(0, 6000);

  // Wallets and IBANs before generic number masking.
  text = text.replace(WALLET_RE, (value) => maskMiddle(value, 6, 4));
  text = text.replace(IBAN_RE, (value) => `${value.slice(0, 2)}••••${value.slice(-4)}`);
  text = text.replace(CARD_RE, (value) => `•••• ${value.replace(/\D/g, "").slice(-4)}`);

  // Emails: keep the domain so brand impersonation stays visible.
  text = text.replace(EMAIL_RE, (_match, local: string, domain: string) => {
    const head = local.slice(0, 1) || "•";
    return `${head}•••@${domain}`;
  });

  // Phone numbers: keep the last two digits.
  text = text.replace(PHONE_RE, (value) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 9) return value;
    return `+${"•".repeat(Math.max(4, digits.length - 4))}${digits.slice(-2)}`;
  });

  // Long digit runs that survived (account numbers, references).
  text = text.replace(/\b\d{9,}\b/g, (value) => `${value.slice(0, 2)}••••${value.slice(-2)}`);

  // URLs: strip personal query parameters.
  text = text.replace(/\bhttps?:\/\/[^\s<>"')]+/gi, (value) => sanitizeUrl(value));

  return text;
}
