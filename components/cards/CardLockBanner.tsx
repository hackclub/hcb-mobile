import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { useCallback, useState } from "react";
import { Pressable, StyleProp, ViewStyle } from "react-native";

import Callout from "@/components/ui/Callout";
import { getCardLockNotice } from "@/lib/receiptDeadlines";
import { MISSING_RECEIPTS_KEY } from "@/lib/receipts";
import Transaction from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette } from "@/styles/theme";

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

  return (
    <Pressable
      onPress={() => router.navigate("/receipts")}
      disabled={!linkToReceipts}
      accessible
      accessibilityRole={linkToReceipts ? "button" : "alert"}
      accessibilityLabel={`${notice.title}. ${notice.message}`}
      accessibilityHint={linkToReceipts ? "Opens your receipts" : undefined}
      style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Callout
        title={notice.title}
        color={notice.locked ? palette.red : palette.orange}
        icon={notice.locked ? "lock-closed-outline" : "time-outline"}
        trailing={
          linkToReceipts && (
            <Ionicons name="chevron-forward" size={18} color={palette.muted} />
          )
        }
      >
        {notice.message}
      </Callout>
    </Pressable>
  );
}
