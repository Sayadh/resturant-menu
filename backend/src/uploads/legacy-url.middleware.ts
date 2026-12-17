import { Injectable, Logger, NestMiddleware } from '@nestjs/common'
import type { NextFunction, Request, Response } from 'express'
import { UploadsService } from './uploads.service'

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH'])

/**
 * Normalises legacy Supabase image URLs in JSON write bodies to their local
 * equivalents before validation/handlers run (body-parser runs earlier, so
 * req.body is already parsed here). See legacy-urls.ts for the full reason.
 * Never blocks a request: on any error the body passes through untouched.
 */
@Injectable()
export class LegacyImageUrlMiddleware implements NestMiddleware {
  private readonly logger = new Logger(LegacyImageUrlMiddleware.name)

  constructor(private readonly uploads: UploadsService) {}

  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!WRITE_METHODS.has(req.method) || !req.body || typeof req.body !== 'object') return next()
    try {
      const { value, count } = await this.uploads.rewriteLegacyUrls(req.body)
      if (count > 0) {
        req.body = value
        this.logger.log(`Rewrote ${count} legacy image URL(s) on ${req.method} ${req.path}`)
      }
    } catch (e) {
      this.logger.warn(`Legacy URL rewrite skipped: ${(e as Error).message}`)
    }
    next()
  }
}
