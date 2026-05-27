import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { Channel, NotificationType } from '../../domain/types';
import { DefaultPreferenceRepository } from './repositories/default-preference.repository';
import { QuietHoursRepository } from './repositories/quiet-hours.repository';
import { UserPreferenceRepository } from './repositories/user-preference.repository';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

const ALL_COMBOS: Array<{ notificationType: NotificationType; channel: Channel }> = [
  { notificationType: NotificationType.TRANSACTIONAL_EMAIL, channel: Channel.EMAIL },
  { notificationType: NotificationType.MARKETING_EMAIL, channel: Channel.EMAIL },
  { notificationType: NotificationType.TRANSACTIONAL_SMS, channel: Channel.SMS },
  { notificationType: NotificationType.MARKETING_SMS, channel: Channel.SMS },
  { notificationType: NotificationType.TRANSACTIONAL_PUSH, channel: Channel.PUSH },
  { notificationType: NotificationType.MARKETING_PUSH, channel: Channel.PUSH },
];

export interface PreferenceEntry {
  notificationType: NotificationType;
  channel: Channel;
  enabled: boolean;
  source: 'user' | 'default';
}

export interface UserPreferencesResponse {
  userId: string;
  preferences: PreferenceEntry[];
  quietHours: { startTime: string; endTime: string; timezone: string } | null;
}

@Injectable()
export class PreferencesService {
  constructor(
    private readonly userPreferenceRepo: UserPreferenceRepository,
    private readonly defaultPreferenceRepo: DefaultPreferenceRepository,
    private readonly quietHoursRepo: QuietHoursRepository,
    @InjectPinoLogger(PreferencesService.name)
    private readonly logger: PinoLogger,
  ) {}

  async getPreferences(userId: string): Promise<UserPreferencesResponse> {
    const [userPrefs, defaults, quietHours] = await Promise.all([
      this.userPreferenceRepo.findAllByUser(userId),
      this.defaultPreferenceRepo.findAll(),
      this.quietHoursRepo.findByUser(userId),
    ]);

    const userPrefMap = new Map(userPrefs.map((p) => [`${p.notificationType}:${p.channel}`, p]));
    const defaultMap = new Map(defaults.map((d) => [`${d.notificationType}:${d.channel}`, d]));

    const preferences: PreferenceEntry[] = ALL_COMBOS.map(({ notificationType, channel }) => {
      const key = `${notificationType}:${channel}`;
      const userPref = userPrefMap.get(key);
      if (userPref) {
        return { notificationType, channel, enabled: userPref.enabled, source: 'user' as const };
      }
      const def = defaultMap.get(key);
      return { notificationType, channel, enabled: def?.enabled ?? true, source: 'default' as const };
    });

    return {
      userId,
      preferences,
      quietHours: quietHours
        ? { startTime: quietHours.startTime, endTime: quietHours.endTime, timezone: quietHours.timezone }
        : null,
    };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto): Promise<void> {
    if (dto.channels?.length) {
      await Promise.all(
        dto.channels.map((c) =>
          this.userPreferenceRepo.upsert(userId, c.notificationType, c.channel, c.enabled),
        ),
      );
    }

    if (dto.quietHours === null) {
      await this.quietHoursRepo.remove(userId);
    } else if (dto.quietHours !== undefined) {
      await this.quietHoursRepo.upsert(userId, dto.quietHours.startTime, dto.quietHours.endTime, dto.quietHours.timezone);
    }

    this.logger.info({ userId, changes: dto }, 'preferences.updated');
  }
}
