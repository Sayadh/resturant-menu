import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcrypt'
import { createHash, randomBytes } from 'node:crypto'
import type { User } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { durationToMs } from '../common/utils/duration'
import type { AuthUser } from '../common/types/auth.types'
import { RestaurantProvisioningService } from '../common/services/restaurant-provisioning.service'
import { TelegramService } from '../common/services/telegram.service'
import { TRIAL_DAYS } from '../common/guards/tenant-status'
import { slugProblem, type SlugProblem } from '../common/utils/slug'
import type { RegisterDto } from './dto/register.dto'

const DAY_MS = 86_400_000

export interface IssueContext {
  userAgent?: string | null
  ipHash?: string | null
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly provisioning: RestaurantProvisioningService,
    private readonly telegram: TelegramService,
  ) {}

  private sha256(raw: string): string {
    return createHash('sha256').update(raw).digest('hex')
  }

  private sanitize(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      restaurantId: user.restaurantId,
    }
  }

  private async validateUser(email: string, password: string): Promise<User> {
    const user = await this.prisma.user.findFirst({
      where: { email, isActive: true, deletedAt: null },
    })
    if (!user) throw new UnauthorizedException('Invalid email or password')
    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) throw new UnauthorizedException('Invalid email or password')
    return user
  }

  /** Sign a short-lived access token + create a long-lived opaque refresh token (hash stored). */
  private async issueTokens(user: User, ctx?: IssueContext) {
    const payload: AuthUser = { sub: user.id, role: user.role, restaurantId: user.restaurantId }
    const accessToken = await this.jwt.signAsync(payload) // uses global JwtModule secret + expiry

    const refreshToken = randomBytes(48).toString('hex')
    const ttl = durationToMs(this.config.get<string>('jwt.refreshExpiresIn') ?? '30d') || 30 * 86_400_000
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.sha256(refreshToken),
        userAgent: ctx?.userAgent ?? null,
        ipHash: ctx?.ipHash ?? null,
        expiresAt: new Date(Date.now() + ttl),
      },
    })
    return { accessToken, refreshToken }
  }

  async login(email: string, password: string, ctx?: IssueContext) {
    const user = await this.validateUser(email, password)
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    const tokens = await this.issueTokens(user, ctx)
    return { ...tokens, user: this.sanitize(user) }
  }

  /** Rotate: validate the presented refresh token, revoke it, issue a fresh pair. */
  async refresh(rawToken: string, ctx?: IssueContext) {
    const existing = await this.prisma.refreshToken.findFirst({
      where: { tokenHash: this.sha256(rawToken), revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    })
    if (!existing || !existing.user || existing.user.deletedAt || !existing.user.isActive) {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }
    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    })
    const tokens = await this.issueTokens(existing.user, ctx)
    return { ...tokens, user: this.sanitize(existing.user) }
  }

  /**
   * Self-signup: create the restaurant + owner on a TRIAL_DAYS free trial of
   * the full Professional plan, sign the owner in, and tell the team.
   */
  async register(dto: RegisterDto, ctx?: IssueContext) {
    const problem = slugProblem(dto.slug)
    if (problem) {
      const code = problem === 'reserved' ? 'SLUG_RESERVED' : 'SLUG_INVALID'
      throw new BadRequestException({ message: code, errors: [{ code, field: 'slug', message: code }] })
    }
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * DAY_MS)
    const { restaurant, owner } = await this.provisioning.provision({
      slug: dto.slug,
      name: dto.restaurantName,
      phone: dto.phone,
      defaultLang: dto.lang ?? 'hy',
      planKey: 'pro',
      trialEndsAt,
      owner: { email: dto.email, passwordHash: await bcrypt.hash(dto.password, 10) },
    })
    await this.prisma.user.update({ where: { id: owner.id }, data: { lastLoginAt: new Date() } })
    const tokens = await this.issueTokens(owner, ctx)

    // Not awaited: a Telegram hiccup must never fail or slow a sign-up.
    const esc = (s: string) => this.telegram.esc(s)
    void this.telegram.notify([
      '🎉 <b>Նոր գրանցում — փորձաշրջան</b>',
      `🏢 ${esc(restaurant.name)}`,
      `🔗 https://menus.am/${esc(restaurant.slug)}`,
      `📞 ${esc(dto.phone)}`,
      `✉️ ${esc(owner.email)}`,
      `⏳ ${TRIAL_DAYS} օր, մինչև ${trialEndsAt.toLocaleDateString('hy-AM', { timeZone: 'Asia/Yerevan' })}`,
      this.telegram.stamp(),
    ])

    return { ...tokens, user: this.sanitize(owner) }
  }

  /** Live check for the sign-up form. Uniqueness is re-checked on submit. */
  async slugAvailability(raw: string): Promise<{ available: boolean; reason?: SlugProblem | 'taken' }> {
    const slug = (raw ?? '').trim().toLowerCase()
    const problem = slugProblem(slug)
    if (problem) return { available: false, reason: problem }
    const taken = await this.prisma.restaurant.findFirst({ where: { slug }, select: { id: true } })
    return taken ? { available: false, reason: 'taken' } : { available: true }
  }

  async logout(rawToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.sha256(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    })
    return { ok: true }
  }
}
