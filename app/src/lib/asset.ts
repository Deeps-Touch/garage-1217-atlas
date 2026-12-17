export function asset(path: string): string {
  if (/^(https?:|blob:|data:)/.test(path)) return path
  const base = import.meta.env.BASE_URL || '/'
  return base.replace(/\/?$/, '/') + path.replace(/^\.?\//, '')
}
export function cx(...a: Array<string | false | null | undefined>) { return a.filter(Boolean).join(' ') }
