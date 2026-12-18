import { Module } from '@nestjs/common'
import { PublicService } from './public.service'
import { PublicController } from './public.controller'
import { LeadService } from './lead.service'
import { TelegramService } from '../common/services/telegram.service'

@Module({
  controllers: [PublicController],
  providers: [PublicService, LeadService, TelegramService],
})
export class PublicModule {}
