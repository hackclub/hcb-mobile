import { router } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ActivityIndicator, TouchableHighlight, View } from "react-native";

import RecentTransactionsSkeleton from "@/components/organizations/RecentTransactionsSkeleton";
import TransactionComponent from "@/components/transaction/Transaction";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import SectionTitle from "@/components/ui/SectionTitle";
import { getTransactionTitle } from "@/lib/transactionTitle";
import ICard from "@/lib/types/Card";
import Transaction from "@/lib/types/Transaction";

interface CardTransactionsProps {
  transactions: Transaction[];
  transactionsLoading: boolean;
  transactionError: string | null;
  isLoadingMore: boolean;
  card: ICard;
  _card: ICard;
}

export default function CardTransactions({
  transactions,
  transactionsLoading,
  transactionError,
  isLoadingMore,
  card,
  _card,
}: CardTransactionsProps) {
  const { colors: themeColors } = useTheme();

  if (transactionError) {
    return (
      <Card>
        <EmptyMessage
          ionicon="alert-circle-outline"
          title="Couldn't load transactions"
          message={transactionError}
        />
      </Card>
    );
  }

  if (transactionsLoading) {
    return <RecentTransactionsSkeleton />;
  }

  if (transactions.length === 0) {
    return (
      <Card>
        <EmptyMessage
          icon="payment-docs"
          title="No transactions yet"
          message="They'll show up here once this card is used."
        />
      </Card>
    );
  }

  return (
    <>
      <SectionTitle>Transactions</SectionTitle>
      <Card>
        {transactions.map((transaction, index) => (
          <TouchableHighlight
            accessibilityRole="button"
            key={transaction.id}
            underlayColor={themeColors.background}
            activeOpacity={0.7}
            // Covers the gap Android leaves between rows.
            style={{ marginTop: index === 0 ? 0 : -1 }}
            onPress={() => {
              router.push({
                pathname: "/cards/transactions/[transactionId]",
                params: {
                  id: card?.organization?.id || _card?.organization?.id,
                  transaction: JSON.stringify(transaction),
                  transactionId: transaction.id,
                  title: getTransactionTitle(transaction),
                },
              });
            }}
          >
            <TransactionComponent
              transaction={transaction}
              showMerchantIcon
              showDate
              top={index === 0}
              hideAvatar
              orgId={card?.organization?.id || _card?.organization?.id || ""}
            />
          </TouchableHighlight>
        ))}
      </Card>

      {isLoadingMore && (
        <View style={{ padding: 20, alignItems: "center" }}>
          <ActivityIndicator />
        </View>
      )}
    </>
  );
}
