import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Channel, NotificationType, Region } from '../../../domain/types';
import { GlobalPolicyEntity } from '../entities/global-policy.entity';

@Injectable()
export class GlobalPolicyRepository {
  constructor(
    @InjectRepository(GlobalPolicyEntity)
    private readonly repo: Repository<GlobalPolicyEntity>,
  ) {}

  findAll(): Promise<GlobalPolicyEntity[]> {
    return this.repo.find();
  }

  findOne(notificationType: NotificationType, channel: Channel, region: Region): Promise<GlobalPolicyEntity | null> {
    return this.repo.findOneBy({ notificationType, channel, region });
  }
}
