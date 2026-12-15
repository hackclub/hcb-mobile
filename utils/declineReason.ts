// Mirrors the wording in HCB's `hcb_codes/_decline_reason.html.erb`.
// The v4 API sends `card_charge.decline_reason` as HCB's own reason when there
// is one, otherwise the card issuer's (Stripe's) reason.

export interface DeclineReasonInfo {
  label: string;
  hint?: string;
}

const HCB_EMAIL = "hcb@hackclub.com";

export function describeDeclineReason(
  reason: string | undefined,
  {
    organizationName,
    cardStatus,
  }: { organizationName?: string; cardStatus?: string } = {},
): DeclineReasonInfo {
  switch (reason) {
    // Declined by HCB
    case "merchant_not_allowed_globally":
      return {
        label: "Merchant not allowed",
        hint: "HCB blocks this merchant because it's commonly associated with fraud. Try a different way to send money.",
      };
    case "merchant_not_allowed":
      return {
        label: "Merchant not allowed",
        hint: organizationName
          ? `${organizationName} doesn't allow this merchant on this card. If you think it should be allowed, reach out to the ${organizationName} team.`
          : "Your organization doesn't allow this merchant on this card. If you think it should be allowed, reach out to your organization's managers.",
      };
    case "cash_withdrawals_not_allowed":
      return {
        label: "Cash withdrawals disabled",
        hint: "Cash withdrawals are disabled for most HCB cards. Try paying with personal funds and submitting a reimbursement report.",
      };
    case "user_cards_locked":
      return {
        label: "Card locked due to overdue receipts",
        hint: "Upload your overdue receipts and your card will work again in seconds.",
      };
    case "inadequate_balance":
    case "webhook_declined":
      return { label: "Insufficient funds" };

    // Declined by the card issuer
    case "card_inactive":
      return cardStatus === "inactive"
        ? {
            label: "Card not activated",
            hint: "Activate your card before using it.",
          }
        : {
            label: "Card frozen",
            hint: "Defrost the card, or ask whoever froze it, before trying again.",
          };
    case "card_canceled":
      return { label: "Card canceled", hint: "Try using another card." };
    case "card_expired":
      return {
        label: "Card expired",
        hint: "Try again using a different card.",
      };
    case "verification_failed":
      return {
        label: "Card verification failed",
        hint: "Double check the card number, CVC, expiration date and billing address, then try again.",
      };
    case "suspected_fraud":
      return {
        label: "Suspected fraud",
        hint: "If this was you, double check the card details and try again. If you don't recognize it, freeze your card.",
      };
    case "reversed_by_merchant":
      return { label: "Reversed by merchant" };
    case "cardholder_verification_required":
      return {
        label: "Cardholder verification required",
        hint: `Email a photo of your ID and your full name to ${HCB_EMAIL} so we can verify you.`,
      };
    case "insufficient_funds":
      return {
        label: "Integration issue",
        hint: `Please contact the HCB team at ${HCB_EMAIL}.`,
      };
    case "insecure_authorization_method":
      return {
        label: "Insecure authorization method",
        hint: "Try again using chip or contactless, if possible.",
      };
    case "authorization_controls":
      return {
        label: "Daily limit reached",
        hint: "This exceeded daily limits set by our card issuer. Try again later, or use a different card.",
      };
    case "webhook_timeout":
      return {
        label: "Network error",
        hint: "HCB had a network issue while processing this. Please try again.",
      };
    default:
      return {
        label: "Unknown error",
        hint: `Try again, or contact the HCB team at ${HCB_EMAIL}.`,
      };
  }
}
