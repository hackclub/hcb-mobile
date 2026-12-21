export const MAX_DONATION_AMOUNT = 9999.99;

export type AmountKey = number | "." | "backspace";

/** `formatted` is the raw entry state: "$", "$12", "$12.5". */
export function amountToNumber(formatted: string): number {
  const digits = formatted.replace(/\$/g, "");
  return digits === "" ? 0 : parseFloat(digits);
}

/** The entry after pressing `key`, or null if the key isn't allowed there. */
export function pressAmountKey(amount: string, key: AmountKey): string | null {
  if (key === "backspace") {
    return amount === "$" ? null : amount.slice(0, -1);
  }
  if (key === ".") {
    return amount.includes(".") || amount === "$" ? null : amount + ".";
  }
  if (
    amountToNumber(amount + key) > MAX_DONATION_AMOUNT ||
    (amount === "$" && key === 0) ||
    amount[amount.length - 3] === "."
  ) {
    return null;
  }
  return amount + key;
}
