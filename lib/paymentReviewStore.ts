import type { NewPayment } from "./payments";
import type { Payee } from "./types/Payment";

export interface PaymentReview {
  /** Exactly what gets sent, so what's on screen can't differ from it. */
  payment: NewPayment;
  recipient: Payee;
  organizationName: string;
  /** The payment may already exist, so it must not be sent again. */
  unconfirmed?: boolean;
}

// Hands a filled-in payment to the review screen. It has bank details and files
// in it, so it stays out of the route's params, which end up in logs.
let current: PaymentReview | null = null;

export function setPaymentReview(review: PaymentReview | null) {
  current = review;
}

export function getPaymentReview(): PaymentReview | null {
  return current;
}
