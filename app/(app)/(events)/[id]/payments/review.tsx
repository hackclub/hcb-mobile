import { router, Stack, useLocalSearchParams } from "expo-router";
import { usePreventRemove, useTheme } from "expo-router/react-navigation";
import { useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import ErrorHandoff from "@/components/ErrorHandoff";
import { FooterNote } from "@/components/organizations/transfer/TransferFormUI";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { getPaymentReview, setPaymentReview } from "@/lib/paymentReviewStore";
import {
  invalidatePayments,
  paymentKey,
  PaymentUnconfirmedError,
  submitPayment,
} from "@/lib/payments";
import { payoutMethodParams } from "@/lib/payoutMethods";
import { toast } from "@/lib/toast";
import Payment, {
  PAYMENT_CLASSIFICATIONS,
  PAYOUT_METHOD_LABELS,
} from "@/lib/types/Payment";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { WIRE_COUNTRIES } from "@/lib/wireCountryFields";
import { renderMoney } from "@/utils/format";

/** Everything about a payment, to check before it's sent from here. */
export default function ReviewPaymentPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { withOfflineCheck } = useOffline();

  const [review] = useState(getPaymentReview);
  const [submitting, setSubmitting] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(!!review?.unconfirmed);
  const [sent, setSent] = useState<Payment | null>(null);

  // State updates too late to stop the second tap of a double tap.
  const started = useRef(false);

  // Going back to the form mid-request would let them send the payment twice.
  usePreventRemove(submitting && !sent, () => {});

  useEffect(() => {
    if (!sent) return;
    // Take the form's place too, so back goes to the payments list.
    router.dismiss();
    router.replace({
      pathname: "/(events)/[id]/payments/[paymentId]",
      params: { id, paymentId: sent.id },
    });
  }, [sent, id]);

  if (!review) {
    return (
      <ErrorHandoff
        title="Nothing to review"
        message="Fill in the payment again to review it."
      />
    );
  }

  const { payment, recipient, organizationName } = review;

  const send = withOfflineCheck(async () => {
    if (started.current) return;
    started.current = true;
    setSubmitting(true);
    try {
      const created = await submitPayment(hcb, payment);
      void mutate(paymentKey(created.id), created, { revalidate: false });
      void invalidatePayments(mutate, id);
      toast.show({ type: "success", title: "Payment submitted" });
      setSent(created);
      return;
    } catch (error) {
      console.error("Payment failed", error, {
        context: { organizationId: id, action: "payment" },
      });
      if (error instanceof PaymentUnconfirmedError) {
        setPaymentReview({ ...review, unconfirmed: true });
        setUnconfirmed(true);
        void invalidatePayments(mutate, id);
        showAlert(
          "We couldn't confirm your payment",
          "It may have gone through. Check your payments before sending it again, so you don't pay twice.",
          [{ text: "Check payments", onPress: checkPayments }],
        );
      } else {
        showAlert("Payment not sent", await parseApiError(error));
        started.current = false;
      }
    }
    setSubmitting(false);
  });

  const checkPayments = () =>
    router.dismissTo({
      pathname: "/(events)/[id]/transfers",
      params: { id },
    });

  const entered = payment.payoutMethod;
  const params = entered
    ? payoutMethodParams(entered.type, entered.values)
    : null;
  const saved = recipient.managed ? recipient.payout_method : null;

  const rows = (values: [label: string, value?: string | null][]) =>
    values.flatMap(([label, value]) => (value ? [{ label, value }] : []));

  return (
    <>
      {/* usePreventRemove alone lets a swipe show the form before undoing it. */}
      <Stack.Screen options={{ gestureEnabled: !submitting }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: themeColors.background }}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24 + headerInset,
          paddingBottom: bottom + 24,
        }}
      >
        <TransactionTitle>
          {renderMoney(payment.amountCents)} <Muted>payment to</Muted>
          {"\n"}
          {recipient.name}
        </TransactionTitle>

        <TransactionDetails
          details={rows([
            ["From", organizationName],
            ["For", payment.purpose],
            [
              "Type",
              PAYMENT_CLASSIFICATIONS.find(
                ({ value }) => value === payment.classification,
              )?.label,
            ],
            [
              payment.files.length === 1 ? "Attachment" : "Attachments",
              payment.files.length <= 3
                ? payment.files.map(({ name }) => name).join("\n")
                : `${payment.files.length} files`,
            ],
          ])}
        />

        <TransactionDetails
          title="Recipient"
          details={rows([
            ["Name", recipient.name],
            ["Email", recipient.email],
          ])}
        />

        <TransactionDetails
          title="Payout"
          details={rows([
            [
              "Method",
              entered
                ? PAYOUT_METHOD_LABELS[entered.type]
                : saved
                  ? [PAYOUT_METHOD_LABELS[saved.type], saved.summary]
                      .filter(Boolean)
                      .join("\n")
                  : "Chosen by the recipient",
            ],
            [
              "Account holder",
              params?.account_holder ?? params?.recipient_name,
            ],
            ["Bank", params?.bank_name],
            [
              "Account",
              params?.account_number &&
                `Ending in ${params.account_number.replace(/\s/g, "").slice(-4)}`,
            ],
            ["Routing number", params?.routing_number],
            ["BIC / SWIFT code", params?.bic_code],
            ["Paid out in", params?.currency],
            [
              entered?.type === "check" ? "Mailed to" : "Address",
              params?.address_line1 &&
                [
                  params.address_line1,
                  params.address_line2,
                  [
                    params.address_city,
                    params.address_state,
                    params.address_postal_code,
                  ]
                    .filter(Boolean)
                    .join(" "),
                ]
                  .filter(Boolean)
                  .join("\n"),
            ],
            [
              "Country",
              WIRE_COUNTRIES.find(
                ({ code }) => code === params?.recipient_country,
              )?.name,
            ],
          ])}
        />

        <View style={{ gap: 12 }}>
          {unconfirmed ? (
            <Button onPress={checkPayments}>Check payments</Button>
          ) : (
            <Button onPress={send} loading={submitting}>
              Send payment
            </Button>
          )}
          <FooterNote>
            {unconfirmed
              ? "This payment may have gone through. Check before sending it again."
              : recipient.managed
                ? "HCB reviews payments before they're sent."
                : "HCB will ask the recipient for anything it still needs, then review the payment before it's sent."}
          </FooterNote>
        </View>
      </ScrollView>
    </>
  );
}
