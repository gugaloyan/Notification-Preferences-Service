import { isInQuietHours } from '../../src/domain/quiet-hours';

describe('isInQuietHours', () => {
  // same-day range 10:00–22:00
  describe('same-day range', () => {
    it('is inside range', () => {
      expect(isInQuietHours('2026-05-21T15:00:00Z', '10:00', '22:00', 'UTC')).toBe(true);
    });

    it('is before range', () => {
      expect(isInQuietHours('2026-05-21T09:00:00Z', '10:00', '22:00', 'UTC')).toBe(false);
    });

    it('is after range', () => {
      expect(isInQuietHours('2026-05-21T22:30:00Z', '10:00', '22:00', 'UTC')).toBe(false);
    });

    it('is at start boundary (inclusive)', () => {
      expect(isInQuietHours('2026-05-21T10:00:00Z', '10:00', '22:00', 'UTC')).toBe(true);
    });

    it('is at end boundary (exclusive)', () => {
      expect(isInQuietHours('2026-05-21T22:00:00Z', '10:00', '22:00', 'UTC')).toBe(false);
    });
  });

  // overnight range 22:00–08:00
  describe('overnight range (crosses midnight)', () => {
    it('is inside range after midnight', () => {
      expect(isInQuietHours('2026-05-21T02:00:00Z', '22:00', '08:00', 'UTC')).toBe(true);
    });

    it('is inside range before midnight', () => {
      expect(isInQuietHours('2026-05-21T23:00:00Z', '22:00', '08:00', 'UTC')).toBe(true);
    });

    it('is outside range during the day', () => {
      expect(isInQuietHours('2026-05-21T12:00:00Z', '22:00', '08:00', 'UTC')).toBe(false);
    });

    it('is at start boundary (inclusive)', () => {
      expect(isInQuietHours('2026-05-21T22:00:00Z', '22:00', '08:00', 'UTC')).toBe(true);
    });
  });

  describe('timezone conversion', () => {
    // UTC 20:00 = Europe/Moscow 23:00 (UTC+3)
    it('converts UTC datetime to user timezone before checking', () => {
      const utcDatetime = '2026-05-21T20:00:00Z';
      // In Europe/Moscow this is 23:00, which is inside 22:00–08:00
      expect(isInQuietHours(utcDatetime, '22:00', '08:00', 'Europe/Moscow')).toBe(true);
    });

    it('is outside quiet hours when timezone shifts it out', () => {
      const utcDatetime = '2026-05-21T10:00:00Z';
      // In Europe/Moscow this is 13:00, outside 22:00–08:00
      expect(isInQuietHours(utcDatetime, '22:00', '08:00', 'Europe/Moscow')).toBe(false);
    });
  });

  it('returns false for invalid datetime', () => {
    expect(isInQuietHours('not-a-date', '22:00', '08:00', 'UTC')).toBe(false);
  });
});
