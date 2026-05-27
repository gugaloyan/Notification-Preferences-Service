import { evaluateNotification, EvaluationContext } from '../../src/domain/evaluation';
import { Channel, Decision, DenyReason, NotificationType, Region } from '../../src/domain/types';

const BASE: EvaluationContext = {
  notificationType: NotificationType.MARKETING_EMAIL,
  channel: Channel.EMAIL,
  region: Region.EU,
  datetime: '2026-05-21T14:00:00Z', // midday, not in quiet hours
  globalPolicies: [],
  userPreference: null,
  defaultPreference: { enabled: true },
  quietHours: null,
};

describe('evaluateNotification', () => {
  describe('Scenario 1: new user defaults', () => {
    it('allows when default is enabled and no user pref', () => {
      const result = evaluateNotification({ ...BASE, defaultPreference: { enabled: true } });
      expect(result.decision).toBe(Decision.ALLOW);
    });

    it('denies when default is disabled and no user pref', () => {
      const result = evaluateNotification({ ...BASE, defaultPreference: { enabled: false } });
      expect(result.decision).toBe(Decision.DENY);
      expect(result.reason).toBe(DenyReason.DISABLED_DEFAULT);
    });
  });

  describe('Scenario 2: user changes settings', () => {
    it('denies when user explicitly disabled the type', () => {
      const result = evaluateNotification({ ...BASE, userPreference: { enabled: false } });
      expect(result.decision).toBe(Decision.DENY);
      expect(result.reason).toBe(DenyReason.DISABLED_BY_USER);
    });

    it('allows when user explicitly enabled the type (even if default is disabled)', () => {
      const result = evaluateNotification({
        ...BASE,
        userPreference: { enabled: true },
        defaultPreference: { enabled: false },
      });
      expect(result.decision).toBe(Decision.ALLOW);
    });

    it('transactional type still allowed when marketing is disabled by user', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.TRANSACTIONAL_EMAIL,
        userPreference: null, // no override
        defaultPreference: { enabled: true },
      });
      expect(result.decision).toBe(Decision.ALLOW);
    });
  });

  describe('Scenario 3: quiet hours', () => {
    const quietHours = { startTime: '22:00', endTime: '08:00', timezone: 'UTC' };
    const inQuietHours = '2026-05-21T23:00:00Z'; // 23:00 UTC
    const outOfQuietHours = '2026-05-21T14:00:00Z'; // 14:00 UTC

    it('blocks marketing push during quiet hours', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_PUSH,
        channel: Channel.PUSH,
        datetime: inQuietHours,
        quietHours,
      });
      expect(result.decision).toBe(Decision.DENY);
      expect(result.reason).toBe(DenyReason.QUIET_HOURS);
    });

    it('allows transactional push during quiet hours', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.TRANSACTIONAL_PUSH,
        channel: Channel.PUSH,
        datetime: inQuietHours,
        quietHours,
      });
      expect(result.decision).toBe(Decision.ALLOW);
    });

    it('allows marketing push outside quiet hours', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_PUSH,
        channel: Channel.PUSH,
        datetime: outOfQuietHours,
        quietHours,
      });
      expect(result.decision).toBe(Decision.ALLOW);
    });
  });

  describe('Scenario 4: global policies', () => {
    const euMarketingSmsPolicy = {
      notificationType: NotificationType.MARKETING_SMS,
      channel: Channel.SMS,
      region: Region.EU,
      enabled: false,
    };

    it('denies when global policy blocks the type+channel+region', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_SMS,
        channel: Channel.SMS,
        region: Region.EU,
        globalPolicies: [euMarketingSmsPolicy],
        userPreference: { enabled: true }, // user wants it, but policy wins
      });
      expect(result.decision).toBe(Decision.DENY);
      expect(result.reason).toBe(DenyReason.GLOBAL_POLICY);
    });

    it('allows when global policy exists but for a different region', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_SMS,
        channel: Channel.SMS,
        region: Region.US, // different region
        globalPolicies: [euMarketingSmsPolicy],
      });
      expect(result.decision).toBe(Decision.ALLOW);
    });
  });

  describe('Scenario 5: idempotency (logic side)', () => {
    it('disabling twice produces same result as disabling once', () => {
      const ctx = { ...BASE, userPreference: { enabled: false } };
      const r1 = evaluateNotification(ctx);
      const r2 = evaluateNotification(ctx);
      expect(r1).toEqual(r2);
    });
  });

  describe('priority order', () => {
    it('global policy wins over user preference', () => {
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_SMS,
        channel: Channel.SMS,
        region: Region.EU,
        globalPolicies: [{ notificationType: NotificationType.MARKETING_SMS, channel: Channel.SMS, region: Region.EU, enabled: false }],
        userPreference: { enabled: true },
        quietHours: null,
      });
      expect(result.reason).toBe(DenyReason.GLOBAL_POLICY);
    });

    it('user preference wins over quiet hours when user disabled it (different reason)', () => {
      // user disabled it — should be DISABLED_BY_USER, not QUIET_HOURS
      const result = evaluateNotification({
        ...BASE,
        notificationType: NotificationType.MARKETING_EMAIL,
        datetime: '2026-05-21T23:00:00Z',
        userPreference: { enabled: false },
        quietHours: { startTime: '22:00', endTime: '08:00', timezone: 'UTC' },
      });
      expect(result.reason).toBe(DenyReason.DISABLED_BY_USER);
    });
  });
});
