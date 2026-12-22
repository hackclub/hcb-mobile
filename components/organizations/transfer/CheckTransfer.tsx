import { Stack } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";

import {
  FooterNote,
  FormField,
  FormSection,
  ReadOnlyField,
  TransferSubmitButton,
} from "./TransferFormUI";
import TransferReview, {
  reviewAmount,
  TransferReviewDetails,
} from "./TransferReview";

import Callout from "@/components/ui/Callout";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOffline } from "@/lib/useOffline";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";
import { renderMoney } from "@/utils/format";

type CheckTransferScreenProps = {
  organization: OrganizationExpanded;
};

export default function CheckTransferScreen({
  organization,
}: CheckTransferScreenProps) {
  const { withOfflineCheck } = useOffline();
  const hcb = useClient();

  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [paymentFor, setPaymentFor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<TransferReviewDetails | null>(null);
  const amountCents = parseAmountCents(amount);

  // Single source of truth for "is this sendable" — drives both the button's
  // enabled state and the reason shown under it, so they can't disagree.
  const blockingReason = useMemo((): string | null => {
    if (!recipientName.trim()) return "Enter the recipient's name to continue.";
    if (!addressLine1.trim()) return "Enter a street address.";
    if (!city.trim()) return "Enter the city.";
    if (state.trim().length !== 2)
      return "Enter a 2-letter state code (e.g. CA).";
    if (!/^\d{5}$/.test(zip.trim())) return "Enter a valid 5-digit ZIP code.";
    if (amount.trim() && amountCents === null) return AMOUNT_FORMAT_HINT;
    if (amountCents === null || amountCents <= 0)
      return "Enter an amount greater than $0.";
    if (amountCents > organization.balance_cents)
      return `This exceeds your available balance of ${renderMoney(organization.balance_cents)}.`;
    if (!memo.trim()) return "Enter a memo for the check.";
    if (!paymentFor.trim()) return "Describe what this check is for.";
    return null;
  }, [
    recipientName,
    addressLine1,
    city,
    state,
    zip,
    amount,
    amountCents,
    memo,
    paymentFor,
    organization.balance_cents,
  ]);

  const hasInput = Boolean(
    recipientName || addressLine1 || city || state || zip || amount || memo,
  );

  const handleSubmit = withOfflineCheck(async () => {
    if (blockingReason || amountCents === null) {
      showAlert("Can't send yet", blockingReason ?? AMOUNT_FORMAT_HINT);
      return;
    }
    setSubmitting(true);
    try {
      await hcb.post("checks", {
        json: {
          organization_id: organization.id,
          check: {
            recipient_name: recipientName.trim(),
            ...(recipientEmail.trim() && {
              recipient_email: recipientEmail.trim(),
            }),
            address_line1: addressLine1.trim(),
            ...(addressLine2.trim() && { address_line2: addressLine2.trim() }),
            address_city: city.trim(),
            address_state: state.trim().toUpperCase(),
            address_zip: zip.trim(),
            amount_cents: amountCents,
            memo: memo.trim(),
            payment_for: paymentFor.trim(),
            send_email_notification: true,
          },
        },
      });
      showAlert(
        "Check submitted",
        "Your check has been submitted and is pending approval.",
      );
      setRecipientName("");
      setRecipientEmail("");
      setAddressLine1("");
      setAddressLine2("");
      setCity("");
      setState("");
      setZip("");
      setAmount("");
      setMemo("");
      setPaymentFor("");
    } catch (err) {
      console.error("Check submission failed", err, {
        context: {
          organizationId: organization.id,
          action: "check_transfer",
        },
      });
      showAlert("Submission failed", await parseApiError(err));
    } finally {
      setSubmitting(false);
    }
  });

  const openReview = withOfflineCheck(() => {
    if (blockingReason || amountCents === null) return;
    setReview({
      title: "Review check",
      amount: reviewAmount(amountCents),
      recipient: recipientName.trim(),
      rows: [
        {
          label: "Mail to",
          value: [
            addressLine1.trim(),
            addressLine2.trim(),
            `${city.trim()}, ${state.trim().toUpperCase()} ${zip.trim()}`,
          ]
            .filter(Boolean)
            .join("\n"),
        },
        { label: "Memo", value: memo.trim() },
        { label: "Recipient email", value: recipientEmail.trim() },
        { label: "From", value: organization.name },
        { label: "For", value: paymentFor.trim() },
      ],
      note: "Once approved, the check is printed and mailed to the address below.",
      confirmLabel: "Send check",
    });
  });

  return (
    <>
      <Stack.Screen
        options={{ headerLargeTitle: true, title: "Mailed check" }}
      />

      <View style={{ gap: 28 }}>
        <FormSection title="Recipient details">
          <ReadOnlyField
            label="From"
            value={organization.name}
            secondary={renderMoney(organization.balance_cents)}
          />
          <FormField
            label="Recipient name"
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Jane Smith"
            autoCapitalize="words"
          />
          <FormField
            label="Recipient email"
            optional
            value={recipientEmail}
            onChangeText={setRecipientEmail}
            placeholder="recipient@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </FormSection>

        <FormSection title="Mailing address">
          <FormField
            label="Street address"
            value={addressLine1}
            onChangeText={setAddressLine1}
            placeholder="123 Main St"
            autoCapitalize="words"
          />
          <FormField
            label="Apt, suite, etc."
            optional
            value={addressLine2}
            onChangeText={setAddressLine2}
            placeholder="Apt 4B"
            autoCapitalize="words"
          />
          <FormField
            label="City"
            value={city}
            onChangeText={setCity}
            placeholder="San Francisco"
            autoCapitalize="words"
          />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 2 }}>
              <FormField
                label="State"
                value={state}
                onChangeText={(t) =>
                  setState(
                    t
                      .toUpperCase()
                      .replace(/[^A-Z]/g, "")
                      .slice(0, 2),
                  )
                }
                placeholder="CA"
                autoCapitalize="characters"
                maxLength={2}
              />
            </View>
            <View style={{ flex: 3 }}>
              <FormField
                label="ZIP code"
                value={zip}
                onChangeText={(t) => setZip(t.replace(/\D/g, "").slice(0, 5))}
                placeholder="94107"
                keyboardType="number-pad"
                maxLength={5}
              />
            </View>
          </View>
        </FormSection>

        <FormSection title="Payment details">
          <FormField
            label="Amount"
            prefix="$"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <FormField
            label="Memo"
            description="Printed on the check memo line."
            value={memo}
            onChangeText={setMemo}
            placeholder="For services rendered"
          />
          <FormField
            label="What's this payment for?"
            description="This helps HCB keep a record of your transactions."
            value={paymentFor}
            onChangeText={setPaymentFor}
            placeholder="Shipment of potions"
          />
        </FormSection>

        <Callout
          title="About mailed checks"
          points={[
            "Checks are printed and mailed to the address above — double-check it.",
            "Delivery typically takes 5–7 business days once approved.",
            "The recipient must deposit or cash the check for it to clear.",
          ]}
        />

        <TransferSubmitButton
          loading={submitting}
          disabled={!!blockingReason}
          onPress={openReview}
        >
          Review check
        </TransferSubmitButton>

        <FooterNote>
          {blockingReason && hasInput
            ? blockingReason
            : "Your check will be reviewed on the next business day."}
        </FooterNote>
      </View>

      <TransferReview
        review={review}
        onCancel={() => setReview(null)}
        onConfirm={() => {
          setReview(null);
          handleSubmit();
        }}
      />
    </>
  );
}
