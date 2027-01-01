
import HcbApiObject from "./HcbApiObject";
import User from "./User";

import { palette } from "@/styles/theme";

/**
 * HCB has no way to ask for sudo mode over the API, so it refuses to create or
 * retry payments above this. They can be sent on the website.
 */
export const PAYMENT_API_LIMIT_CENTS = 50000;

/** How long HCB waits for a recipient's details before canceling a payment. */
const RECIPIENT_DEADLINE_DAYS = 90;

export type PaymentStatus =
  | "pending_legal_entity"
  | "under_review"
  | "sent"
  | "successful"
  | "rejected"
  | "canceled";

export type PaymentAttemptStatus =
  | "pending"
  | "under_review"
  | "sent"
  | "successful"
  | "failed"
  | "rejected"
  | "canceled";

export type PaymentClassification =
  | "general_services"
  | "goods"
  | "attorney_or_medical_services";

export const PAYMENT_CLASSIFICATIONS: {
  value: PaymentClassification;
  label: string;
}[] = [
  { value: "general_services", label: "General services" },
  { value: "goods", label: "Goods" },
  {
    value: "attorney_or_medical_services",
    label: "Attorney or medical services",
  },
];

export type PayoutMethodType =
  | "ach_transfer"
  | "check"
  | "wise_transfer"
  | "international_wire";

export const PAYOUT_METHOD_LABELS: Record<PayoutMethodType, string> = {
  ach_transfer: "ACH transfer",
  check: "Mailed check",
  wise_transfer: "Wise transfer",
  international_wire: "Wire transfer",
};

export interface PayoutMethod {
  type: PayoutMethodType;
  /** Masked details, like "Account ••••6789". Null when we can't see them. */
  summary: string | null;
}

export type PayeeEntityType = "person" | "business" | "corporation";

/** Someone an organization pays. */
export interface Payee extends HcbApiObject<"pye"> {
  name: string;
  email: string;
  /**
   * Whether the organization enters the payout details. Otherwise HCB emails
   * the recipient and they enter their own.
   */
  managed: boolean;
  entity_type: PayeeEntityType | null;
  /** The details saved for a managed payee. Always null for anyone else. */
  payout_method: PayoutMethod | null;
  archived_at: string | null;
}

export default interface Payment extends HcbApiObject<"pay"> {
  status: PaymentStatus;
  status_text: string;
  amount_cents: number;
  currency: string;
  purpose: string;
  classification: PaymentClassification;
  cancelable: boolean;
  retryable: boolean;
  payout_method: PayoutMethod | null;
  latest_attempt: {
    status: PaymentAttemptStatus;
    status_text: string;
    transaction_id: string | null;
    failed_at: string | null;
    created_at: string;
  } | null;
  under_review_at: string | null;
  sent_at: string | null;
  successful_at: string | null;
  rejected_at: string | null;
  /** With `expand=payee`. */
  payee?: Payee;
  /** With `expand=creator`. */
  creator?: User;
}

/**
 * What to tell people about a payment. HCB keeps a payment `sent` after its
 * transfer bounces, so the status alone would say the money is on its way.
 */
export function paymentStatusBadge(payment: Payment): {
  label: string;
  color: string;
} {
  if (payment.retryable) {
    return payment.latest_attempt?.status === "failed"
      ? { label: "Transfer failed", color: palette.red }
      : { label: "Needs retry", color: palette.orange };
  }

  const color = {
    pending_legal_entity: palette.info,
    under_review: palette.info,
    sent: palette.info,
    successful: palette.success,
    rejected: palette.red,
    canceled: palette.muted,
  }[payment.status];
  return { label: payment.status_text, color: color ?? palette.muted };
}

/** Days until HCB cancels a payment that's waiting on its recipient. */
export function recipientDaysLeft(payment: Payment, now = new Date()): number {
  const elapsed = now.getTime() - new Date(payment.created_at).getTime();
  return Math.max(
    RECIPIENT_DEADLINE_DAYS - Math.floor(elapsed / (24 * 60 * 60 * 1000)),
    0,
  );
}
