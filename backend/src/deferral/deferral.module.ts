import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { DeferralController } from './deferral.controller.js';
import { DeferralService } from './deferral.service.js';

@Module({ imports: [PrismaModule], controllers: [DeferralController], providers: [DeferralService] })
export class DeferralModule {}
