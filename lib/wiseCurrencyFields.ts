// Ported from hcb/app/models/concerns/has_wise_recipient.rb — keep in sync with that file.
// Defines the recipient details Wise needs, based on the currency it pays out in.

import type { WireCountryField } from "./wireCountryFields";

export type WiseCurrencyField = WireCountryField & {
  placeholder?: string;
  /** Left blank by people it doesn't apply to. */
  optional?: boolean;
  /** Only asked for when `account_type` is one of these. */
  showForAccountTypes?: string[];
  /** Only asked for when `account_type` isn't one of these. */
  hideForAccountTypes?: string[];
};

// AVAILABLE_CURRENCIES, without the ones in UNSUPPORTED_CURRENCIES (CNY).
export const WISE_CURRENCIES = [
  "AED",
  "ARS",
  "AUD",
  "BGN",
  "BRL",
  "CAD",
  "CHF",
  "CLP",
  "COP",
  "CZK",
  "DKK",
  "EGP",
  "EUR",
  "GBP",
  "GEL",
  "HKD",
  "HUF",
  "IDR",
  "ILS",
  "JPY",
  "KES",
  "KRW",
  "LKR",
  "MAD",
  "MXN",
  "MYR",
  "NGN",
  "NOK",
  "NPR",
  "NZD",
  "PHP",
  "PKR",
  "PLN",
  "RON",
  "SEK",
  "SGD",
  "THB",
  "TND",
  "TRY",
  "UAH",
  "UYU",
  "VND",
  "ZAR",
];

const IBAN_CURRENCIES = new Set([
  "AED",
  "BGN",
  "CHF",
  "CZK",
  "DKK",
  "EGP",
  "EUR",
  "GBP",
  "GEL",
  "HUF",
  "ILS",
  "NOK",
  "PKR",
  "PLN",
  "RON",
  "SEK",
  "TRY",
  "UAH",
  "TND",
]);

const ACCOUNT_NUMBER: WiseCurrencyField = {
  type: "text",
  key: "account_number",
  label: "Account number",
  placeholder: "123456789",
};

function accountType(options: Record<string, string>): WiseCurrencyField {
  return {
    type: "select",
    key: "account_type",
    label: "Account type",
    options,
  };
}

const CHECKING_OR_SAVINGS = accountType({
  Checking: "checking",
  Savings: "savings",
});

/**
 * The fields that depend on the currency. The account holder, date of birth and
 * bank name are needed for every one, so the form always asks for those.
 *
 * Account types Wise can't currently pay out to (Interac and Duitnow) are left
 * out, along with the fields only they use: HCB refuses them.
 */
export function wiseFieldsFor(currency: string): WiseCurrencyField[] {
  if (IBAN_CURRENCIES.has(currency)) {
    return [
      {
        type: "text",
        key: "account_number",
        label: "IBAN",
        placeholder: "TR330006100519786457841326",
      },
    ];
  }

  switch (currency) {
    case "ARS":
      return [{ ...ACCOUNT_NUMBER, label: "Account number (CBU)" }];
    case "AUD":
      return [
        {
          type: "text",
          key: "branch_number",
          label: "BSB code",
          placeholder: "123456",
        },
        ACCOUNT_NUMBER,
      ];
    case "BRL":
      return [
        { type: "text", key: "branch_number", label: "Branch code" },
        ACCOUNT_NUMBER,
        CHECKING_OR_SAVINGS,
      ];
    case "CAD":
      return [
        accountType({ "Bank Account": "bank_account" }),
        {
          type: "text",
          key: "institution_number",
          label: "Institution number",
          placeholder: "123",
        },
        {
          type: "text",
          key: "branch_number",
          label: "Branch number",
          placeholder: "45678",
        },
        ACCOUNT_NUMBER,
      ];
    case "CLP":
      return [
        ACCOUNT_NUMBER,
        {
          type: "text",
          key: "rut_number",
          label: "RUT number",
          placeholder: "12345678-9",
        },
        accountType({
          Checking: "checking",
          Savings: "savings",
          Demand: "demand",
        }),
      ];
    case "COP":
      return [ACCOUNT_NUMBER, CHECKING_OR_SAVINGS];
    case "IDR":
      return [
        accountType({
          "Bank Account": "bank_account",
          goPay: "gopay",
          OVO: "ovo",
          DANA: "dana",
          LinkAja: "linkaja",
          ShopeePay: "shopeepay",
        }),
        {
          type: "text",
          key: "account_number",
          label: "Bank account number",
          showForAccountTypes: ["bank_account"],
        },
        {
          type: "text",
          key: "mobile_wallet_number",
          label: "E-wallet number",
          hideForAccountTypes: ["bank_account"],
        },
      ];
    case "JPY":
      return [
        {
          type: "text",
          key: "branch_name",
          label: "Branch name",
          optional: true,
        },
        accountType({
          "(Futsuu) Savings/General": "futsuu",
          "(Chochiku) Savings deposit": "chochiku",
          "(Touza) Checking/Current": "touza",
        }),
        ACCOUNT_NUMBER,
      ];
    case "KES":
      return [
        // The leading space is HCB's.
        accountType({ "M-PESA": "mpesa", "Bank Account": " bank_account" }),
        ACCOUNT_NUMBER,
      ];
    case "LKR":
      return [
        { type: "text", key: "branch_name", label: "Branch name" },
        ACCOUNT_NUMBER,
      ];
    case "MAD":
      return [
        {
          type: "text",
          key: "account_number",
          label: "Account number",
          description: "24-digit RIB number",
        },
      ];
    case "MXN":
      return [
        {
          type: "text",
          key: "account_number",
          label: "Account number",
          description: "18-digit CLABE number",
        },
        {
          type: "text",
          key: "tax_id",
          label: "CURP number",
          description: "18-character CURP",
        },
      ];
    case "MYR":
      return [
        accountType({ "Bank Account": "bank_account" }),
        {
          type: "text",
          key: "account_number",
          label: "Account number",
          showForAccountTypes: ["bank_account"],
        },
      ];
    case "SGD":
      return [
        accountType({
          "Bank Account": "bank_account",
          "PayNow (Phone Number)": "paynow_phone",
          "PayNow (NRIC)": "paynow_nric",
        }),
        { ...ACCOUNT_NUMBER, showForAccountTypes: ["bank_account"] },
        {
          type: "text",
          key: "paynow_phone_number",
          label: "Phone Number",
          placeholder: "+6591234567",
          showForAccountTypes: ["paynow_phone"],
        },
        {
          type: "text",
          key: "paynow_nric",
          label: "NRIC",
          placeholder: "S1234567D",
          showForAccountTypes: ["paynow_nric"],
        },
      ];
    case "UYU":
      return [
        CHECKING_OR_SAVINGS,
        ACCOUNT_NUMBER,
        { type: "text", key: "tax_id", label: "National ID" },
        {
          type: "text",
          key: "branch_name",
          label: "Branch name",
          optional: true,
        },
      ];
    case "VND":
      return [
        {
          type: "text",
          key: "institution_number",
          label: "Bank code (BIC/SWIFT)",
          placeholder: "AAAA-BB-CC-123",
        },
        ACCOUNT_NUMBER,
      ];
    default:
      // HKD, KRW, NGN, NPR, NZD, PHP, THB and ZAR
      return [ACCOUNT_NUMBER];
  }
}
