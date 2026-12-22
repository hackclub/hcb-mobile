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

import { Text } from "@/components/Text";
import Callout from "@/components/ui/Callout";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOffline } from "@/lib/useOffline";
import { palette } from "@/styles/theme";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";
import { renderMoney } from "@/utils/format";

type AchTransferScreenProps = {
  organization: OrganizationExpanded;
};

export default function AchTransferScreen({
  organization,
}: AchTransferScreenProps) {
  const { withOfflineCheck } = useOffline();
  const hcb = useClient();

  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [bankName, setBankName] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentFor, setPaymentFor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<TransferReviewDetails | null>(null);
  const amountCents = parseAmountCents(amount);

  // A single source of truth for "is this form sendable", so the button's
  // enabled state and the blocking reason can never disagree. An ACH transfer
  // is irreversible, so the button must not look armed until this returns null.
  const blockingReason = useMemo((): string | null => {
    if (!recipientName.trim()) return "Enter the recipient's name to continue.";
    if (!/^\d{9}$/.test(routingNumber))
      return "The routing number must be exactly 9 digits.";
    if (!accountNumber.trim()) return "Enter the recipient's account number.";
    if (amount.trim() && amountCents === null) return AMOUNT_FORMAT_HINT;
    if (amountCents === null || amountCents <= 0)
      return "Enter an amount greater than $0.";
    if (amountCents > organization.balance_cents)
      return `This exceeds your available balance of ${renderMoney(organization.balance_cents)}.`;
    if (!paymentFor.trim()) return "Describe what this transfer is for.";
    return null;
  }, [
    recipientName,
    routingNumber,
    accountNumber,
    amount,
    amountCents,
    paymentFor,
    organization.balance_cents,
  ]);

  // Don't scold an untouched form — the reason only appears once they've begun.
  const hasInput = Boolean(
    recipientName ||
      routingNumber ||
      accountNumber ||
      amount ||
      paymentFor ||
      bankName ||
      recipientEmail,
  );

  const handleSubmit = withOfflineCheck(async () => {
    if (blockingReason || amountCents === null) {
      showAlert("Can't send yet", blockingReason ?? AMOUNT_FORMAT_HINT);
      return;
    }
    setSubmitting(true);
    try {
      await hcb.post("ach_transfers", {
        json: {
          organization_id: organization.id,
          ach_transfer: {
            recipient_name: recipientName.trim(),
            routing_number: routingNumber,
            account_number: accountNumber.trim(),
            ...(bankName.trim() && { bank_name: bankName.trim() }),
            ...(recipientEmail.trim() && {
              recipient_email: recipientEmail.trim(),
            }),
            amount_money: (amountCents / 100).toFixed(2),
            payment_for: paymentFor.trim(),
            send_email_notification: true,
          },
        },
      });
      showAlert(
        "Transfer submitted",
        "Your ACH transfer has been submitted for processing.",
      );
      setRecipientName("");
      setRecipientEmail("");
      setBankName("");
      setRoutingNumber("");
      setAccountNumber("");
      setAmount("");
      setPaymentFor("");
    } catch (err) {
      console.error("ACH transfer failed", err, {
        context: { organizationId: organization.id, action: "ach_transfer" },
      });
      showAlert("Transfer failed", await parseApiError(err));
    } finally {
      setSubmitting(false);
    }
  });

  const openReview = withOfflineCheck(() => {
    if (blockingReason || amountCents === null) return;
    setReview({
      title: "Review ACH transfer",
      amount: reviewAmount(amountCents),
      recipient: recipientName.trim(),
      accountNumber,
      rows: [
        { label: "Routing number", value: routingNumber },
        { label: "Bank", value: bankName.trim() },
        { label: "Recipient email", value: recipientEmail.trim() },
        { label: "From", value: organization.name },
        { label: "For", value: paymentFor.trim() },
      ],
      note: "ACH transfers are irreversible and can't be canceled. If these details are wrong, the money will permanently leave your account.",
      irreversible: true,
      confirmLabel: "Send transfer",
    });
  });

  return (
    <>
      <Stack.Screen
        options={{ headerLargeTitle: true, title: "ACH transfer" }}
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
            description="Match the name on the recipient's bank account."
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Jane Smith"
            autoCapitalize="words"
          />
          <FormField
            label="Recipient email"
            optional
            description="A confirmation is sent here once the transfer is processed."
            value={recipientEmail}
            onChangeText={setRecipientEmail}
            placeholder="recipient@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </FormSection>

        <FormSection title="Payment details">
          <FormField
            label="Routing number"
            value={routingNumber}
            onChangeText={(t) =>
              setRoutingNumber(t.replace(/\D/g, "").slice(0, 9))
            }
            placeholder="123456789"
            keyboardType="number-pad"
            maxLength={9}
          />
          <FormField
            label="Account number"
            value={accountNumber}
            onChangeText={setAccountNumber}
            placeholder="Bank account number"
            keyboardType="number-pad"
            secureTextEntry
          />
          <FormField
            label="Bank name"
            optional
            value={bankName}
            onChangeText={setBankName}
            placeholder="e.g. Chase, Bank of America"
            autoCapitalize="words"
          />
          <FormField
            label="Amount"
            prefix="$"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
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
          color={palette.warning}
          icon="alert-circle-outline"
          title="Important info about ACH transfers"
          points={[
            "ACH transfers can only be sent to U.S. bank accounts.",
            "If you enter the wrong destination, the money will permanently leave your account.",
            "We have limited ability to fix mistakes due to U.S. banking system restrictions.",
            <>
              ACH transfers are{" "}
              <Text style={{ fontWeight: "700", color: palette.warning }}>
                irreversible
              </Text>{" "}
              and can&apos;t be canceled.
            </>,
          ]}
        />

        <TransferSubmitButton
          loading={submitting}
          disabled={!!blockingReason}
          onPress={openReview}
        >
          Review transfer
        </TransferSubmitButton>

        <FooterNote>
          {blockingReason && hasInput
            ? blockingReason
            : "HCB reviews transfers on the next business day, but can't catch every mistake."}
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
