import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { CreateLeadDto } from './dto/create-lead.dto'
import { TelegramService } from '../common/services/telegram.service'

/** Forwards landing "Get started" leads to the team's Telegram chat. */
@Injectable()
export class LeadService {
  private readonly logger = new Logger(LeadService.name)
  constructor(private readonly telegram: TelegramService) {}

  async submit(dto: CreateLeadDto, meta?: { ua?: string }): Promise<{ ok: true }> {
    void meta
    // Honeypot tripped → pretend success, drop silently.
    if (dto.website) return { ok: true }

    if (!this.telegram.isConfigured()) {
      this.logger.error('Telegram not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)')
      throw new ServiceUnavailableException('Contact channel is not configured yet')
    }

    const esc = (s: string) => this.telegram.esc(s)
    const isUpgrade = dto.kind === 'upgrade'
    try {
      await this.telegram.send([
        isUpgrade ? '⬆️ <b>Փաթեթի փոփոխման հայտ</b>' : '🆕 <b>Նոր հայտ — QR Menu</b>',
        dto.name ? `🏢 ${esc(dto.name)}` : null,
        `📞 ${esc(dto.phone)}`,
        dto.plan ? `📦 ${esc(dto.plan)}` : null,
        dto.message ? `📝 ${esc(dto.message)}` : null,
        this.telegram.stamp(),
      ])
    } catch (e) {
      this.logger.error(`Telegram request failed: ${(e as Error).message}`)
      throw new BadGatewayException('Could not deliver your request, please call us')
    }
    return { ok: true }
  }
}
