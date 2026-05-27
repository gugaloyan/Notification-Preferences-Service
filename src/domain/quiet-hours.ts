import { DateTime } from 'luxon';

// Returns true if the given ISO datetime falls within [startTime, endTime) in the given IANA timezone.
// Handles overnight ranges like 22:00–08:00 (crosses midnight).
export function isInQuietHours(
  datetime: string,
  startTime: string,
  endTime: string,
  timezone: string,
): boolean {
  const local = DateTime.fromISO(datetime, { zone: timezone });
  if (!local.isValid) return false;

  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);

  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  const nowMinutes = local.hour * 60 + local.minute;

  // overnight: e.g. 22:00–08:00
  if (startMinutes > endMinutes) {
    return nowMinutes >= startMinutes || nowMinutes < endMinutes;
  }

  // same-day: e.g. 10:00–22:00
  return nowMinutes >= startMinutes && nowMinutes < endMinutes;
}
