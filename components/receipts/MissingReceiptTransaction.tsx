import { formatDistanceToNow } from "date-fns";
import { useTheme } from "expo-router/react-navigation";
import { memo, useRef } from "react";
import { Pressable, View } from "react-native";

import Button from "@/components/Button";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import { Text } from "@/components/Text";
import { getReceiptDeadline } from "@/lib/receiptDeadlines";
import Organization from "@/lib/types/Organization";
import { TransactionCardCharge } from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useLargeText } from "@/lib/useLargeText";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import * as Haptics from "@/utils/haptics";

export type MissingReceiptCharge = TransactionCardCharge & {
  organization: Organization;
};

/** A row for a charge that needs a receipt. Goes inside a Card. */
function MissingReceiptTransaction({
  transaction,
  onComplete,
  onPress,
}: {
  transaction: MissingReceiptCharge;
  onComplete: () => void;
  onPress: (transaction: MissingReceiptCharge) => void;
}) {
  const { colors: themeColors } = useTheme();
  const largeText = useLargeText();
  const addButtonRef = useRef<View>(null);
  const { data: user } = useOfflineSWR<User>("user");
  const deadline = getReceiptDeadline(transaction, user);

  const { handleActionSheet, isOnline } = useReceiptActionSheet({
    orgId: transaction.organization.id,
    transactionId: transaction.id,
    transactionMemo: transaction.memo,
    enableBinSelection: true,
    onUploadComplete: onComplete,
  });

  return (
    <View
      style={{
        flexDirection: largeText ? "column" : "row",
        alignItems: largeText ? "stretch" : "center",
      }}
    >
      {/* A sibling of the button, not its parent: screen readers treat a
          touchable as one element and can't reach buttons nested in it. */}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the transaction"
        onPress={() => {
          Haptics.selectionAsync();
          onPress(transaction);
        }}
        style={({ pressed }) => ({
          flex: largeText ? undefined : 1,
          gap: 3,
          paddingLeft: 16,
          paddingRight: 12,
          paddingVertical: 14,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Text
          numberOfLines={2}
          style={{ color: themeColors.text, fontWeight: "500" }}
        >
          {transaction.memo}
        </Text>
        <Text style={{ color: palette.muted, fontSize: 14 }}>
          <Text
            style={{
              color: themeColors.text,
              fontSize: 14,
              fontVariant: ["tabular-nums"],
            }}
          >
            {renderMoney(Math.abs(transaction.amount_cents))}
          </Text>
          {" · "}
          {formatDistanceToNow(new Date(transaction.card_charge.spent_at))} ago
        </Text>
        {deadline && (
          <Text
            style={{
              color: deadline.urgent ? palette.warning : palette.muted,
              fontSize: 14,
              fontWeight: deadline.urgent ? "600" : "400",
            }}
          >
            {deadline.label}
          </Text>
        )}
      </Pressable>

      {/* The view the action sheet points at on iPad. */}
      <View
        ref={addButtonRef}
        collapsable={false}
        style={
          largeText
            ? { paddingHorizontal: 16, paddingBottom: 14 }
            : { marginRight: 16 }
        }
      >
        <Button
          size="small"
          variant="secondary"
          accessibilityLabel={`Add receipt for ${transaction.memo}`}
          onPress={() => handleActionSheet(addButtonRef)}
          disabled={!isOnline}
        >
          Add receipt
        </Button>
      </View>
    </View>
  );
}

export default memo(MissingReceiptTransaction);
