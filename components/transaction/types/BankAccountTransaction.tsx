import { View } from "react-native";

import { TransactionViewProps } from "./TransactionViewProps";

import { Text } from "@/components/Text";
import ReceiptList from "@/components/transaction/ReceiptList";
import TransactionDetails, {
  descriptionDetail,
} from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import { palette } from "@/styles/theme";
import { renderDate, renderMoney } from "@/utils/format";

export default function BankAccountTransaction({
  transaction,
  navigation: _navigation,
  ...props
}: TransactionViewProps) {
  const isDebit = transaction.amount_cents < 0;
  const amount = renderMoney(Math.abs(transaction.amount_cents));

  return (
    <View>
      <TransactionTitle>
        {isDebit ? (
          `-${amount}`
        ) : (
          <Text style={{ color: palette.success, fontSize: 28 }}>
            +{amount}
          </Text>
        )}{" "}
        <Muted>{isDebit ? "debit" : "deposit"}</Muted>
      </TransactionTitle>
      <TransactionDetails
        details={[
          descriptionDetail(props.orgId, transaction),
          { label: "Transaction date", value: renderDate(transaction.date) },
        ]}
      />
      <ReceiptList transaction={transaction} />
    </View>
  );
}
