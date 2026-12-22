import words from "lodash/words";

import { palette } from "../styles/theme";

export function renderMoney(cents: number) {
  return (
    (cents < 0 ? "-" : "") +
    "$" +
    (Math.abs(cents) / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

interface DateOptions {
  /**
   * Set this for a moment, such as when a donation was made, to show the day it
   * was where the reader is. Leave it out for a plain date, such as a
   * transaction's, which must not shift with the time zone.
   */
  local?: boolean;
}

export function renderDate(date: string, { local }: DateOptions = {}) {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: local ? undefined : "UTC",
  });
}

/** "Dec 20", or "Dec 20, 2025" when it was another year. */
export function renderShortDate(date: string, { local }: DateOptions = {}) {
  const value = new Date(date);
  const thisYear = local
    ? value.getFullYear() === new Date().getFullYear()
    : value.getUTCFullYear() === new Date().getUTCFullYear();
  return value.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(!thisYear && { year: "numeric" }),
    timeZone: local ? undefined : "UTC",
  });
}

/** "December 2026", for a group of dates. */
export function renderMonth(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC", // Prevent JS from doing timezone conversion
  });
}

export function statusColor(status: string) {
  if (
    status === "deposited" ||
    status === "completed" ||
    status === "reimbursement_approved" ||
    status === "reimbursed"
  ) {
    return palette.success;
  } else if (
    status === "in_transit" ||
    status === "issued" ||
    status === "processing" ||
    status === "submitted"
  ) {
    return palette.info;
  } else if (
    status === "rejected" ||
    status === "returned" ||
    status === "failed"
  ) {
    return palette.red;
  } else if (status === "reimbursement_requested") {
    return palette.purple;
  } else if (status === "reversed" || status === "refunded") {
    return palette.orange;
  } else {
    return palette.muted;
  }
}

export function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function redactedCardNumber(last4?: string) {
  return `•••• •••• •••• ${last4 || "••••"}`;
}

export function renderCardNumber(number: string) {
  return words(number, /\d{4}/g).join(" ");
}

export const normalizeSvg = (
  svg: string,
  width: number,
  height: number,
  scaleFactor: number = 1.25,
): string => {
  return svg.replace(
    "<svg",
    `<svg preserveAspectRatio="xMinYMin slice" viewBox="0 0 ${width / scaleFactor} ${height / scaleFactor}"`,
  );
};
