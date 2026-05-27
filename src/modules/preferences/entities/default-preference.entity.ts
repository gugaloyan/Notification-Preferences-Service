import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Channel, NotificationType } from '../../../domain/types';

@Entity('default_preferences')
@Unique(['notificationType', 'channel'])
export class DefaultPreferenceEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'notification_type', type: 'varchar' })
  notificationType!: NotificationType;

  @Column({ type: 'varchar' })
  channel!: Channel;

  @Column({ type: 'boolean' })
  enabled!: boolean;
}
