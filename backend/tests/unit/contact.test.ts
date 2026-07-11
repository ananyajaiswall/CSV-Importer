import { describe, it, expect } from 'vitest';
import { isValidEmail, isValidMobile, contactSkipReason } from '../../src/utils/contact';

describe('isValidEmail', () => {
  it.each(['a@b.com', 'first.last@sub.domain.io', 'x+tag@y.co'])('accepts %s', (v) => {
    expect(isValidEmail(v)).toBe(true);
  });

  it.each(['', 'not-an-email', 'a@b', 'a@@b.com', 'foo bar@x.com'])('rejects %s', (v) => {
    expect(isValidEmail(v)).toBe(false);
  });
});

describe('isValidMobile', () => {
  it('accepts a plausible 10-digit number', () => {
    expect(isValidMobile('9876543210')).toBe(true);
  });

  it('rejects too-short digit runs', () => {
    expect(isValidMobile('123')).toBe(false);
  });

  it('rejects empty', () => {
    expect(isValidMobile('')).toBe(false);
  });
});

describe('contactSkipReason', () => {
  it('returns null when an email is present', () => {
    expect(contactSkipReason({ email: 'a@b.com', mobile_without_country_code: '' })).toBeNull();
  });

  it('returns null when a mobile is present', () => {
    expect(contactSkipReason({ email: '', mobile_without_country_code: '9876543210' })).toBeNull();
  });

  it('returns the skip reason when neither is present', () => {
    expect(contactSkipReason({ email: '', mobile_without_country_code: '' })).toBe(
      'Missing email and mobile'
    );
  });
});
