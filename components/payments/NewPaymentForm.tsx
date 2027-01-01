import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useSWRConfig } from "swr";

import PayeeAvatar from "./PayeeAvatar";
import PayoutMethodFields, {
  EMPTY_PAYOUT_METHOD,
  PayoutMethodDraft,
} from "./PayoutMethodFields";
import { usePaymentFiles } from "./usePaymentFiles";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import {
  AttachField,
  FooterNote,
  FormField,
  FormSection,
  NoticeCallout,
  ReadOnlyField,
  SelectField,
  TransferSubmitButton,
} from "@/components/organizations/transfer/TransferFormUI";
import TransferReview, {
  reviewAmount,
  TransferReviewDetails,
} from "@/components/organizations/transfer/TransferReview";
import { Text } from "@/components/Text";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { consumePendingPayee } from "@/lib/payeePickerStore";
import {
  invalidatePayments,
  paymentKey,
  PaymentUnconfirmedError,
  submitPayment,
} from "@/lib/payments";
import { payoutMethodError, payoutMethodParams } from "@/lib/payoutMethods";
import { toast } from "@/lib/toast";
import { OrganizationExpanded } from "@/lib/types/Organization";
import {
  Payee,
  PAYMENT_API_LIMIT_CENTS,
  PAYMENT_CLASSIFICATIONS,
  PAYOUT_METHOD_LABELS,
  PaymentClassification,
} from "@/lib/types/Payment";
import { useIsDark } from "@/lib/useColorScheme";
import { useOffline } from "@/lib/useOffline";
import { useOptionPicker } from "@/lib/useOptionPicker";
import { WIRE_COUNTRIES } from "@/lib/wireCountryFields";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";
import { renderMoney } from "@/utils/format";
import { openOnWebsite } from "@/utils/handoff";
import { shareUrl } from "@/utils/shareUrl";

export default function NewPaymentForm({
  organization,
}: {
  organization: OrganizationExpanded;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { withOfflineCheck } = useOffline();
  const pickOption = useOptionPicker();

  const [payee, setPayee] = useState<Payee | null>(null);
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [classification, setClassification] =
    useState<PaymentClassification>("general_services");
  const [payoutDraft, setPayoutDraft] =
    useState<PayoutMethodDraft>(EMPTY_PAYOUT_METHOD);
  const [changingPayout, setChangingPayout] = useState(false);
  const { files, pick: pickFiles, remove: removeFile } = usePaymentFiles();
  const [submitting, setSubmitting] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [review, setReview] = useState<TransferReviewDetails | null>(null);

  const payeeId = useRef<string | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      const pending = consumePendingPayee();
      if (pending === undefined) return;
      // One person's bank account must never follow on to the next.
      if (pending?.id !== payeeId.current) {
        setPayoutDraft(EMPTY_PAYOUT_METHOD);
        setChangingPayout(false);
      }
      payeeId.current = pending?.id;
      setPayee(pending);
    }, []),
  );

  const openPayees = () =>
    router.push({
      pathname: "/(events)/[id]/payments/select-payee",
      params: { id: organization.id, selected: payee?.id },
    });

  const amountCents = parseAmountCents(amount);
  const overLimit =
    amountCents !== null && amountCents > PAYMENT_API_LIMIT_CENTS;

  // Only a managed recipient's payout details are ours to enter, and only when
  // there are none yet or someone wants to replace them.
  const savedPayout = payee?.managed ? payee.payout_method : null;
  const enteringPayout = !!payee?.managed && (!savedPayout || changingPayout);
  const payoutValues =
    (payoutDraft.type && payoutDraft.values[payoutDraft.type]) || {};

  const blockingReason = ((): string | null => {
    if (organization.financially_frozen)
      return "This organization is frozen, so it can't send payments.";
    if (!payee) return "Choose who you're paying.";
    if (amount.trim() && amountCents === null) return AMOUNT_FORMAT_HINT;
    if (amountCents === null || amountCents <= 0)
      return "Enter an amount greater than 0.";
    if (amountCents > organization.balance_cents)
      return `This exceeds your available balance of ${renderMoney(organization.balance_cents)}.`;
    if (overLimit)
      return `Payments over ${renderMoney(PAYMENT_API_LIMIT_CENTS)} have to be sent on the website.`;
    if (!purpose.trim()) return "Describe what this payment is for.";
    if (enteringPayout) {
      const error = payoutMethodError(payoutDraft.type, payoutValues);
      if (error) return error;
    }
    if (files.length === 0) return "Attach a receipt or invoice.";
    return null;
  })();

  const submit = withOfflineCheck(async () => {
    if (blockingReason || !payee || amountCents === null) return;
    setSubmitting(true);
    try {
      const payment = await submitPayment(hcb, {
        organizationId: organization.id,
        payeeId: payee.id,
        amountCents,
        purpose: purpose.trim(),
        classification,
        files,
        payoutMethod:
          enteringPayout && payoutDraft.type
            ? { type: payoutDraft.type, values: payoutValues }
            : undefined,
      });
      void mutate(paymentKey(payment.id), payment, { revalidate: false });
      void invalidatePayments(mutate, organization.id);
      toast.show({ type: "success", title: "Payment submitted" });
      router.replace({
        pathname: "/(events)/[id]/payments/[paymentId]",
        params: { id: organization.id, paymentId: payment.id },
      });
    } catch (error) {
      console.error("Payment failed", error, {
        context: { organizationId: organization.id, action: "payment" },
      });
      if (error instanceof PaymentUnconfirmedError) {
        setUnconfirmed(true);
        void invalidatePayments(mutate, organization.id);
        showAlert(
          "We couldn't confirm your payment",
          "It may have gone through. Check your payments before sending it again, so you don't pay twice.",
          [
            {
              text: "Check payments",
              onPress: () => router.back(),
            },
          ],
        );
      } else {
        showAlert("Payment not sent", await parseApiError(error));
      }
      setSubmitting(false);
    }
  });

  const openReview = withOfflineCheck(() => {
    if (blockingReason || !payee || amountCents === null) return;
    const params =
      enteringPayout && payoutDraft.type
        ? payoutMethodParams(payoutDraft.type, payoutValues)
        : null;
    setReview({
      title: "Review payment",
      amount: reviewAmount(amountCents),
      recipient: payee.name,
      accountNumber: params?.account_number,
      rows: [
        { label: "Recipient email", value: payee.email },
        {
          label: "Payout method",
          value:
            payoutDraft.type && params
              ? PAYOUT_METHOD_LABELS[payoutDraft.type]
              : savedPayout
                ? [PAYOUT_METHOD_LABELS[savedPayout.type], savedPayout.summary]
                    .filter(Boolean)
                    .join(", ")
                : "Chosen by the recipient",
        },
        {
          label: "Account holder",
          value: params?.account_holder ?? params?.recipient_name,
        },
        {
          label: "Country",
          value: WIRE_COUNTRIES.find(
            ({ code }) => code === params?.recipient_country,
          )?.name,
        },
        { label: "Routing number", value: params?.routing_number },
        { label: "BIC / SWIFT code", value: params?.bic_code },
        { label: "Paid out in", value: params?.currency },
        {
          label: "Mailed to",
          value:
            params?.type === "check"
              ? [
                  params.address_line1,
                  params.address_line2,
                  params.address_city,
                  `${params.address_state} ${params.address_postal_code}`,
                ]
                  .filter(Boolean)
                  .join(", ")
              : undefined,
        },
        { label: "From", value: organization.name },
        { label: "For", value: purpose.trim() },
        {
          label: "Attached",
          value: `${files.length} ${files.length === 1 ? "file" : "files"}`,
        },
      ],
      note: payee.managed
        ? "HCB reviews payments before they're sent."
        : "HCB will ask the recipient for anything it still needs, then review the payment before it's sent.",
      confirmLabel: "Send payment",
    });
  });

  return (
    <>
      <View style={{ gap: 24 }}>
        <FormSection title="Recipient">
          {payee ? (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Changes who you're paying"
              onPress={openPayees}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <PayeeAvatar payee={payee} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 16, fontWeight: "600" }}
                >
                  {payee.name}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ color: palette.muted, fontSize: 13 }}
                >
                  {payee.email}
                </Text>
              </View>
              {payee.managed ? (
                <Badge style={{ alignSelf: "center" }}>Managed</Badge>
              ) : null}
              <Ionicons
                name="chevron-forward"
                size={16}
                color={palette.muted}
              />
            </Pressable>
          ) : (
            <SelectField
              label="Who are you paying?"
              placeholder="Choose a recipient"
              onPress={openPayees}
            />
          )}
        </FormSection>

        <FormSection title="Payment details">
          <ReadOnlyField
            label="From"
            value={organization.name}
            secondary={renderMoney(organization.balance_cents)}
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
            description="The recipient sees this."
            value={purpose}
            onChangeText={setPurpose}
            placeholder="Shipment of potions"
          />
          <SelectField
            label="Type of payment"
            description="Decides which tax information the recipient needs to give."
            value={
              PAYMENT_CLASSIFICATIONS.find(
                ({ value }) => value === classification,
              )?.label
            }
            onPress={() =>
              pickOption(
                PAYMENT_CLASSIFICATIONS.map(({ label }) => label),
                (index) =>
                  setClassification(PAYMENT_CLASSIFICATIONS[index].value),
              )
            }
          />
        </FormSection>

        {overLimit ? (
          <View style={{ gap: 10 }}>
            <NoticeCallout
              title="Send this one on the website"
              color={palette.warning}
              icon="alert-circle-outline"
            >
              {`The app can send up to ${renderMoney(PAYMENT_API_LIMIT_CENTS)} at a time. HCB asks you to confirm it's you for anything larger.`}
            </NoticeCallout>
            <Button
              variant="secondary"
              onPress={() =>
                openOnWebsite(
                  shareUrl.newPayment(organization.slug, {
                    payeeId: payee?.id,
                    amountCents: amountCents ?? undefined,
                    purpose: purpose.trim(),
                  }),
                )
              }
            >
              Continue on the website
            </Button>
          </View>
        ) : null}

        {payee?.managed ? (
          <FormSection title="Payout method">
            {savedPayout ? (
              <ReadOnlyField
                label="Saved details"
                value={PAYOUT_METHOD_LABELS[savedPayout.type]}
                secondary={savedPayout.summary ?? undefined}
              />
            ) : null}
            {enteringPayout ? (
              <PayoutMethodFields
                organizationId={organization.id}
                draft={payoutDraft}
                onChange={setPayoutDraft}
              />
            ) : null}
            {savedPayout ? (
              <Button
                variant="secondary"
                onPress={() => setChangingPayout((value) => !value)}
              >
                {changingPayout ? "Keep the saved details" : "Change"}
              </Button>
            ) : null}
            {savedPayout && changingPayout ? (
              <Text style={{ color: palette.muted, fontSize: 13 }}>
                New details replace the saved ones, and are used for other
                payments waiting to go to this recipient.
              </Text>
            ) : null}
          </FormSection>
        ) : payee ? (
          <NoticeCallout title="The recipient chooses how they're paid">
            {`HCB will email ${payee.email} if it still needs their payout method or tax information.`}
          </NoticeCallout>
        ) : null}

        <FormSection>
          <AttachField
            label="Receipts or invoices"
            description="At least one is required."
            onPress={pickFiles}
            onClear={() => {}}
          />
          {files.map((file) => (
            <View
              key={file.uri}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                backgroundColor: themeColors.background,
                borderRadius: radii.md,
                borderWidth: 1,
                borderColor: cardBorderColor(isDark),
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Ionicons
                name="document-outline"
                size={18}
                color={palette.muted}
              />
              <Text numberOfLines={1} style={{ fontSize: 14, flex: 1 }}>
                {file.name}
              </Text>
              <Pressable
                onPress={() => removeFile(file.uri)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${file.name}`}
              >
                <Ionicons name="close-circle" size={20} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </FormSection>

        <TransferSubmitButton
          loading={submitting}
          disabled={!!blockingReason || unconfirmed}
          icon="view-forward"
          onPress={openReview}
        >
          Review payment
        </TransferSubmitButton>

        <FooterNote>
          {unconfirmed
            ? "Check your payments before sending this again."
            : payee || amount || purpose
              ? (blockingReason ?? "You'll check everything before it's sent.")
              : "You'll check everything before it's sent."}
        </FooterNote>
      </View>

      <TransferReview
        review={review}
        onCancel={() => setReview(null)}
        onConfirm={() => {
          setReview(null);
          submit();
        }}
      />
    </>
  );
}
