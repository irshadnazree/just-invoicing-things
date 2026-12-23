import type { MouseEvent } from "react";

/** `YYYY-MM-DD` in the user's own time zone; `toISOString` gives yesterday until 8am in Malaysia. */
export function localDateStamp(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Opens the native date picker when a date input is clicked anywhere, not only on its icon. */
export function openDatePicker(event: MouseEvent<HTMLInputElement>) {
  const el = event.currentTarget;
  if (el.disabled || el.readOnly || typeof el.showPicker !== "function") {
    return;
  }
  try {
    el.showPicker();
  } catch {
    // WARNING: showPicker throws when unsupported, not user-activated, or in an insecure context
  }
}
