import { fromDateParam } from "./transactionFilters";

export interface DatePickerSheetProps {
  open: boolean;
  title: string;
  /** YYYY-MM-DD, or undefined when no date is set. */
  value: string | undefined;
  /** The day to start on when no date is set. */
  initialDate?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  /** iOS only. Wheels are quicker for a day that's years away, like a birthday. */
  display?: "calendar" | "wheels";
  /** Called only once the date is confirmed. */
  onSelect: (value: string) => void;
  onClose: () => void;
}

/**
 * What the picker opens with. Read this once per opening: callers make new
 * limits each time they render, and a change resets what's being picked.
 */
export function openingState({
  value,
  initialDate = new Date(),
  minimumDate,
  maximumDate,
}: DatePickerSheetProps) {
  let date = value ? fromDateParam(value) : initialDate;
  if (minimumDate && date < minimumDate) date = minimumDate;
  if (maximumDate && date > maximumDate) date = maximumDate;
  return { date, minimumDate, maximumDate };
}
