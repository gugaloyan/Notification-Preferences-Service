import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PreferencesModule } from '../preferences/preferences.module';
import { GlobalPolicyEntity } from './entities/global-policy.entity';
import { GlobalPolicyRepository } from './repositories/global-policy.repository';
import { EvaluationController } from './evaluation.controller';
import { EvaluationService } from './evaluation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([GlobalPolicyEntity]),
    PreferencesModule, // imports the 3 preference repos
  ],
  providers: [EvaluationService, GlobalPolicyRepository],
  controllers: [EvaluationController],
})
export class EvaluationModule {}
