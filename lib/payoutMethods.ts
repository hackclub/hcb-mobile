import {
  BIC_REGEX,
  IBAN_FORMATS,
  informationRequiredFor,
  POSTAL_CODE_FORMATS,
  WireCountryField,
} from "./wireCountryFields";
import { WiseCurrencyField, wiseFieldsFor } from "./wiseCurrencyFields";

import type { PayoutMethodType } from "./types/Payment";

/** What's been typed for one type of payout method, by HCB's parameter name. */
export type PayoutValues = Record<string, string>;

// HCB fills these in itself when it sends a payment by wire.
const WIRE_FIELDS_FILLED_BY_HCB = new Set(["remittance_info", "purpose_code"]);

/** The extra details a wire to this country needs. */
export function wireExtraFields(country: string): WireCountryField[] {
  return informationRequiredFor(country).filter(
    (field) => !WIRE_FIELDS_FILLED_BY_HCB.has(field.key),
  );
}

/** The extra details Wise needs for this currency and type of account. */
export function wiseExtraFields(
  currency: string,
  accountType: string | undefined,
): WiseCurrencyField[] {
  if (!currency) return [];
  return wiseFieldsFor(currency).filter((field) => {
    // Neither list can be judged until an account type is picked.
    if (field.showForAccountTypes)
      return !!accountType && field.showForAccountTypes.includes(accountType);
    if (field.hideForAccountTypes)
      return !!accountType && !field.hideForAccountTypes.includes(accountType);
    return true;
  });
}

const ADDRESS_KEYS = [
  "address_line1",
  "address_line2",
  "address_city",
  "address_state",
  "address_postal_code",
];

/**
 * Exactly what gets sent to HCB: only the fields the form is asking for, so
 * nothing typed for another country, currency or account type tags along.
 */
export function payoutMethodParams(
  type: PayoutMethodType,
  values: PayoutValues,
): Record<string, string> {
  const country = values.recipient_country ?? "";
  const keys: string[] = {
    ach_transfer: () => ["routing_number", "account_number"],
    check: () => ADDRESS_KEYS,
    international_wire: () => [
      "recipient_country",
      "recipient_name",
      "account_number",
      "bic_code",
      ...ADDRESS_KEYS,
      ...wireExtraFields(country).map((field) => field.key),
    ],
    wise_transfer: () => [
      "recipient_country",
      "currency",
      "account_holder",
      "recipient_birthday",
      "bank_name",
      ...ADDRESS_KEYS,
      ...wiseExtraFields(values.currency ?? "", values.account_type).map(
        (field) => field.key,
      ),
    ],
  }[type]();

  const params: Record<string, string> = { type };
  for (const key of keys) {
    // Some of HCB's own option values have spaces around them.
    const value =
      key === "account_type" ? values[key] : (values[key] ?? "").trim();
    if (value) params[key] = value;
  }

  // IBANs are printed in groups of four, but HCB checks them without spaces.
  if (
    type === "international_wire" &&
    IBAN_FORMATS[country] &&
    params.account_number
  ) {
    params.account_number = params.account_number
      .replace(/\s/g, "")
      .toUpperCase();
  }
  return params;
}

/** Whether MM/DD/YYYY is a real day that isn't in the future. */
export function isValidBirthday(text: string, now = new Date()): boolean {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return false;
  const [month, day, year] = [match[1], match[2], match[3]].map(Number);
  const date = new Date(year, month - 1, day);
  return (
    year >= 1900 &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= now
  );
}

/** HCB takes a date of birth as MM/DD/YYYY, while date pickers use YYYY-MM-DD. */
export function birthdayFromDateParam(date: string | undefined): string {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

export function birthdayToDateParam(
  birthday: string | undefined,
): string | undefined {
  if (!birthday) return undefined;
  const [month, day, year] = birthday.split("/");
  return `${year}-${month}-${day}`;
}

/**
 * Why these details can't be sent yet, or null when they can. Follows HCB's own
 * checks, so most mistakes are caught before the payment is submitted.
 */
export function payoutMethodError(
  type: PayoutMethodType | null,
  values: PayoutValues,
): string | null {
  if (!type) return "Choose a payout method.";

  const params = payoutMethodParams(type, values);
  const firstMissing = (fields: WiseCurrencyField[]) =>
    fields.find((field) => !field.optional && !params[field.key]?.trim());

  if (type === "ach_transfer") {
    if (!/^\d{9}$/.test(params.routing_number ?? ""))
      return "The routing number must be exactly 9 digits.";
    if (!params.account_number) return "Enter the recipient's account number.";
    if (!/^\d+$/.test(params.account_number))
      return "The account number can only have numbers in it.";
    return null;
  }

  if (type !== "check") {
    if (!params.recipient_country) return "Select the recipient's country.";
    if (type === "international_wire" && params.recipient_country === "US")
      return "Wires can't go to US bank accounts. Use an ACH transfer instead.";
  }

  if (!params.address_line1) return "Enter the recipient's street address.";
  if (!params.address_city) return "Enter the recipient's city.";

  if (type === "check") {
    if (!/^[A-Z]{2}$/.test(params.address_state ?? ""))
      return "Enter a 2-letter state code (e.g. CA).";
    if (!/^\d{5}(?:-\d{4})?$/.test(params.address_postal_code ?? ""))
      return "Enter a valid ZIP code.";
    if (params.address_line1.length + (params.address_line2?.length ?? 0) > 50)
      return "The two address lines can't be longer than 50 characters together.";
    return null;
  }

  const country = params.recipient_country;
  if (type === "wise_transfer") {
    if (!params.address_state) return "Enter the recipient's state or region.";
    if (!params.address_postal_code)
      return "Enter the recipient's postal code.";
  }
  if (
    POSTAL_CODE_FORMATS[country] &&
    !POSTAL_CODE_FORMATS[country].test(params.address_postal_code ?? "")
  )
    return params.address_postal_code
      ? "The postal code doesn't match the format for this country."
      : "Enter the recipient's postal code.";

  if (type === "wise_transfer") {
    if (!params.currency) return "Select the currency to pay out in.";
    if (!params.account_holder) return "Enter the account holder's full name.";
    if (!isValidBirthday(params.recipient_birthday ?? ""))
      return "Select the recipient's date of birth.";
    if (!params.bank_name) return "Enter the name of the recipient's bank.";
    const missing = firstMissing(
      wiseExtraFields(params.currency, params.account_type),
    );
    return missing ? `Fill in "${missing.label}".` : null;
  }

  if (!params.account_number)
    return "Enter the recipient's account number or IBAN.";
  if (
    IBAN_FORMATS[country] &&
    !IBAN_FORMATS[country].test(params.account_number)
  )
    return "The account number / IBAN doesn't match the format for this country.";
  if (!BIC_REGEX.test(params.bic_code ?? ""))
    return "Enter a valid BIC / SWIFT code.";
  const missing = firstMissing(wireExtraFields(country));
  return missing ? `Fill in "${missing.label}".` : null;
}
