import { memo, useRef } from "react";
import { Pressable, View } from "react-native";

import Button from "@/components/Button";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import { Text } from "@/components/Text";
import TransactionIcon from "@/components/transaction/TransactionIcon";
import { ListSeparator } from "@/components/ui/List";
import { getReceiptDeadline } from "@/lib/receiptDeadlines";
import Organization from "@/lib/types/Organization";
import { TransactionCardCharge } from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, rowTints } from "@/styles/theme";
import { renderMoney, renderShortDate } from "@/utils/format";
import * as Haptics from "@/utils/haptics";

export type MissingReceiptCharge = TransactionCardCharge & {
  organization: Organization;
};

const UPLOAD_BUTTON = { width: 104, height: 34, minHeight: 34 };

/** A row for a charge that needs a receipt. Goes inside a Card. */
function MissingReceiptTransaction({
  transaction,
  isFirst,
  onComplete,
  onPress,
}: {
  transaction: MissingReceiptCharge;
  isFirst?: boolean;
  onComplete: () => void;
  onPress: (transaction: MissingReceiptCharge) => void;
}) {
  const isDark = useIsDark();
  const mutedColor = readableTextColor(palette.muted, isDark);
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

  const amount = (
    <Text style={{ fontVariant: ["tabular-nums"] }}>
      {renderMoney(transaction.amount_cents)}
    </Text>
  );

  return (
    <View
      style={{ backgroundColor: rowTints.negative[isDark ? "dark" : "light"] }}
    >
      {!isFirst && <ListSeparator inset={0} />}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the transaction"
        onPress={() => {
          Haptics.selectionAsync();
          onPress(transaction);
        }}
        style={({ pressed }) => ({
          flexDirection: "row",
          gap: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <TransactionIcon transaction={transaction} color={mutedColor} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Text numberOfLines={largeText ? 3 : 1} style={{ flex: 1 }}>
              {transaction.memo}
            </Text>
            {!largeText && amount}
          </View>
          {largeText && amount}
          <View
            style={
              !largeText && {
                minHeight: UPLOAD_BUTTON.height + 4,
                paddingRight: UPLOAD_BUTTON.width + 12,
                justifyContent: "center",
              }
            }
          >
            <Text style={{ color: mutedColor, fontSize: 14 }}>
              {renderShortDate(transaction.card_charge.spent_at, {
                local: true,
              })}
            </Text>
            {deadline && (
              <Text
                style={{
                  color: deadline.urgent
                    ? readableTextColor(palette.orange, isDark)
                    : mutedColor,
                  fontSize: 14,
                  fontWeight: deadline.urgent ? "600" : "400",
                }}
              >
                {deadline.label}
              </Text>
            )}
          </View>
        </View>
      </Pressable>

      {/* A sibling of the row, not its child: screen readers treat a touchable
          as one element and can't reach buttons nested in it. The view is also
          what the action sheet points at on iPad. */}
      <View
        ref={addButtonRef}
        collapsable={false}
        style={
          largeText
            ? { paddingHorizontal: 12, paddingBottom: 12 }
            : { position: "absolute", right: 12, bottom: 10 }
        }
      >
        <Button
          size="small"
          icon="upload"
          iconPosition="left"
          accessibilityLabel={`Upload receipt for ${transaction.memo}`}
          onPress={() => handleActionSheet(addButtonRef)}
          disabled={!isOnline}
          style={largeText ? undefined : UPLOAD_BUTTON}
        >
          Upload
        </Button>
      </View>
    </View>
  );
}

export default memo(MissingReceiptTransaction);
