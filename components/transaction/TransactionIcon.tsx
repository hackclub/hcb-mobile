import { faPaypal } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-native-fontawesome";
import Icon from "@thedev132/hackclub-icons-rn";
import { PropsWithChildren } from "react";
import { View } from "react-native";

import WiseIcon from "@/components/icons/WiseIcon";
import UserAvatar from "@/components/UserAvatar";
import {
  TransactionCardCharge,
  TransactionType,
  TransactionWithoutId,
} from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, readableTextColor } from "@/styles/theme";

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

export const TRANSACTION_ICON_SIZE = 32;

export function TransactionIconCircle({ children }: PropsWithChildren) {
  return (
    <View
      style={{
        width: TRANSACTION_ICON_SIZE,
        height: TRANSACTION_ICON_SIZE,
        borderRadius: TRANSACTION_ICON_SIZE / 2,
        backgroundColor: fillColor(useIsDark()),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </View>
  );
}

export default function TransactionIcon({
  transaction,
  hideAvatar,
  hideIcon,
}: {
  transaction: TransactionWithoutId;
  hideAvatar?: boolean;
  hideIcon?: boolean;
}) {
  const isDark = useIsDark();
  if (hideIcon) return null;

  const iconName = transactionIconName(transaction);
  const iconColor =
    transaction.appearance === "hackathon_grant"
      ? palette.black
      : readableTextColor(palette.muted, isDark);

  if (!hideAvatar && transaction.code === TransactionType.StripeCard) {
    return (
      <UserAvatar
        user={(transaction as TransactionCardCharge).card_charge.card.user}
        size={TRANSACTION_ICON_SIZE}
      />
    );
  }

  return (
    <TransactionIconCircle>
      {iconName === "paypal" ? (
        <FontAwesomeIcon color={iconColor} icon={faPaypal} size={16} />
      ) : iconName === "wise" ? (
        <WiseIcon color={iconColor} size={18} />
      ) : (
        <Icon
          glyph={iconName as React.ComponentProps<typeof Icon>["glyph"]}
          color={iconColor}
          size={22}
        />
      )}
    </TransactionIconCircle>
  );
}
