export function generateRandomString(length: number): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const randomValues = crypto.getRandomValues(new Uint8Array(length));

  return Array.from(randomValues, (value) => chars[value % chars.length]).join(
    ""
  );
}

const CODE_REGEX = /^(\D*)(\d+)$/;

export function incrementCodeFlexible(code: string) {
  const match = code.match(CODE_REGEX);
  if (!match) {
    throw new Error("Code must end with digits");
  }
  const [, prefix, digits] = match;
  const next = String(Number.parseInt(digits, 10) + 1).padStart(
    digits.length,
    "0"
  );
  return prefix + next;
}

const DISPLAY_ID_REGEX = /^([A-Z]{3})-(\d{4})-(\d{3})$/;

/**
 * Increment a display ID with format TYPE-YEAR-NUMBER
 * Returns default if the ID doesn't match pattern, year doesn't match, or overflows
 */
export function incrementDisplayId(
  currentId: string,
  defaultId: string
): string {
  const match = currentId.match(DISPLAY_ID_REGEX);
  if (!match) {
    return defaultId;
  }

  const [, prefix, year, digits] = match;
  const currentYear = new Date().getFullYear().toString();

  if (year !== currentYear) {
    return `${prefix}-${currentYear}-001`;
  }

  const num = Number.parseInt(digits, 10);

  if (num >= 999) {
    return defaultId;
  }

  const next = String(num + 1).padStart(3, "0");
  return `${prefix}-${year}-${next}`;
}

/**
 * Next display ID after the highest TYPE-YEAR-NNN number already used this year, so a number
 * is never handed out twice however the documents were edited or reordered.
 * Returns defaultId when no document has a number from this year.
 */
export function getNextDisplayId<T>(
  items: Array<T>,
  getDisplayId: (item: T) => string,
  defaultId: string
): string {
  const currentYear = new Date().getFullYear().toString();
  let highestId = "";
  let highest = 0;

  for (const item of items) {
    const match = getDisplayId(item)?.trim().match(DISPLAY_ID_REGEX);
    if (match && match[2] === currentYear) {
      const num = Number.parseInt(match[3], 10);
      if (num > highest) {
        highest = num;
        highestId = match[0];
      }
    }
  }

  return highestId ? incrementDisplayId(highestId, defaultId) : defaultId;
}
