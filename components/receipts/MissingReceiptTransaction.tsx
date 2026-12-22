import Icon from "@thedev132/hackclub-icons-rn";
import { formatDistanceToNow } from "date-fns";
import { useTheme } from "expo-router/react-navigation";
import { memo, useRef, useState } from "react";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";

import UploadIcon from "@/components/icons/UploadIcon";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import { Text } from "@/components/Text";
import { getReceiptDeadline } from "@/lib/receiptDeadlines";
import Organization from "@/lib/types/Organization";
import { TransactionCardCharge } from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import p from "@/styles/palette";
import { palette, radii } from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import * as Haptics from "@/utils/haptics";

function MissingReceiptTransaction({
  transaction,
  onComplete,
  _onUpload,
  onSelect,
  onPress,
}: {
  transaction: TransactionCardCharge & { organization: Organization };
  onComplete: () => void;
  _onUpload: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
  onSelect: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
  onPress: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
}) {
  const { colors: themeColors } = useTheme();
  const [loading, setLoading] = useState(false);
  const uploadButtonRef = useRef(null);
  const { data: user } = useOfflineSWR<User>("user");
  const deadline = getReceiptDeadline(transaction, user);

  const { handleActionSheet, isOnline } = useReceiptActionSheet({
    orgId: transaction.organization.id,
    transactionId: transaction.id,
    onUploadComplete: () => {
      setLoading(false);
      onComplete();
    },
  });

  return (
    <View
      style={{
        backgroundColor: themeColors.card,
        borderRadius: radii.lg,
        marginBottom: 12,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingRight: 12,
        }}
      >
        {/* A sibling of the buttons, not their parent: screen readers treat a
            touchable as one element and can't reach buttons nested in it. */}
        <TouchableOpacity
          activeOpacity={0.7}
          accessibilityRole="button"
          onPress={() => {
            Haptics.selectionAsync();
            onPress(transaction);
          }}
          style={{ flex: 1, padding: 16, paddingRight: 12 }}
        >
          <Text
            style={{
              color: themeColors.text,
              fontSize: 16,
              fontWeight: "500",
              marginBottom: 4,
            }}
          >
            {transaction.memo}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ color: palette.muted, fontSize: 14 }}>
              {renderMoney(Math.abs(transaction.amount_cents))}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 14 }}>•</Text>
            <Text style={{ color: palette.muted, fontSize: 14 }}>
              {formatDistanceToNow(new Date(transaction.card_charge.spent_at))}{" "}
              ago
            </Text>
          </View>
          {deadline && (
            <Text
              style={{
                color: deadline.urgent ? palette.warning : palette.muted,
                fontSize: 14,
                fontWeight: deadline.urgent ? "600" : "400",
                marginTop: 4,
              }}
            >
              {deadline.label}
            </Text>
          )}
        </TouchableOpacity>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            ref={uploadButtonRef}
            hitSlop={2}
            accessibilityRole="button"
            accessibilityLabel={`Upload receipt for ${transaction.memo}`}
            accessibilityState={{ busy: loading }}
            style={{
              backgroundColor: p.sky["600"],
              borderRadius: 22,
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
            onPress={() => {
              Haptics.selectionAsync();
              handleActionSheet(uploadButtonRef);
            }}
            disabled={!isOnline || loading}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <UploadIcon size={26} color="white" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              backgroundColor: p.rose["500"],
              borderRadius: 22,
              width: 44,
              height: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
            hitSlop={2}
            accessibilityRole="button"
            accessibilityLabel={`Choose a receipt from your bin for ${transaction.memo}`}
            onPress={() => {
              Haptics.selectionAsync();
              onSelect(transaction);
            }}
            disabled={!isOnline || loading}
          >
            <Icon glyph="payment-docs" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default memo(MissingReceiptTransaction);
