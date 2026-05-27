import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuietHoursEntity } from '../entities/quiet-hours.entity';

@Injectable()
export class QuietHoursRepository {
  constructor(
    @InjectRepository(QuietHoursEntity)
    private readonly repo: Repository<QuietHoursEntity>,
  ) {}

  findByUser(userId: string): Promise<QuietHoursEntity | null> {
    return this.repo.findOneBy({ userId });
  }

  async upsert(userId: string, startTime: string, endTime: string, timezone: string): Promise<void> {
    await this.repo.upsert(
      { userId, startTime, endTime, timezone },
      { conflictPaths: ['userId'] },
    );
  }

  async remove(userId: string): Promise<void> {
    await this.repo.delete({ userId });
  }
}
