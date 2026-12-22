import { faPaypal } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-native-fontawesome";
import Icon from "@thedev132/hackclub-icons-rn";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";

import WiseIcon from "@/components/icons/WiseIcon";
import {
  TransactionCardCharge,
  TransactionType,
  TransactionWithoutId,
} from "@/lib/types/Transaction";
import { useMerchantIcon } from "@/lib/useMerchantIcon";

function transactionIconName({
  code,
  ...transaction
}: TransactionWithoutId): string {
  switch (code) {
    case TransactionType.Donation:
    case TransactionType.PartnerDonation:
      return "support";
    case TransactionType.Check:
    case TransactionType.IncreaseCheck:
      return "email";
    case TransactionType.CheckDeposit:
      return "briefcase";
    case TransactionType.Disbursement:
      if (transaction.memo.startsWith("Grant to")) {
        return "purse-fill";
      } else if (transaction.memo === "💰 Hackathon grant from Hack Club") {
        return "purse";
      }
      return transaction.amount_cents > 0 ? "door-enter" : "door-leave";
    case TransactionType.StripeCard:
    case TransactionType.StripeForceCapture:
      return transaction.amount_cents > 0 ? "view-reload" : "card";
    case TransactionType.BankFee:
      return "minus";
    case TransactionType.FeeRevenue:
      return "plus";
    case TransactionType.Invoice:
      return "briefcase";
    case TransactionType.ExpensePayout:
      return "attachment";
    case TransactionType.Wire:
      return "web";
    case TransactionType.Paypal:
      return "paypal";
    case TransactionType.Wise:
      return "wise";
    case TransactionType.AchTransfer:
      return "payment-transfer";
    default:
      return "payment-docs";
  }
}

export const TRANSACTION_ICON_SIZE = 24;

/** The merchant's logo if HCB has one, or else what kind of transaction it is. */
export default function TransactionIcon({
  transaction,
  color,
}: {
  transaction: TransactionWithoutId;
  color: string;
}) {
  const merchantIcon = useMerchantIcon(
    transaction.code === TransactionType.StripeCard
      ? (transaction as TransactionCardCharge).card_charge?.merchant?.network_id
      : undefined,
  );
  const iconName = transactionIconName(transaction);

  return (
    <View
      style={{
        width: TRANSACTION_ICON_SIZE,
        height: TRANSACTION_ICON_SIZE,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {merchantIcon ? (
        <SvgXml xml={merchantIcon} width={20} height={20} fill={color} />
      ) : iconName === "paypal" ? (
        <FontAwesomeIcon color={color} icon={faPaypal} size={18} />
      ) : iconName === "wise" ? (
        <WiseIcon color={color} size={20} />
      ) : (
        <Icon
          glyph={iconName as React.ComponentProps<typeof Icon>["glyph"]}
          color={color}
          size={TRANSACTION_ICON_SIZE + 2}
        />
      )}
    </View>
  );
}
