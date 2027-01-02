import { addDays, addYears, subDays } from "date-fns";
import { Stack, router } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { useSWRConfig } from "swr";

import {
  DateSelectField,
  FormField,
  FormSection,
  FormSubmit,
  ReadOnlyField,
  ToggleField,
} from "./TransferFormUI";
import TransferReview, {
  reviewAmount,
  TransferReviewDetails,
} from "./TransferReview";

import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOffline } from "@/lib/useOffline";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";
import { renderMoney } from "@/utils/format";
import { formatDateParam } from "@/utils/transactionFilters";

type CardGrantScreenProps = {
  organization: OrganizationExpanded;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CardGrantScreen({
  organization,
}: CardGrantScreenProps) {
  const { withOfflineCheck } = useOffline();
  const hcb = useClient();
  const { mutate } = useSWRConfig();

  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [expiresOn, setExpiresOn] = useState<string>();
  const [purpose, setPurpose] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [instructions, setInstructions] = useState("");
  const [oneTimeUse, setOneTimeUse] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState<TransferReviewDetails | null>(null);
  const amountCents = parseAmountCents(amount);

  // Single source of truth for "is this sendable" — drives both the button's
  // enabled state and the reason shown under it, so they can't disagree.
  const blockingReason = useMemo((): string | null => {
    if (!EMAIL_RE.test(email.trim()))
      return "Enter the recipient's email address.";
    if (amount.trim() && amountCents === null) return AMOUNT_FORMAT_HINT;
    if (amountCents === null || amountCents < 100)
      return "The amount must be at least $1.";
    if (amountCents > organization.balance_cents)
      return `This exceeds your available balance of ${renderMoney(organization.balance_cents)}.`;
    return null;
  }, [email, amount, amountCents, organization.balance_cents]);

  const handleSubmit = withOfflineCheck(async () => {
    if (blockingReason || amountCents === null) {
      showAlert("Can't send yet", blockingReason ?? AMOUNT_FORMAT_HINT);
      return;
    }
    setSubmitting(true);
    try {
      await hcb.post(`organizations/${organization.id}/card_grants`, {
        json: {
          email: email.trim(),
          amount_cents: amountCents,
          // HCB returns this as `expires_on` but only accepts this name.
          expiration_at: expiresOn,
          purpose: purpose.trim() || undefined,
          invite_message: inviteMessage.trim() || undefined,
          instructions: instructions.trim() || undefined,
          one_time_use: oneTimeUse,
        },
      });
      mutate(`organizations/${organization.id}/card_grants`);
      showAlert(
        "Grant sent",
        "The recipient will receive an email with their virtual card.",
      );
      router.back();
    } catch (err) {
      console.error("Card grant failed", err, {
        context: { organizationId: organization.id, action: "card_grant" },
      });
      showAlert("Failed to send grant", await parseApiError(err));
    } finally {
      setSubmitting(false);
    }
  });

  const openReview = withOfflineCheck(() => {
    if (blockingReason || amountCents === null) return;
    setReview({
      title: "Review card grant",
      amount: reviewAmount(amountCents),
      recipient: email.trim(),
      rows: [
        {
          label: "Expires on",
          value: expiresOn ? formatDateParam(expiresOn) : undefined,
        },
        { label: "One-time use", value: oneTimeUse ? "Yes" : undefined },
        { label: "Purpose", value: purpose.trim() },
        { label: "Invitation message", value: inviteMessage.trim() },
        { label: "Instructions", value: instructions.trim() },
        { label: "From", value: organization.name },
      ],
      note: "The recipient will be emailed as soon as the grant is sent.",
      confirmLabel: "Send grant",
    });
  });

  return (
    <>
      <Stack.Screen options={{ headerLargeTitle: true, title: "Card grant" }} />

      <View style={{ gap: 24 }}>
        <FormSection title="Grant details">
          <ReadOnlyField
            label="From"
            value={organization.name}
            secondary={renderMoney(organization.balance_cents)}
          />
          <FormField
            label="Recipient email"
            description="They'll receive an email to claim their virtual card."
            value={email}
            onChangeText={setEmail}
            placeholder="recipient@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FormField
            label="Amount"
            prefix="$"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <DateSelectField
            label="Expires on"
            optional
            description="When the card stops working, up to 2 years from now. If you don't pick a date, your organization's default is used, usually 1 year."
            value={expiresOn}
            onChange={setExpiresOn}
            minimumDate={addDays(new Date(), 1)}
            // A day short of HCB's limit, which is counted in its time zone.
            maximumDate={subDays(addYears(new Date(), 2), 1)}
          />
        </FormSection>

        <FormSection title="Details (optional)">
          <FormField
            label="Purpose"
            optional
            description="Shown to the recipient."
            value={purpose}
            onChangeText={setPurpose}
            placeholder="Pizza for a club meeting"
          />
          <FormField
            label="Invitation message"
            optional
            description="Included in the card grant invitation email sent to the recipient."
            value={inviteMessage}
            onChangeText={setInviteMessage}
            placeholder="It's pizza time!"
            multiline
            numberOfLines={3}
            style={{ minHeight: 72, textAlignVertical: "top" }}
          />
          <FormField
            label="Instructions"
            optional
            description="Anything the recipient should know before spending."
            value={instructions}
            onChangeText={setInstructions}
            placeholder="Please only purchase a soldering iron…"
            multiline
            numberOfLines={3}
            style={{ minHeight: 72, textAlignVertical: "top" }}
          />
          <ToggleField
            label="One-time use"
            description="Cancel the card after its first purchase."
            value={oneTimeUse}
            onValueChange={setOneTimeUse}
          />
        </FormSection>

        <FormSubmit
          label="Review grant"
          problem={blockingReason}
          note="The recipient will be emailed once the grant is sent."
          loading={submitting}
          onSubmit={openReview}
        />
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
