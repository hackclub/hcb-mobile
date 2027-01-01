import { HTTPError, type KyInstance } from "ky";

import { payoutMethodParams, PayoutValues } from "./payoutMethods";
import { revalidateMatching } from "./revalidate";
import { PaginatedResponse } from "./types/HcbApiObject";
import Payment, {
  PaymentClassification,
  PayoutMethodType,
} from "./types/Payment";

import type { ScopedMutator } from "swr/_internal";

export const PAYMENT_EXPAND = "expand=payee,creator";

export function paymentKey(id: string) {
  return `payments/${id}?${PAYMENT_EXPAND}`;
}

/** Refetches what a payment or recipient change shows up in. */
export function invalidatePayments(mutate: ScopedMutator, orgId: string) {
  return revalidateMatching(
    mutate,
    (key) =>
      key.startsWith("payments?") ||
      key.startsWith("payments/") ||
      key.startsWith("payees?") ||
      // The balance and the transactions.
      key.startsWith(`organizations/${orgId}`),
  );
}

/** A receipt or invoice picked for a payment. */
export interface PaymentFile {
  uri: string;
  name: string;
  type: string;
}

export interface NewPayment {
  organizationId: string;
  payeeId: string;
  amountCents: number;
  purpose: string;
  classification: PaymentClassification;
  files: PaymentFile[];
  /** Only for managed payees, and only to replace what's saved on them. */
  payoutMethod?: { type: PayoutMethodType; values: PayoutValues };
}

/**
 * HCB may or may not have the payment. Sending it again could pay twice, so
 * nothing should offer that until someone has looked.
 */
export class PaymentUnconfirmedError extends Error {
  constructor() {
    super("The payment may or may not have been submitted");
    this.name = "PaymentUnconfirmedError";
  }
}

// Uploading several photos on a slow connection takes longer than the default.
const SUBMIT_TIMEOUT_MS = 120000;

/**
 * Submits a payment.
 *
 * The API has no idempotency keys, so a request that gets cut off says nothing
 * about whether the payment exists. When that happens, this looks for a new
 * payment to the recipient before answering.
 */
export async function submitPayment(
  hcb: KyInstance,
  payment: NewPayment,
): Promise<Payment> {
  const latestPayments = async () => {
    const page = await hcb
      .get(
        `payments?organization_id=${payment.organizationId}&payee_id=${payment.payeeId}&limit=5&${PAYMENT_EXPAND}`,
      )
      .json<PaginatedResponse<Payment>>();
    return page.data;
  };

  // Nothing has been sent if this fails, so its error is safe to retry.
  const before = new Set((await latestPayments()).map(({ id }) => id));

  const body = new FormData();
  body.append("organization_id", payment.organizationId);
  body.append("payment[payee_id]", payment.payeeId);
  body.append("payment[amount_cents]", String(payment.amountCents));
  body.append("payment[purpose]", payment.purpose);
  body.append("payment[classification]", payment.classification);
  if (payment.payoutMethod) {
    const { type, values } = payment.payoutMethod;
    for (const [key, value] of Object.entries(
      payoutMethodParams(type, values),
    )) {
      body.append(`payment[payout_method][${key}]`, value);
    }
  }
  for (const file of payment.files) {
    body.append("payment[file][]", file as unknown as Blob);
  }

  try {
    return await hcb
      .post("payments", { body, timeout: SUBMIT_TIMEOUT_MS })
      .json<Payment>();
  } catch (error) {
    // HCB turned it down, so there is no payment.
    if (error instanceof HTTPError && error.response.status < 500) throw error;

    const created = await latestPayments()
      .then((payments) =>
        payments.find(
          (candidate) =>
            !before.has(candidate.id) &&
            candidate.amount_cents === payment.amountCents &&
            candidate.purpose === payment.purpose,
        ),
      )
      .catch(() => undefined);
    if (created) return created;
    throw new PaymentUnconfirmedError();
  }
}
