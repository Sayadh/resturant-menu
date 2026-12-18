/** Localized link to the self-signup page (/register, /ru/register, /en/register). */
export function useSignupLink() {
  const { locale, toLocale } = useLocale()
  return computed(() => toLocale('/register', locale.value))
}
