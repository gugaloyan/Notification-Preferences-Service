import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsString } from 'class-validator';
import { Channel, NotificationType, Region } from '../../../domain/types';

export class EvaluateRequestDto {
  @ApiProperty({ example: 'user-1' })
  @IsString()
  userId!: string;

  @ApiProperty({ enum: NotificationType, example: NotificationType.MARKETING_SMS })
  @IsEnum(NotificationType)
  notificationType!: NotificationType;

  @ApiProperty({ enum: Channel, example: Channel.SMS })
  @IsEnum(Channel)
  channel!: Channel;

  @ApiProperty({ enum: Region, example: Region.EU })
  @IsEnum(Region)
  region!: Region;

  @ApiProperty({ example: '2026-05-21T21:30:00Z' })
  @IsISO8601()
  datetime!: string;
}
