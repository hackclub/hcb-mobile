import Icon from "@thedev132/hackclub-icons-rn";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "expo-router/react-navigation";
import { memo } from "react";
import { StyleSheet, View, ViewProps } from "react-native";
import { match } from "ts-pattern";

import Badge from "@/components/Badge";
import { Text } from "@/components/Text";
import TransactionIcon from "@/components/transaction/TransactionIcon";
import UserAvatar from "@/components/UserAvatar";
import TransactionType, { TransactionWithoutId } from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import {
  palette,
  readableTextColor,
  rowBorderColor,
  rowTints,
} from "@/styles/theme";
import { renderMoney, renderShortDate } from "@/utils/format";

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
  },
  // Drawn at the top of a row, not the bottom: rows overlap by a pixel, so the
  // next one would cover it.
  separator: {
    position: "absolute",
    top: 0,
    right: 0,
    left: 0,
    height: StyleSheet.hairlineWidth,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 7,
    rowGap: 4,
  },
  receiptBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 1,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: palette.warning,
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

/** Whoever spent or sent the money, if a person did. */
function transactionAuthor(withoutId: TransactionWithoutId) {
  const transaction = withoutId as TransactionType;
  if ("card_charge" in transaction) return transaction.card_charge?.card?.user;
  if ("transfer" in transaction) return transaction.transfer?.sender;
  if ("ach_transfer" in transaction) return transaction.ach_transfer?.sender;
  if ("check" in transaction) return transaction.check?.sender;
  if ("wise_transfer" in transaction) return transaction.wise_transfer?.sender;
  return undefined;
}

/**
 * One row of a transaction list, colored like the ones on hcb.hackclub.com:
 * green when money came in, red when it went out.
 */
function Transaction({
  transaction,
  top = false,
  hideAuthor,
  style,
}: ViewProps & {
  transaction: TransactionWithoutId;
  orgId: string;
  /** The first row of its card, which has no line above it. */
  top?: boolean;
  /** For lists where every row has the same author. */
  hideAuthor?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  const mode = isDark ? "dark" : "light";

  const isHackathonGrant = transaction.appearance === "hackathon_grant";
  const author = hideAuthor ? undefined : transactionAuthor(transaction);

  const backgroundColor =
    transaction.amount_cents > 0
      ? rowTints.positive[mode]
      : transaction.amount_cents < 0
        ? rowTints.negative[mode]
        : themeColors.card;
  const mutedColor = isHackathonGrant
    ? palette.black
    : readableTextColor(palette.muted, isDark);
  const textColor = isHackathonGrant
    ? palette.black
    : transaction.pending
      ? mutedColor
      : themeColors.text;

  // The badges' faint tints can't be read on gold.
  const onGold = isHackathonGrant
    ? { backgroundColor: themeColors.card }
    : undefined;

  const status = transaction.reversed ? (
    <Badge color={palette.blue} style={onGold}>
      Reversed
    </Badge>
  ) : transaction.declined ? (
    <Badge color={palette.red} style={onGold}>
      Declined
    </Badge>
  ) : transaction.pending ? (
    <Badge style={onGold}>Pending</Badge>
  ) : null;

  return (
    <View
      style={[
        styles.row,
        largeText && styles.largeTextRow,
        // Opaque, so rows can overlap slightly without the seam Android leaves
        // between them showing through.
        { backgroundColor },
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
          style={[
            styles.separator,
            { backgroundColor: rowBorderColor(isDark) },
          ]}
        />
      )}
      <TransactionIcon transaction={transaction} color={mutedColor} />
      <View style={[{ flex: 1, gap: 2 }, largeText && styles.largeTextMain]}>
        <Text numberOfLines={largeText ? 3 : 1} style={{ color: textColor }}>
          {match(transaction)
            .with(
              { appearance: "hackathon_grant", has_custom_memo: false },
              () => "💰 Hackathon grant",
            )
            .otherwise((tx) => tx.memo)
            .replaceAll(/\s{2,}/g, " ")}
        </Text>
        <View style={styles.meta}>
          {author && <UserAvatar user={author} size={16} />}
          {transaction.date && (
            <Text style={{ color: mutedColor, fontSize: 14 }}>
              {renderShortDate(transaction.date)}
            </Text>
          )}
          {status}
          {transaction.missing_receipt && (
            <View
              accessible
              accessibilityLabel="Missing receipt"
              style={[styles.receiptBadge, onGold]}
            >
              <Icon glyph="payment-docs" size={18} color={palette.warning} />
              <Text
                style={{
                  color: palette.warning,
                  fontSize: 12,
                  fontWeight: "500",
                }}
              >
                0
              </Text>
            </View>
          )}
        </View>
      </View>
      <Text
        style={[
          { color: textColor, fontVariant: ["tabular-nums"] },
          largeText && styles.largeTextAmount,
        ]}
      >
        {renderMoney(transaction.amount_cents)}
      </Text>
    </View>
  );
}

export default memo(Transaction);
