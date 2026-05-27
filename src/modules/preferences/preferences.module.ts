import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultPreferenceEntity } from './entities/default-preference.entity';
import { QuietHoursEntity } from './entities/quiet-hours.entity';
import { UserPreferenceEntity } from './entities/user-preference.entity';
import { DefaultPreferenceRepository } from './repositories/default-preference.repository';
import { QuietHoursRepository } from './repositories/quiet-hours.repository';
import { UserPreferenceRepository } from './repositories/user-preference.repository';
import { PreferencesController } from './preferences.controller';
import { PreferencesService } from './preferences.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserPreferenceEntity, DefaultPreferenceEntity, QuietHoursEntity]),
  ],
  providers: [PreferencesService, UserPreferenceRepository, DefaultPreferenceRepository, QuietHoursRepository],
  controllers: [PreferencesController],
  exports: [UserPreferenceRepository, DefaultPreferenceRepository, QuietHoursRepository],
})
export class PreferencesModule {}
