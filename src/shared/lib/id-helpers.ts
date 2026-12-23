export function generateRandomString(length: number): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const randomValues = crypto.getRandomValues(new Uint8Array(length));

  return Array.from(randomValues, (value) => chars[value % chars.length]).join(
    ""
  );
}

/**
 * The next `PREFIX-YEAR-NNN` number after the highest already used this year, so a number is
 * never handed out twice however the documents were edited or reordered. Other prefixes and
 * custom numbers are skipped, letter case doesn't matter, and the series runs on past 999.
 */
export function getNextDisplayId<T>(
  items: Array<T>,
  getDisplayId: (item: T) => string | undefined,
  prefix: string
): string {
  const start = `${prefix}-${new Date().getFullYear()}-`;
  let highest = 0;

  for (const item of items) {
    const displayId = getDisplayId(item)?.trim().toUpperCase() ?? "";
    const digits = displayId.startsWith(start)
      ? displayId.slice(start.length)
      : "";
    if (/^\d{3,9}$/.test(digits)) {
      highest = Math.max(highest, Number.parseInt(digits, 10));
    }
  }

  return `${start}${String(highest + 1).padStart(3, "0")}`;
}
