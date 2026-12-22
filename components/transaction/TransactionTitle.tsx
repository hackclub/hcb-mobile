import { useTheme } from "expo-router/react-navigation";
import { PropsWithChildren, ReactNode } from "react";
import { View } from "react-native";

import Badge from "@/components/Badge";
import { Text } from "@/components/Text";
import { TransactionBase } from "@/lib/types/Transaction";
import { palette } from "@/styles/theme";

/** The title is already large; any bigger and a merchant's name breaks. */
const MAX_SCALE = 1.5;

export function statusBadge(
  transaction: Pick<TransactionBase, "pending" | "declined" | "reversed">,
) {
  if (transaction.pending) {
    return <Badge>Pending</Badge>;
  }
  if (transaction.reversed) {
    return <Badge color={palette.info}>Reversed</Badge>;
  }
  if (transaction.declined) {
    return <Badge color={palette.primary}>Declined</Badge>;
  }
  return null;
}

export function Muted({ children }: PropsWithChildren) {
  return (
    <Text
      maxFontSizeMultiplier={MAX_SCALE}
      style={{ color: palette.muted, fontSize: 28 }}
    >
      {children}
    </Text>
  );
}

export default function TransactionTitle({
  children,
  badge,
}: PropsWithChildren<{ badge?: ReactNode }>) {
  const { colors: themeColors } = useTheme();

  return (
    <View style={{ alignItems: "center" }}>
      {badge && <View style={{ marginBottom: 8 }}>{badge}</View>}
      <Text
        bold
        maxFontSizeMultiplier={MAX_SCALE}
        style={{
          color: themeColors.text,
          textAlign: "center",
          fontSize: 28,
          lineHeight: 34,
          letterSpacing: -0.4,
          marginBottom: 24,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
