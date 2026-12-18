import { Module } from '@nestjs/common'
import { AuthService } from './auth.service'
import { AuthController } from './auth.controller'
import { MeController } from './me.controller'
import { RestaurantProvisioningService } from '../common/services/restaurant-provisioning.service'
import { TelegramService } from '../common/services/telegram.service'

@Module({
  controllers: [AuthController, MeController],
  providers: [AuthService, RestaurantProvisioningService, TelegramService],
})
export class AuthModule {}
