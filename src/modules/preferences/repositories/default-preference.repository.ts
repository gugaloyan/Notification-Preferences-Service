import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel, NotificationType } from '../../../domain/types';
import { DefaultPreferenceEntity } from '../entities/default-preference.entity';

@Injectable()
export class DefaultPreferenceRepository {
  constructor(
    @InjectRepository(DefaultPreferenceEntity)
    private readonly repo: Repository<DefaultPreferenceEntity>,
  ) {}

  findAll(): Promise<DefaultPreferenceEntity[]> {
    return this.repo.find();
  }

  findOne(notificationType: NotificationType, channel: Channel): Promise<DefaultPreferenceEntity | null> {
    return this.repo.findOneBy({ notificationType, channel });
  }
}
