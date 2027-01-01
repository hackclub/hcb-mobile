import { format } from "date-fns";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import ErrorHandoff from "@/components/ErrorHandoff";
import LoadFailed from "@/components/LoadFailed";
import { NoticeCallout } from "@/components/organizations/transfer/TransferFormUI";
import { ShareHeaderButton } from "@/components/ShareHeaderButton";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import {
  parseApiError,
  showAlert,
  showDestructiveAlert,
} from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { invalidatePayments, paymentKey } from "@/lib/payments";
import { OrgPolicy } from "@/lib/policies/OrgPolicy";
import { toast } from "@/lib/toast";
import { OrganizationExpanded } from "@/lib/types/Organization";
import Payment, {
  PAYMENT_API_LIMIT_CENTS,
  PAYMENT_CLASSIFICATIONS,
  paymentStatusBadge,
  PAYOUT_METHOD_LABELS,
  recipientDaysLeft,
} from "@/lib/types/Payment";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import { openOnWebsite } from "@/utils/handoff";
import { shareUrl } from "@/utils/shareUrl";

const formatTime = (date: string) =>
  format(new Date(date), "MMM d, yyyy 'at' h:mm a");

export default function PaymentPage() {
  const { id, paymentId } = useLocalSearchParams<{
    id: string;
    paymentId: string;
  }>();
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { isOnline, withOfflineCheck } = useOffline();

  const {
    data: payment,
    error,
    mutate: mutatePayment,
  } = useOfflineSWR<Payment>(paymentKey(paymentId));
  const { data: organization } = useOfflineSWR<OrganizationExpanded>(
    `organizations/${id}`,
  );
  const { data: user } = useOfflineSWR<User>("user");
  const [busy, setBusy] = useState<"cancel" | "retry" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // The recipient's name can change in the sheet this screen opens.
  const hasFocused = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocused.current) void mutatePayment()?.catch(() => {});
      hasFocused.current = true;
    }, [mutatePayment]),
  );

  const header = (
    <Stack.Screen
      options={{
        title: "Payment",
        headerRight: () => (
          <ShareHeaderButton url={shareUrl.payment(paymentId)} />
        ),
      }}
    />
  );

  if (!payment) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          backgroundColor: themeColors.background,
        }}
      >
        {header}
        {!isOnline ? (
          <LoadFailed what="this payment" onRetry={() => mutatePayment()} />
        ) : error ? (
          <ErrorHandoff
            message="We couldn't load this payment."
            onRetry={() => mutatePayment()}
            websiteUrl={shareUrl.payment(paymentId)}
          />
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  const { payee, creator, latest_attempt: attempt } = payment;
  const badge = paymentStatusBadge(payment);
  const canManage =
    !!organization &&
    new OrgPolicy(user ?? null, organization).createTransfer();
  const waiting = payment.status === "pending_legal_entity";
  const recipientName = payee?.name ?? "the recipient";

  const act = (action: "cancel" | "retry") =>
    withOfflineCheck(async () => {
      setBusy(action);
      try {
        await hcb.post(`payments/${payment.id}/${action}`);
        toast.show({
          type: "success",
          title:
            action === "cancel" ? "Payment canceled" : "Payment sent again",
        });
      } catch (err) {
        showAlert(
          action === "cancel"
            ? "Couldn't cancel payment"
            : "Couldn't retry payment",
          await parseApiError(
            err,
            "We don't know if that worked. Check the payment's status before trying again.",
          ),
        );
      } finally {
        // Also after a failure, which can come from the payment having moved on.
        await Promise.allSettled([
          mutatePayment(),
          invalidatePayments(mutate, id),
        ]);
        setBusy(null);
      }
    })();

  const overLimit = payment.amount_cents > PAYMENT_API_LIMIT_CENTS;
  const retry = () =>
    showAlert(
      "Send this payment again?",
      `${renderMoney(payment.amount_cents)} will be sent to ${recipientName} with their current payout details.`,
      [
        { text: "Not now", style: "cancel" },
        { text: "Send again", onPress: () => act("retry") },
      ],
    );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 24 + headerInset,
        paddingBottom: 40,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            try {
              await mutatePayment();
            } catch {
              // Keeps showing what it had. The fetcher has reported it.
            } finally {
              setRefreshing(false);
            }
          }}
        />
      }
    >
      {header}
      <TransactionTitle
        badge={<Badge color={badge.color}>{badge.label}</Badge>}
      >
        {renderMoney(payment.amount_cents)} <Muted>payment to</Muted>
        {"\n"}
        {payee?.name ?? "Recipient"}
      </TransactionTitle>

      {waiting && !payment.retryable ? (
        <View style={{ marginBottom: 20 }}>
          <NoticeCallout
            title={`Waiting on ${recipientName}`}
            icon="time-outline"
          >
            {payee?.managed
              ? `HCB needs more information about ${recipientName} before it can send this. See the payment on the website for what's missing. `
              : "HCB has emailed them for their payout method or tax information. "}
            {`The payment will be canceled if it's still waiting in ${daysText(recipientDaysLeft(payment))}.`}
          </NoticeCallout>
        </View>
      ) : null}

      {payment.retryable ? (
        <View style={{ marginBottom: 20 }}>
          <NoticeCallout
            title={badge.label}
            color={badge.color}
            icon="alert-circle-outline"
          >
            {`The last transfer to ${recipientName} didn't go through. ${
              payee?.managed
                ? "If their payout details were wrong, fix them on the website before you send it again."
                : "They may need to fix their payout method before you send it again."
            }`}
          </NoticeCallout>
        </View>
      ) : null}

      <TransactionDetails
        details={[
          { label: "For", value: payment.purpose },
          {
            label: "Type",
            value:
              PAYMENT_CLASSIFICATIONS.find(
                ({ value }) => value === payment.classification,
              )?.label ?? payment.classification,
          },
          ...(payment.payout_method
            ? [
                {
                  label: "Payout method",
                  value: [
                    PAYOUT_METHOD_LABELS[payment.payout_method.type],
                    payment.payout_method.summary,
                  ]
                    .filter(Boolean)
                    .join("\n"),
                },
              ]
            : []),
          ...(attempt?.transaction_id
            ? [
                {
                  label: "Transaction",
                  value: attempt.status_text,
                  onPress: () =>
                    router.push({
                      pathname: "/(events)/[id]/transactions/[transactionId]",
                      params: { id, transactionId: attempt.transaction_id! },
                    }),
                },
              ]
            : []),
        ]}
      />

      {payee ? (
        <TransactionDetails
          title="Recipient"
          details={[
            {
              label: "Name",
              value: payee.name,
              ...(canManage &&
                !payee.archived_at && {
                  onPress: () =>
                    router.push({
                      pathname: "/(events)/[id]/payments/select-payee",
                      params: { id, edit: JSON.stringify(payee) },
                    }),
                }),
            },
            { label: "Email", value: payee.email },
          ]}
        />
      ) : null}

      <TransactionDetails
        title="History"
        details={[
          {
            label: "Created",
            value: `${formatTime(payment.created_at)}${creator ? `\nby ${creator.name}` : ""}`,
          },
          ...(
            [
              ["Under review", payment.under_review_at],
              ["Sent", payment.sent_at],
              ["Transfer failed", attempt?.failed_at],
              ["Successful", payment.successful_at],
              ["Rejected", payment.rejected_at],
            ] as const
          ).flatMap(([label, date]) =>
            date ? [{ label, value: formatTime(date) }] : [],
          ),
        ]}
      />

      <View style={{ gap: 10 }}>
        {canManage && payment.retryable && !organization?.financially_frozen ? (
          <Button
            loading={busy === "retry"}
            disabled={busy === "cancel"}
            onPress={
              overLimit
                ? () => openOnWebsite(shareUrl.payment(payment.id))
                : retry
            }
          >
            {overLimit ? "Retry on the website" : "Send again"}
          </Button>
        ) : null}
        {canManage && payment.cancelable ? (
          <Button
            variant="secondary"
            color={palette.red}
            loading={busy === "cancel"}
            disabled={busy === "retry"}
            onPress={() =>
              showDestructiveAlert(
                "Cancel this payment?",
                `${recipientName} won't be paid ${renderMoney(payment.amount_cents)}. This can't be undone.`,
                "Cancel payment",
                () => act("cancel"),
                undefined,
                "Keep payment",
              )
            }
          >
            Cancel payment
          </Button>
        ) : null}
      </View>
    </ScrollView>
  );
}

function daysText(days: number) {
  return days === 1 ? "1 day" : `${days} days`;
}
