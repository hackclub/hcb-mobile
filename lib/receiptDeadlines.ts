import {
  addDays,
  addHours,
  differenceInCalendarDays,
  format,
  parseISO,
} from "date-fns";

import Transaction, { TransactionCardCharge } from "./types/Transaction";
import User from "./types/User";

/** HCB wants a receipt within this long of a charge settling. */
const RECEIPT_DUE_DAYS = 7;

/** HCB starts warning about a charge this long before its receipt is due. */
const WARNING_HOURS = 48;

/**
 * How long an estimated deadline is trusted after it passes. Charges take a few
 * days to settle, so the real deadline can be a little later than the estimate.
 * Beyond this, a charge that hasn't locked the cards isn't going to: it is from
 * before HCB started locking cards, or its cardholder is exempt.
 */
const SETTLEMENT_ALLOWANCE_DAYS = 5;

export interface ReceiptDeadline {
  dueAt: Date;
  /** Due within the warning window, or already past. */
  urgent: boolean;
  label: string;
}

function isCardCharge(
  transaction: Transaction,
): transaction is TransactionCardCharge {
  return "card_charge" in transaction && !!transaction.card_charge;
}

function describeDueDate(dueAt: Date, now: Date): string {
  const days = differenceInCalendarDays(dueAt, now);
  if (days === 0) return "Receipt due today";
  if (days === 1) return "Receipt due tomorrow";
  return `Receipt due ${format(dueAt, "EEE, MMM d")}`;
}

/**
 * When a charge's receipt is due, or null if it has no deadline to show.
 *
 * The API doesn't send `receipt_due_at` yet, so until it does this counts from
 * when the card was used. HCB counts from settlement, which is never earlier, so
 * the estimate can ask for a receipt early but never late. Nothing is estimated
 * while HCB has card locking switched off (`user.card_locking` is missing).
 */
export function getReceiptDeadline(
  transaction: Transaction,
  user: User | undefined,
  now = new Date(),
): ReceiptDeadline | null {
  if (!transaction.missing_receipt || transaction.declined) return null;

  const exact = transaction.receipt_due_at;
  if (exact === null) return null;

  let dueAt: Date;
  if (exact !== undefined) {
    dueAt = parseISO(exact);
  } else {
    if (!user?.card_locking || !isCardCharge(transaction)) return null;
    dueAt = addDays(
      parseISO(transaction.card_charge.spent_at),
      RECEIPT_DUE_DAYS,
    );
    if (addDays(dueAt, SETTLEMENT_ALLOWANCE_DAYS) < now) return null;
  }
  if (Number.isNaN(dueAt.getTime())) return null;

  if (dueAt <= now) {
    return {
      dueAt,
      urgent: true,
      // Only HCB knows for sure that a receipt is overdue.
      label: exact === undefined ? "Upload receipt now" : "Receipt overdue",
    };
  }

  return {
    dueAt,
    urgent: dueAt <= addHours(now, WARNING_HOURS),
    label: describeDueDate(dueAt, now),
  };
}

/** Soonest deadline first, then everything without one in its original order. */
export function sortByReceiptDeadline<T extends Transaction>(
  transactions: T[],
  user: User | undefined,
  now = new Date(),
): T[] {
  const dueTime = (transaction: T) =>
    getReceiptDeadline(transaction, user, now)?.dueAt.getTime() ?? Infinity;

  return transactions
    .map((transaction) => ({ transaction, due: dueTime(transaction) }))
    .sort((a, b) => (a.due === b.due ? 0 : a.due - b.due))
    .map(({ transaction }) => transaction);
}

export interface CardLockNotice {
  locked: boolean;
  title: string;
  message: string;
}

const receipts = (count: number) =>
  `${count} ${count === 1 ? "receipt" : "receipts"}`;

/**
 * What to tell a cardholder about their cards locking, or null for nothing.
 * `card_locking` is missing while HCB has card locking switched off.
 */
export function getCardLockNotice(
  user: User | undefined,
  missingReceipts: Transaction[] | undefined,
  now = new Date(),
): CardLockNotice | null {
  const cardLocking = user?.card_locking;
  if (!cardLocking) return null;

  const overdue = cardLocking.overdue_receipt_count;

  if (cardLocking.locked) {
    return {
      locked: true,
      title: "Your cards are locked",
      message: `Upload your ${overdue > 1 ? `${overdue} ` : ""}overdue ${
        overdue === 1 ? "receipt" : "receipts"
      } and your cards work again in seconds. Recurring charges will keep failing until you do.`,
    };
  }

  if (overdue > 0) {
    return {
      locked: false,
      title: `${receipts(overdue)} overdue`,
      message: "Upload now to keep your cards from locking.",
    };
  }

  const urgent = (missingReceipts ?? []).filter(
    (transaction) => getReceiptDeadline(transaction, user, now)?.urgent,
  );
  if (urgent.length === 0) return null;

  return {
    locked: false,
    title: `${receipts(urgent.length)} due soon`,
    message:
      "HCB can lock your cards when a receipt isn't uploaded within 7 days of the charge.",
  };
}
