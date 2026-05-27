import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DefaultPreferenceEntity } from '../modules/preferences/entities/default-preference.entity';
import { QuietHoursEntity } from '../modules/preferences/entities/quiet-hours.entity';
import { UserPreferenceEntity } from '../modules/preferences/entities/user-preference.entity';
import { GlobalPolicyEntity } from '../modules/evaluation/entities/global-policy.entity';

const ALL_ENTITIES = [UserPreferenceEntity, DefaultPreferenceEntity, QuietHoursEntity, GlobalPolicyEntity];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USER', 'notif'),
        password: config.get<string>('DB_PASS', 'notif'),
        database: config.get<string>('DB_NAME', 'notification_prefs'),
        entities: ALL_ENTITIES,
        migrations: [__dirname + '/migrations/*.{ts,js}'],
        migrationsRun: true,
        synchronize: false,
        logging: config.get('NODE_ENV') === 'development',
      }),
    }),
  ],
})
export class DatabaseModule {}
