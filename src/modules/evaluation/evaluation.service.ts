import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { evaluateNotification, EvaluationResult } from '../../domain/evaluation';
import { Channel, NotificationType, Region } from '../../domain/types';
import { DefaultPreferenceRepository } from '../preferences/repositories/default-preference.repository';
import { QuietHoursRepository } from '../preferences/repositories/quiet-hours.repository';
import { UserPreferenceRepository } from '../preferences/repositories/user-preference.repository';
import { GlobalPolicyRepository } from './repositories/global-policy.repository';
import { EvaluateRequestDto } from './dto/evaluate-request.dto';

@Injectable()
export class EvaluationService {
  constructor(
    private readonly userPreferenceRepo: UserPreferenceRepository,
    private readonly defaultPreferenceRepo: DefaultPreferenceRepository,
    private readonly quietHoursRepo: QuietHoursRepository,
    private readonly globalPolicyRepo: GlobalPolicyRepository,
    @InjectPinoLogger(EvaluationService.name)
    private readonly logger: PinoLogger,
  ) {}

  async evaluate(dto: EvaluateRequestDto): Promise<EvaluationResult> {
    const [globalPolicies, userPreference, defaultPreference, quietHours] = await Promise.all([
      this.globalPolicyRepo.findAll(),
      this.userPreferenceRepo.findOne(dto.userId, dto.notificationType, dto.channel),
      this.defaultPreferenceRepo.findOne(dto.notificationType, dto.channel),
      this.quietHoursRepo.findByUser(dto.userId),
    ]);

    const result = evaluateNotification({
      notificationType: dto.notificationType as NotificationType,
      channel: dto.channel as Channel,
      region: dto.region as Region,
      datetime: dto.datetime,
      globalPolicies,
      userPreference: userPreference ?? null,
      defaultPreference: defaultPreference ?? null,
      quietHours: quietHours ?? null,
    });

    this.logger.info(
      {
        userId: dto.userId,
        notificationType: dto.notificationType,
        channel: dto.channel,
        region: dto.region,
        decision: result.decision,
        reason: result.reason ?? null,
      },
      'notification.evaluated',
    );

    return result;
  }
}
