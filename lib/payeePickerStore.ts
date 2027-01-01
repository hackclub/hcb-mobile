import type { Payee } from "./types/Payment";

// Passes the recipient chosen in the recipient sheet back to the payment form
// that opened it, like `countryPickerStore`. `null` means the recipient the form
// had is gone (archived), and `undefined` that nothing changed.

let pendingPayee: Payee | null | undefined;

export function setPendingPayee(payee: Payee | null) {
  pendingPayee = payee;
}

// Returns the pending change and clears it so it isn't re-applied.
export function consumePendingPayee(): Payee | null | undefined {
  const payee = pendingPayee;
  pendingPayee = undefined;
  return payee;
}
