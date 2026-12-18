import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

/**
 * The team's Telegram chat (landing leads, upgrade requests, new sign-ups).
 * Token/chat id live only in the backend .env — never sent to the browser.
 */
@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name)
  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return !!(this.config.get<string>('telegram.botToken') && this.config.get<string>('telegram.chatId'))
  }

  /** HTML-escape user input for parse_mode=HTML. */
  esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }

  /** Send one message (lines joined). Throws when not configured or Telegram fails. */
  async send(lines: (string | null | undefined)[]): Promise<void> {
    const token = this.config.get<string>('telegram.botToken')
    const chatId = this.config.get<string>('telegram.chatId')
    if (!token || !chatId) throw new Error('Telegram not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)')
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.filter(Boolean).join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    })
    if (!res.ok) throw new Error(`Telegram responded ${res.status}: ${await res.text().catch(() => '')}`)
  }

  /** Fire-and-forget variant: logs instead of throwing (for side notifications). */
  async notify(lines: (string | null | undefined)[]): Promise<void> {
    try {
      await this.send(lines)
    } catch (e) {
      this.logger.warn(`Telegram notification not delivered: ${(e as Error).message}`)
    }
  }

  /** Yerevan-local timestamp line used in every message. */
  stamp(): string {
    return `🕒 ${new Date().toLocaleString('hy-AM', { timeZone: 'Asia/Yerevan' })}`
  }
}
