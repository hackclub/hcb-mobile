import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import { TransactionViewProps } from "./TransactionViewProps";

import Badge from "@/components/Badge";
import TransactionDetails, {
  descriptionDetail,
} from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import UserMention from "@/components/UserMention";
import { TransactionCheckDeposit } from "@/lib/types/Transaction";
import { radii } from "@/styles/theme";
import { renderMoney, statusColor } from "@/utils/format";

export default function CheckDepositTransaction(
  props: TransactionViewProps<TransactionCheckDeposit>,
) {
  const { colors: themeColors } = useTheme();

  return (
    <View>
      <TransactionTitle
        badge={
          <Badge color={statusColor(props.transaction.check_deposit.status)}>
            {props.transaction.check_deposit.status}
          </Badge>
        }
      >
        Check deposit <Muted>of</Muted>{" "}
        {renderMoney(props.transaction.amount_cents)}
      </TransactionTitle>

      <View style={{ flex: 1 }}>
        <Image
          source={{ uri: props.transaction.check_deposit.front_url }}
          style={{
            width: "100%",
            height: 150,
            borderRadius: radii.lg,
            marginBottom: 30,
            backgroundColor: themeColors.card,
          }}
          contentFit="cover"
        />
        <Image
          source={{ uri: props.transaction.check_deposit.back_url }}
          style={{
            width: "100%",
            height: 150,
            borderRadius: radii.lg,
            marginBottom: 30,
            backgroundColor: themeColors.card,
          }}
          contentFit="cover"
        />
      </View>

      <TransactionDetails
        details={[
          descriptionDetail(props.orgId, props.transaction),
          {
            label: "Deposited by",
            value: (
              <UserMention user={props.transaction.check_deposit.submitter} />
            ),
          },
        ]}
      />
    </View>
  );
}
