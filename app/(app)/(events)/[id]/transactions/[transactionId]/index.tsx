import { ObserveInteractiveMarker } from "expo-observe";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";
import { match, P } from "ts-pattern";

import AdminTools from "@/components/AdminTools";
import ErrorHandoff from "@/components/ErrorHandoff";
import { ShareHeaderButton } from "@/components/ShareHeaderButton";
import TagChip from "@/components/tags/TagChip";
import { Text } from "@/components/Text";
import Comment from "@/components/transaction/Comment";
import CommentField from "@/components/transaction/comment/CommentField";
import TransactionSkeleton from "@/components/transaction/TransactionSkeleton";
import AchTransferTransaction from "@/components/transaction/types/AchTransferTransaction";
import BankAccountTransaction from "@/components/transaction/types/BankAccountTransaction";
import BankFeeTransaction from "@/components/transaction/types/BankFeeTransaction";
import CardChargeTransaction from "@/components/transaction/types/CardChargeTransaction";
import CheckDepositTransaction from "@/components/transaction/types/CheckDepositTransaction";
import CheckTransaction from "@/components/transaction/types/CheckTransaction";
import DonationTransaction from "@/components/transaction/types/DonationTransaction";
import ExpensePayoutTransaction from "@/components/transaction/types/ExpensePayoutTransaction";
import InvoiceTransaction from "@/components/transaction/types/InvoiceTransaction";
import TransferTransaction from "@/components/transaction/types/TransferTransaction";
import WiseTransaction from "@/components/transaction/types/WiseTransaction";
import SectionTitle from "@/components/ui/SectionTitle";
import { TransactionPolicy } from "@/lib/policies";
import { invalidateReceiptCaches } from "@/lib/receipts";
import IComment from "@/lib/types/Comment";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import Transaction, { TransactionType } from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";
import { shareUrl } from "@/utils/shareUrl";

export default function TransactionPage({
  data,
}: {
  data: {
    transactionId: string;
    orgId?: string;
    transaction?: Transaction | string;
  };
}) {
  const navigation = useNavigation();
  const t = useLocalSearchParams<{
    transactionId: string;
    orgId?: string;
    transaction?: string;
  }>();

  const {
    transactionId,
    orgId: _orgId,
    transaction: _transactionParam,
  } = { ...t, ...data };

  const _transaction: Transaction | undefined = _transactionParam
    ? typeof _transactionParam === "string"
      ? JSON.parse(_transactionParam)
      : _transactionParam
    : undefined;

  const orgId = _orgId as string | undefined;

  const [refreshing, setRefreshing] = useState(false);
  const { isOnline } = useOffline();
  const { mutate } = useSWRConfig();
  // filter in case of deeplink with #commentId
  const txnId = transactionId.split("#")[0];

  const {
    data: transaction,
    error: transactionError,
    isLoading,
    mutate: mutateTransaction,
  } = useOfflineSWR<Transaction & { organization?: Organization }>(
    orgId
      ? `organizations/${orgId}/transactions/${txnId}`
      : `transactions/${txnId}`,
    { fallbackData: _transaction },
  );
  const {
    data: comments,
    error: commentsError,
    isLoading: commentsLoading,
  } = useOfflineSWR<IComment[]>(
    `organizations/${transaction?.organization?.id || orgId}/transactions/${txnId}/comments`,
  );
  const { data: organization } = useOfflineSWR<OrganizationExpanded>(
    `organizations/${orgId || transaction?.organization?.id}`,
  );
  const { data: user } = useOfflineSWR<User>(`user`);
  const canComment = useMemo(() => {
    if (!transaction || !organization) return false;
    return new TransactionPolicy(
      user ?? null,
      transaction,
      organization,
    ).show();
  }, [transaction, organization, user]);
  const { bottom: tabBarHeight } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const { colors: themeColors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  // iOS only brings the text itself into view, which can leave the Send button
  // behind the keyboard. The comment box is the last thing on the page.
  const showCommentField = useCallback(
    () => scrollRef.current?.scrollToEnd(),
    [],
  );

  useEffect(() => {
    if (transaction) {
      navigation.setOptions({
        title: transaction.memo,
        headerRight: () => (
          <ShareHeaderButton url={shareUrl.transaction(transaction.id)} />
        ),
      });
    }
  }, [transaction, navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const scopeOrgId = transaction?.organization?.id || orgId;
      await Promise.all([
        // All three of these previously used the *global* `mutate` imported from
        // "swr", which is bound to SWR's built-in default cache — not the
        // persistent provider this app installs — so they were silent no-ops.
        mutate(`organizations/${scopeOrgId}/transactions/${txnId}`, undefined, {
          revalidate: true,
        }),
        mutate(
          `organizations/${scopeOrgId}/transactions/${txnId}/comments`,
          undefined,
          { revalidate: true },
        ),
        // Was `mutate(key, { revalidate: true })` — that object landed in the
        // `data` position and would have been written into the cache entry,
        // leaving ReceiptList to call `.map()` on it.
        mutate(
          `organizations/${scopeOrgId}/transactions/${txnId}/receipts`,
          undefined,
          { revalidate: true },
        ),
        // Covers the paginated `$inf$…` list keys too, which an anchored
        // startsWith predicate misses.
        invalidateReceiptCaches(mutate, {
          orgId: scopeOrgId,
          transactionId: txnId,
        }),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  if (transactionError && !transaction) {
    return (
      <ErrorHandoff
        message="We couldn't load this transaction."
        onRetry={() => mutateTransaction()}
        websiteUrl={shareUrl.transaction(txnId)}
      />
    );
  }

  if (!transaction || isLoading) {
    return <TransactionSkeleton />;
  }

  const currentOrgId = orgId || transaction?.organization?.id;
  if (!currentOrgId) {
    return <TransactionSkeleton />;
  }

  const transactionViewProps = { orgId: currentOrgId };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      // Without this, a short page is only as tall as its content and gets cut
      // off above the bottom of the screen.
      contentContainerStyle={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "position" : undefined}
    >
      <ObserveInteractiveMarker
        params={{ transactionType: transaction.code }}
      />
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: 20,
          paddingTop: 20 + headerInset,
          paddingBottom: tabBarHeight + 20,
        }}
        scrollIndicatorInsets={{ bottom: tabBarHeight - 20 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <AdminTools
          style={{ marginBottom: 20 }}
          onPress={() =>
            Linking.openURL(
              `https://hcb.hackclub.com/hcb/${transaction.id.slice(4)}`,
            )
          }
        >
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 6 }}
          >
            <Text style={{ color: palette.muted }}>HCB code:</Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: themeColors.text, flexShrink: 1 }}
            >
              {transaction._debug?.hcb_code || `HCB-${transaction.code}`}
            </Text>
          </View>
        </AdminTools>

        {match(transaction)
          .with({ card_charge: P.any }, (tx) => (
            <CardChargeTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ check: P.any }, (tx) => (
            <CheckTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ transfer: P.any }, (tx) => (
            <TransferTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ donation: P.any }, (tx) => (
            <DonationTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ ach_transfer: P.any }, (tx) => (
            <AchTransferTransaction
              transaction={tx}
              {...transactionViewProps}
            />
          ))
          .with({ wise_transfer: P.any }, (tx) => (
            <WiseTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ check_deposit: P.any }, (tx) => (
            <CheckDepositTransaction
              transaction={tx}
              {...transactionViewProps}
            />
          ))
          .with({ invoice: P.any }, (tx) => (
            <InvoiceTransaction transaction={tx} {...transactionViewProps} />
          ))
          .with({ expense_payout: P.any }, (tx) => (
            <ExpensePayoutTransaction
              transaction={tx}
              {...transactionViewProps}
            />
          ))
          .with({ code: TransactionType.BankFee }, (tx) => (
            <BankFeeTransaction transaction={tx} {...transactionViewProps} />
          ))
          .otherwise((tx) => (
            <BankAccountTransaction
              transaction={tx}
              {...transactionViewProps}
            />
          ))}

        {transaction.tags && transaction.tags.length > 0 && (
          <View style={{ marginBottom: 28 }}>
            <SectionTitle>Tags</SectionTitle>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {transaction.tags.map((tag) => (
                <TagChip key={tag.id} tag={tag} />
              ))}
            </View>
          </View>
        )}

        {((comments && comments.length > 0) || canComment) && (
          <View>
            <SectionTitle>Comments</SectionTitle>
            <View style={{ gap: 12 }}>
              {!comments &&
                !commentsLoading &&
                (commentsError || !isOnline) && (
                  <Text
                    style={{
                      color: palette.muted,
                      fontSize: 14,
                      paddingHorizontal: 4,
                    }}
                  >
                    {isOnline
                      ? "Couldn't load the comments. Pull down to try again."
                      : "Connect to the internet to see the comments."}
                  </Text>
                )}
              {comments?.map((comment) => (
                <Comment comment={comment} key={comment.id} />
              ))}
              {canComment && (
                <CommentField
                  orgId={currentOrgId}
                  transactionId={txnId}
                  onKeyboardShown={showCommentField}
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
