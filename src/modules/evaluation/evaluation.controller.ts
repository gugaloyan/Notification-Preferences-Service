import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EvaluateRequestDto } from './dto/evaluate-request.dto';
import { EvaluationService } from './evaluation.service';

@ApiTags('Evaluation')
@Controller('evaluate')
export class EvaluationController {
  constructor(private readonly evaluationService: EvaluationService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Check if a notification can be sent to a user' })
  evaluate(@Body() dto: EvaluateRequestDto) {
    return this.evaluationService.evaluate(dto);
  }
}
