import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Preferences')
@Controller('users/:id/preferences')
export class PreferencesController {
  constructor(private readonly preferencesService: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get user preferences (merged defaults + overrides)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  getPreferences(@Param('id') id: string) {
    return this.preferencesService.getPreferences(id);
  }

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Update user channel settings and/or quiet hours' })
  @ApiParam({ name: 'id', description: 'User ID' })
  updatePreferences(@Param('id') id: string, @Body() dto: UpdatePreferencesDto) {
    return this.preferencesService.updatePreferences(id, dto);
  }
}
