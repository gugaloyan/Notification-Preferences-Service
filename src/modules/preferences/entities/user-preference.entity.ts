import { Column, Entity, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';
import { Channel, NotificationType } from '../../../domain/types';

@Entity('user_preferences')
@Unique(['userId', 'notificationType', 'channel'])
export class UserPreferenceEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'varchar' })
  userId!: string;

  @Column({ name: 'notification_type', type: 'varchar' })
  notificationType!: NotificationType;

  @Column({ type: 'varchar' })
  channel!: Channel;

  @Column({ type: 'boolean' })
  enabled!: boolean;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
