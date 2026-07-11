/** Human-readable byte size. */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Compact number formatting, e.g. 1,234. */
export function formatNumber(n: number): string {
  return new Intl.NumberFormat().format(n);
}

/** Combine a country code and local number for display only. */
export function formatPhone(code: string, mobile: string): string {
  if (!mobile) return '';
  return code ? `+${code} ${mobile}` : mobile;
}

/** Merge conditional class names (tiny clsx). */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
