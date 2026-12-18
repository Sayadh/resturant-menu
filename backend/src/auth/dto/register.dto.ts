import { Transform } from 'class-transformer'
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)
const lower = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)

/** Self-signup: a new restaurant + its owner account, on a free trial. */
export class RegisterDto {
  @Transform(trim)
  @IsString() @MinLength(2) @MaxLength(120)
  restaurantName!: string

  /** Public address menus.am/<slug>; format + reserved names checked in the service. */
  @Transform(lower)
  @IsString() @MinLength(3) @MaxLength(40)
  slug!: string

  @Transform(lower)
  @IsEmail() @MaxLength(120)
  email!: string

  /** Required: email can't be verified yet, so the team calls new sign-ups. */
  @Transform(trim)
  @IsString() @MinLength(6) @MaxLength(30)
  @Matches(/^\+?[\d\s()-]+$/, { message: 'Invalid phone number' })
  phone!: string

  @IsString() @MinLength(8) @MaxLength(72)
  password!: string

  /** Menu's default language (the page the guest signed up from). */
  @IsOptional() @IsIn(['hy', 'ru', 'en'])
  lang?: 'hy' | 'ru' | 'en'

  // Honeypot — real users leave this empty; bots tend to fill it.
  @IsOptional() @IsString() @MaxLength(0)
  website?: string
}
