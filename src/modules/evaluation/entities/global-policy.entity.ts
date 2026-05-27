import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Channel, NotificationType, Region } from '../../../domain/types';

@Entity('global_policies')
@Unique(['notificationType', 'channel', 'region'])
export class GlobalPolicyEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'notification_type', type: 'varchar' })
  notificationType!: NotificationType;

  @Column({ type: 'varchar' })
  channel!: Channel;

  @Column({ type: 'varchar' })
  region!: Region;

  @Column({ type: 'boolean' })
  enabled!: boolean;

  @Column({ type: 'varchar', nullable: true })
  reason!: string | null;
}
