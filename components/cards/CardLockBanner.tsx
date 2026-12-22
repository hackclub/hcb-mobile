import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useState } from "react";
import { Pressable, StyleProp, View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { getCardLockNotice } from "@/lib/receiptDeadlines";
import { MISSING_RECEIPTS_KEY } from "@/lib/receipts";
import Transaction from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, radii } from "@/styles/theme";

/**
 * Tells a cardholder that their cards are locked over missing receipts, or are
 * about to be. It can't be dismissed: uploading the receipts clears it.
 */
export default function CardLockBanner({
  lockedOnly = false,
  linkToReceipts = true,
  style,
}: {
  /** Leave out the warning that comes before a lock. */
  lockedOnly?: boolean;
  linkToReceipts?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { data: user, mutate: reloadUser } = useOfflineSWR<User>("user");
  const { data: missingReceipts } = useOfflineSWR<{ data: Transaction[] }>(
    lockedOnly ? null : MISSING_RECEIPTS_KEY,
  );
  // Deadlines pass while a tab stays mounted, so take the time on each visit.
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      reloadUser();
    }, [reloadUser]),
  );

  const notice = getCardLockNotice(user, missingReceipts?.data, now);
  if (!notice || (lockedOnly && !notice.locked)) return null;

  const color = notice.locked ? palette.primary : palette.warning;

  return (
    <Pressable
      onPress={() => router.navigate("/receipts")}
      disabled={!linkToReceipts}
      accessible
      accessibilityRole={linkToReceipts ? "button" : "alert"}
      accessibilityLabel={`${notice.title}. ${notice.message}`}
      accessibilityHint={linkToReceipts ? "Opens your receipts" : undefined}
      style={({ pressed }) => [
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 16,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: `${color}66`,
          backgroundColor: colors.card,
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      <Ionicons
        name={notice.locked ? "lock-closed" : "time-outline"}
        size={22}
        color={color}
      />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>
          {notice.title}
        </Text>
        <Text
          style={{
            color: palette.muted,
            fontSize: 14,
            lineHeight: 19,
            marginTop: 2,
          }}
        >
          {notice.message}
        </Text>
      </View>
      {linkToReceipts && (
        <Ionicons name="chevron-forward" size={18} color={palette.muted} />
      )}
    </Pressable>
  );
}
