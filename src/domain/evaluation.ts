import { Channel, Decision, DenyReason, NotificationType, Region, isMarketingType } from './types';
import { isInQuietHours } from './quiet-hours';

export interface PolicySnapshot {
  notificationType: NotificationType;
  channel: Channel;
  region: Region;
  enabled: boolean;
}

export interface QuietHoursSnapshot {
  startTime: string;
  endTime: string;
  timezone: string;
}

export interface EvaluationContext {
  notificationType: NotificationType;
  channel: Channel;
  region: Region;
  datetime: string;
  globalPolicies: PolicySnapshot[];
  userPreference: { enabled: boolean } | null;
  defaultPreference: { enabled: boolean } | null;
  quietHours: QuietHoursSnapshot | null;
}

export interface EvaluationResult {
  decision: Decision;
  reason?: DenyReason;
}

export function evaluateNotification(ctx: EvaluationContext): EvaluationResult {
  // 1. Global policy is the hardest block — can't be overridden by user
  const blockedByPolicy = ctx.globalPolicies.some(
    (p) =>
      p.notificationType === ctx.notificationType &&
      p.channel === ctx.channel &&
      p.region === ctx.region &&
      !p.enabled,
  );
  if (blockedByPolicy) {
    return { decision: Decision.DENY, reason: DenyReason.GLOBAL_POLICY };
  }

  // 2. User explicitly turned this off
  if (ctx.userPreference !== null && !ctx.userPreference.enabled) {
    return { decision: Decision.DENY, reason: DenyReason.DISABLED_BY_USER };
  }

  // 3. Quiet hours apply only to marketing notifications (transactional is never blocked)
  if (
    ctx.quietHours !== null &&
    isMarketingType(ctx.notificationType) &&
    isInQuietHours(ctx.datetime, ctx.quietHours.startTime, ctx.quietHours.endTime, ctx.quietHours.timezone)
  ) {
    return { decision: Decision.DENY, reason: DenyReason.QUIET_HOURS };
  }

  // 4. No explicit user preference — fall back to system default
  if (ctx.userPreference === null) {
    const defaultEnabled = ctx.defaultPreference?.enabled ?? true;
    if (!defaultEnabled) {
      return { decision: Decision.DENY, reason: DenyReason.DISABLED_DEFAULT };
    }
  }

  return { decision: Decision.ALLOW };
}
