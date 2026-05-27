import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('quiet_hours')
@Unique(['userId'])
export class QuietHoursEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'varchar' })
  userId!: string;

  // stored as "HH:mm" strings — avoids DB TIME type parsing quirks
  @Column({ name: 'start_time', type: 'varchar', length: 5 })
  startTime!: string;

  @Column({ name: 'end_time', type: 'varchar', length: 5 })
  endTime!: string;

  @Column({ type: 'varchar' })
  timezone!: string;
}
