import { Module } from '@nestjs/common'
import { UploadsController } from './uploads.controller'
import { UploadsService } from './uploads.service'
import { LegacyImageUrlMiddleware } from './legacy-url.middleware'

@Module({
  controllers: [UploadsController],
  providers: [UploadsService, LegacyImageUrlMiddleware],
  exports: [UploadsService, LegacyImageUrlMiddleware],
})
export class UploadsModule {}
