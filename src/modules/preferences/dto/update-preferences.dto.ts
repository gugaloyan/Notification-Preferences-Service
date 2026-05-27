import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, Matches, ValidateNested } from 'class-validator';
import { Channel, NotificationType } from '../../../domain/types';

class ChannelSettingDto {
  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType)
  notificationType!: NotificationType;

  @ApiProperty({ enum: Channel })
  @IsEnum(Channel)
  channel!: Channel;

  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
}

class QuietHoursDto {
  @ApiProperty({ example: '22:00' })
  @Matches(/^\d{2}:\d{2}$/, { message: 'startTime must be in HH:mm format' })
  startTime!: string;

  @ApiProperty({ example: '08:00' })
  @Matches(/^\d{2}:\d{2}$/, { message: 'endTime must be in HH:mm format' })
  endTime!: string;

  @ApiProperty({ example: 'Europe/Moscow' })
  @IsString()
  timezone!: string;
}

export class UpdatePreferencesDto {
  @ApiPropertyOptional({ type: [ChannelSettingDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChannelSettingDto)
  channels?: ChannelSettingDto[];

  // null = remove quiet hours; undefined = don't touch
  @ApiPropertyOptional({ type: QuietHoursDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => QuietHoursDto)
  quietHours?: QuietHoursDto | null;
}
