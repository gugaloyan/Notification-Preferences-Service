import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel, NotificationType } from '../../../domain/types';
import { UserPreferenceEntity } from '../entities/user-preference.entity';

@Injectable()
export class UserPreferenceRepository {
  constructor(
    @InjectRepository(UserPreferenceEntity)
    private readonly repo: Repository<UserPreferenceEntity>,
  ) {}

  findAllByUser(userId: string): Promise<UserPreferenceEntity[]> {
    return this.repo.findBy({ userId });
  }

  findOne(userId: string, notificationType: NotificationType, channel: Channel): Promise<UserPreferenceEntity | null> {
    return this.repo.findOneBy({ userId, notificationType, channel });
  }

  async upsert(userId: string, notificationType: NotificationType, channel: Channel, enabled: boolean): Promise<void> {
    await this.repo.upsert(
      { userId, notificationType, channel, enabled },
      { conflictPaths: ['userId', 'notificationType', 'channel'] },
    );
  }
}
