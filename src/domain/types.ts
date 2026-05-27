export enum NotificationType {
  TRANSACTIONAL_EMAIL = 'transactional_email',
  MARKETING_EMAIL = 'marketing_email',
  TRANSACTIONAL_SMS = 'transactional_sms',
  MARKETING_SMS = 'marketing_sms',
  TRANSACTIONAL_PUSH = 'transactional_push',
  MARKETING_PUSH = 'marketing_push',
}

export enum Channel {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
}

export enum Region {
  EU = 'EU',
  US = 'US',
  APAC = 'APAC',
}

export enum Decision {
  ALLOW = 'allow',
  DENY = 'deny',
}

export enum DenyReason {
  GLOBAL_POLICY = 'blocked_by_global_policy',
  DISABLED_BY_USER = 'disabled_by_user',
  QUIET_HOURS = 'quiet_hours',
  DISABLED_DEFAULT = 'disabled_by_default',
}

export function isMarketingType(type: NotificationType): boolean {
  return type.startsWith('marketing_');
}
