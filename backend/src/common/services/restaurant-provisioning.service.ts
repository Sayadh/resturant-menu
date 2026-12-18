import { ConflictException, Injectable } from '@nestjs/common'
import { Prisma, UserRole } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'

/** Default top-level sections every new menu starts with. */
const SECTION_DEFS: { icon: string; name: Record<string, string> }[] = [
  { icon: '🍽', name: { hy: 'Ուտեստներ', en: 'Food', ru: 'Блюда' } },
  { icon: '🥤', name: { hy: 'Ըմպելիքներ', en: 'Drinks', ru: 'Напитки' } },
  { icon: '🍷', name: { hy: 'Ալկոհոլ', en: 'Alcohol', ru: 'Алкоголь' } },
]

export interface ProvisionInput {
  slug: string
  name: string
  themeKey?: string
  defaultLang?: string
  /** Plan key ('free' | 'pro' | 'business'); omitted = no plan (Starter limits). */
  planKey?: string
  trialEndsAt?: Date | null
  phone?: string | null
  owner: { email: string; passwordHash: string; name?: string | null }
}

/**
 * Creates a tenant in ONE transaction: restaurant + languages + default
 * sections + owner user. Shared by the super-admin "create restaurant" and
 * self-signup, so both produce exactly the same shape of tenant.
 *
 * Uniqueness (slug, owner email) is checked up front for a clear error and
 * enforced by the DB constraints for races (P2002 → 409).
 */
@Injectable()
export class RestaurantProvisioningService {
  constructor(private readonly prisma: PrismaService) {}

  async provision(input: ProvisionInput) {
    const [slugTaken, emailTaken] = await Promise.all([
      this.prisma.restaurant.findFirst({ where: { slug: input.slug }, select: { id: true } }),
      this.prisma.user.findUnique({ where: { email: input.owner.email }, select: { id: true } }),
    ])
    if (slugTaken) throw this.conflict('SLUG_TAKEN', 'slug', 'A restaurant with this address already exists')
    if (emailTaken) throw this.conflict('EMAIL_TAKEN', 'email', 'An account with this email already exists')

    const [langs, theme, plan] = await Promise.all([
      this.prisma.language.findMany(),
      this.prisma.theme.findFirst({ where: { key: input.themeKey || 'aria' } }),
      input.planKey ? this.prisma.plan.findUnique({ where: { key: input.planKey } }) : Promise.resolve(null),
    ])
    const defaultLang = input.defaultLang || 'hy'
    const defaultLanguage = langs.find((l) => l.code === defaultLang) ?? langs[0]

    try {
      return await this.prisma.$transaction(async (tx) => {
        const restaurant = await tx.restaurant.create({
          data: {
            slug: input.slug,
            name: input.name,
            phone: input.phone ?? null,
            currency: 'AMD',
            timezone: 'Asia/Yerevan',
            themeId: theme?.id ?? null,
            planId: plan?.id ?? null,
            trialEndsAt: input.trialEndsAt ?? null,
            defaultLanguageId: defaultLanguage?.id ?? null,
            settings: { create: {} },
            languages: {
              create: langs.map((l, i) => ({ languageId: l.id, sortOrder: i, isDefault: l.code === defaultLang })),
            },
            sections: {
              create: SECTION_DEFS.map((def, i) => ({
                icon: def.icon,
                sortOrder: i,
                translations: { create: langs.map((l) => ({ languageId: l.id, name: def.name[l.code] ?? def.name.en })) },
              })),
            },
          },
        })
        const owner = await tx.user.create({
          data: {
            email: input.owner.email,
            name: input.owner.name ?? null,
            passwordHash: input.owner.passwordHash,
            role: UserRole.OWNER,
            restaurantId: restaurant.id,
          },
        })
        return { restaurant, owner }
      })
    } catch (e) {
      // Lost a race with a parallel sign-up for the same slug / email.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const target = String((e.meta as { target?: unknown } | undefined)?.target ?? '')
        throw target.includes('email')
          ? this.conflict('EMAIL_TAKEN', 'email', 'An account with this email already exists')
          : this.conflict('SLUG_TAKEN', 'slug', 'A restaurant with this address already exists')
      }
      throw e
    }
  }

  private conflict(code: string, field: string, message: string) {
    return new ConflictException({ message, errors: [{ code, field, message }] })
  }
}
