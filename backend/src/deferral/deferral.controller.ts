import { BadRequestException, Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { DeferralService } from './deferral.service.js';
import { CreateDeferralRequestDto } from './dto/create-deferral-request.dto.js';

function positiveId(raw: string | undefined): number {
  const id = Number(raw);
  if (!raw || !Number.isSafeInteger(id) || id <= 0) throw new BadRequestException('ต้องระบุ X-User-Id เป็นจำนวนเต็มบวก');
  return id;
}

@Controller('deferral-requests')
export class DeferralController {
  constructor(private readonly service: DeferralService) {}

  @Post()
  create(@Headers('x-user-id') userId: string, @Body() body: CreateDeferralRequestDto) {
    return this.service.create(positiveId(userId), body);
  }

  @Get('pending')
  pending(@Headers('x-user-id') userId: string) { return this.service.pending(positiveId(userId)); }

  @Post(':id/approve')
  approve(@Param('id') id: string, @Headers('x-user-id') userId: string) {
    return this.service.review(positiveId(id), positiveId(userId), true);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Headers('x-user-id') userId: string) {
    return this.service.review(positiveId(id), positiveId(userId), false);
  }
}
