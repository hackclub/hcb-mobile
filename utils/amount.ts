/**
 * Parses a typed money amount into whole cents, or returns null when it isn't
 * clearly an amount.
 *
 * Never use `parseFloat` for this. It stops at the first character it doesn't
 * understand, so "1,000" becomes 1 and "12,50" becomes 12.
 *
 * Accepts "1000", "1,000", "1,000.50" and, because phones set to many regions
 * only offer a comma on the decimal pad, "12,50" and "1.000,50". Anything
 * ambiguous or malformed, such as "1.000", "1,00,0" or "1,2.3.4", is null.
 */
export function parseAmountCents(text: string): number | null {
  const value = text.trim().replace(/^\$\s*/, "");

  const match =
    // 1000, 1000.5, .50, 12,50
    /^(\d*)(?:[.,](\d{0,2}))?$/.exec(value) ??
    // 1,000 and 1,000.50
    /^([1-9]\d{0,2}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(value) ??
    // 1.000,50
    /^([1-9]\d{0,2}(?:\.\d{3})+),(\d{1,2})$/.exec(value);
  if (!match) return null;

  const whole = match[1].replace(/[.,]/g, "");
  const fraction = match[2] ?? "";
  if (!whole && !fraction) return null;

  const cents = Number(whole + fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Shown when something was typed but `parseAmountCents` can't read it. */
export const AMOUNT_FORMAT_HINT =
  "Enter the amount as a number, like 25 or 1,000.50.";
