import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import humanizeString from "humanize-string";
import { View, StyleSheet } from "react-native";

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
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii } from "@/styles/theme";
import { renderMoney, statusColor } from "@/utils/format";

export default function CheckDepositTransaction(
  props: TransactionViewProps<TransactionCheckDeposit>,
) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { check_deposit } = props.transaction;

  return (
    <View>
      <TransactionTitle
        badge={
          <Badge color={statusColor(check_deposit.status)}>
            {humanizeString(check_deposit.status)}
          </Badge>
        }
      >
        Check deposit <Muted>of</Muted>{" "}
        {renderMoney(props.transaction.amount_cents)}
      </TransactionTitle>

      <View style={{ gap: 12, marginBottom: 24 }}>
        {[
          { side: "Front", url: check_deposit.front_url },
          { side: "Back", url: check_deposit.back_url },
        ].map(({ side, url }) => (
          <Image
            key={side}
            source={{ uri: url }}
            accessible
            accessibilityLabel={`${side} of the check`}
            style={{
              width: "100%",
              height: 150,
              borderRadius: radii.lg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: cardBorderColor(isDark),
              backgroundColor: themeColors.card,
            }}
            contentFit="cover"
          />
        ))}
      </View>

      <TransactionDetails
        details={[
          descriptionDetail(props.orgId, props.transaction),
          {
            label: "Deposited by",
            value: <UserMention user={check_deposit.submitter} />,
          },
        ]}
      />
    </View>
  );
}
