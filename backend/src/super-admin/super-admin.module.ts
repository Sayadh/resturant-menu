import { Module } from '@nestjs/common'
import { SuperAdminController } from './super-admin.controller'
import { SuperAdminService } from './super-admin.service'
import { RestaurantProvisioningService } from '../common/services/restaurant-provisioning.service'

@Module({
  controllers: [SuperAdminController],
  providers: [SuperAdminService, RestaurantProvisioningService],
})
export class SuperAdminModule {}
