/**
 * Contact-presence helpers used to enforce the core business rule:
 *
 *   "If a record contains NEITHER a valid email NOR a mobile number,
 *    it MUST be marked as skipped."
 *
 * These run on the AI-mapped record so they judge the normalised output, not
 * the raw CSV noise.
 */

// Pragmatic email check — deliberately permissive but rejects obvious junk.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string | undefined | null): boolean {
  if (!value) return false;
  return EMAIL_RE.test(value.trim());
}

/**
 * A mobile number is "present" if, after stripping formatting, we have a
 * plausible run of digits. We accept 6–15 digits to cover international
 * variance while rejecting stray single digits or years.
 */
export function isValidMobile(
  mobile: string | undefined | null,
  countryCode?: string | undefined | null
): boolean {
  const digits = onlyDigits(mobile);
  if (digits.length < 6 || digits.length > 15) return false;
  // A country code alone is never a valid contact; it must accompany a number.
  void countryCode;
  return true;
}

export function onlyDigits(value: string | undefined | null): string {
  if (!value) return '';
  return value.replace(/\D+/g, '');
}

/**
 * Returns the skip reason if the record has no usable contact, else null.
 * The exact strings match the API contract examples.
 */
export function contactSkipReason(record: {
  email?: string;
  mobile_without_country_code?: string;
  country_code?: string;
}): string | null {
  const hasEmail = isValidEmail(record.email);
  const hasMobile = isValidMobile(record.mobile_without_country_code, record.country_code);

  if (hasEmail || hasMobile) return null;
  return 'Missing email and mobile';
}
