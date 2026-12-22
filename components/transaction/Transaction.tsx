import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "expo-router/react-navigation";
import { memo } from "react";
import { StyleSheet, View, ViewProps } from "react-native";
import { SvgXml } from "react-native-svg";
import { match } from "ts-pattern";

import Badge from "@/components/Badge";
import { Text } from "@/components/Text";
import TransactionIcon, {
  TRANSACTION_ICON_SIZE,
  TransactionIconCircle,
} from "@/components/transaction/TransactionIcon";
import {
  TransactionCardCharge,
  TransactionType,
  TransactionWithoutId,
} from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { useMerchantIcon } from "@/lib/useMerchantIcon";
import { palette, readableTextColor } from "@/styles/theme";
import { renderMoney, renderShortDate } from "@/utils/format";

const ROW_PADDING = 16;
const ICON_GAP = 12;

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingVertical: 11,
    paddingHorizontal: ROW_PADDING,
    flexDirection: "row",
    alignItems: "center",
    gap: ICON_GAP,
    overflow: "hidden",
  },
  // Drawn at the top of a row, not the bottom: rows overlap by a pixel, so the
  // next one would cover it.
  separator: {
    position: "absolute",
    top: 0,
    right: 0,
    left: ROW_PADDING + TRANSACTION_ICON_SIZE + ICON_GAP,
    height: StyleSheet.hairlineWidth,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 4,
  },
  // With large system text, the amount moves to its own line instead of
  // squeezing the name.
  largeTextRow: {
    flexWrap: "wrap",
    rowGap: 4,
  },
  largeTextMain: {
    minWidth: "60%",
  },
  largeTextAmount: {
    marginLeft: "auto",
  },
});

function Transaction({
  transaction,
  top = false,
  hideAvatar,
  hideIcon,
  hidePendingLabel,
  hideMissingReceipt,
  showMerchantIcon,
  showDate,
  style,
}: ViewProps & {
  transaction: TransactionWithoutId;
  orgId: string;
  /** The first row of its card, which has no separator above it. */
  top?: boolean;
  hideAvatar?: boolean;
  hideIcon?: boolean;
  hidePendingLabel?: boolean;
  hideMissingReceipt?: boolean;
  showMerchantIcon?: boolean;
  /** For lists that aren't already grouped by date. */
  showDate?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();

  const networkId =
    transaction.code === TransactionType.StripeCard
      ? (transaction as TransactionCardCharge).card_charge?.merchant?.network_id
      : undefined;
  const autoMerchantIcon = useMerchantIcon(networkId);
  const merchantIcon = showMerchantIcon ? autoMerchantIcon : null;

  const isHackathonGrant = transaction.appearance === "hackathon_grant";
  // The money hasn't moved, or moved back.
  const notCounted =
    transaction.pending || transaction.declined || transaction.reversed;

  const textColor = isHackathonGrant
    ? palette.black
    : notCounted
      ? palette.muted
      : themeColors.text;
  const amountColor =
    !isHackathonGrant && !notCounted && transaction.amount_cents > 0
      ? palette.green
      : textColor;

  // The badges' faint tints can't be read on gold.
  const onGold = isHackathonGrant && { backgroundColor: themeColors.card };

  const status = hidePendingLabel ? null : transaction.reversed ? (
    <Badge color={palette.blue} style={onGold || undefined}>
      Reversed
    </Badge>
  ) : transaction.declined ? (
    <Badge color={palette.red} style={onGold || undefined}>
      Declined
    </Badge>
  ) : transaction.pending ? (
    <Badge
      style={{
        backgroundColor: "transparent",
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: palette.muted,
        paddingVertical: 2,
        ...onGold,
      }}
    >
      Pending
    </Badge>
  ) : null;
  const missingReceipt = transaction.missing_receipt && !hideMissingReceipt;
  const date =
    showDate && transaction.date ? renderShortDate(transaction.date) : null;

  return (
    <View
      style={[
        styles.row,
        largeText && styles.largeTextRow,
        // Opaque, so rows can overlap slightly without the seam Android leaves
        // between them showing through.
        { backgroundColor: themeColors.card },
        style,
      ]}
    >
      {isHackathonGrant && (
        <LinearGradient
          colors={["#e2b142", "#fbe87a", "#e2b142", "#fbe87a"]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        />
      )}
      {!top && (
        <View
          style={[styles.separator, { backgroundColor: themeColors.border }]}
        />
      )}
      {merchantIcon ? (
        <TransactionIconCircle>
          <SvgXml
            xml={merchantIcon}
            width={18}
            height={18}
            fill={readableTextColor(palette.muted, isDark)}
          />
        </TransactionIconCircle>
      ) : (
        <TransactionIcon
          transaction={transaction}
          hideAvatar={hideAvatar}
          hideIcon={hideIcon}
        />
      )}
      <View style={[{ flex: 1, gap: 3 }, largeText && styles.largeTextMain]}>
        <Text numberOfLines={largeText ? 3 : 1} style={{ color: textColor }}>
          {match(transaction)
            .with(
              { appearance: "hackathon_grant", has_custom_memo: false },
              () => "💰 Hackathon grant",
            )
            .otherwise((tx) => tx.memo)
            .replaceAll(/\s{2,}/g, " ")}
        </Text>
        {(status || missingReceipt || date) && (
          <View style={styles.meta}>
            {date && (
              <Text
                style={{
                  color: isHackathonGrant ? palette.black : palette.muted,
                  fontSize: 13,
                }}
              >
                {date}
              </Text>
            )}
            {status}
            {missingReceipt && (
              <Badge
                color={palette.warning}
                accessibilityLabel="Missing receipt"
                style={onGold || undefined}
              >
                Missing receipt
              </Badge>
            )}
          </View>
        )}
      </View>
      <Text
        style={[
          {
            color: amountColor,
            fontVariant: ["tabular-nums"],
            fontWeight: "500",
          },
          transaction.declined && { textDecorationLine: "line-through" },
          largeText && styles.largeTextAmount,
        ]}
      >
        {renderMoney(transaction.amount_cents)}
      </Text>
    </View>
  );
}

export default memo(Transaction);
