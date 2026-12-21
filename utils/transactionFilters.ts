import { format, parseISO } from "date-fns";

import type { TransactionFilters } from "@/lib/organization/useTransactions";

import { renderMoney } from "@/utils/format";

/** Filters are sent to the API as calendar days, with no time or time zone. */
export function toDateParam(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Local midnight on the given calendar day. */
export function fromDateParam(value: string): Date {
  return parseISO(value);
}

export function formatDateParam(value: string): string {
  return format(fromDateParam(value), "MMM d, yyyy");
}

/**
 * Turns what was typed into an amount the API can parse. Some locales' decimal
 * pads type a comma, which the API would read as the end of the number.
 */
export function normalizeAmount(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  const normalized = /^\d*,\d{1,2}$/.test(trimmed)
    ? trimmed.replace(",", ".")
    : trimmed.replace(/,/g, "");
  const amount = parseFloat(normalized);
  return Number.isFinite(amount) && amount >= 0 ? String(amount) : undefined;
}

/** Number of filters set in the filter sheet. Search has its own field. */
export function countSheetFilters(filters: TransactionFilters): number {
  return [
    filters.type,
    filters.startDate || filters.endDate,
    filters.minimumAmount || filters.maximumAmount,
    filters.tagId,
  ].filter(Boolean).length;
}

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return !!filters.search?.trim() || countSheetFilters(filters) > 0;
}

function describeRange(
  min: string | undefined,
  max: string | undefined,
  render: (value: string) => string,
  labels: { min: string; max: string },
): string | undefined {
  if (min && max) {
    return min === max ? render(min) : `${render(min)} – ${render(max)}`;
  }
  if (min) return `${labels.min} ${render(min)}`;
  if (max) return `${labels.max} ${render(max)}`;
  return undefined;
}

export function describeDateRange(
  filters: TransactionFilters,
): string | undefined {
  return describeRange(filters.startDate, filters.endDate, formatDateParam, {
    min: "From",
    max: "Until",
  });
}

export function describeAmountRange(
  filters: TransactionFilters,
): string | undefined {
  return describeRange(
    filters.minimumAmount,
    filters.maximumAmount,
    (v) => renderMoney(Math.round(Number(v) * 100)),
    { min: "At least", max: "At most" },
  );
}
