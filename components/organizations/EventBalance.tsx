import { View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

export default function EventBalance({
  balance_cents,
}: {
  balance_cents?: number;
}) {
  const isDark = useIsDark();

  return balance_cents !== undefined ? (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}
      style={{
        color: palette.muted,
        fontSize: 15,
        fontWeight: "400",
        fontVariant: ["tabular-nums"],
      }}
    >
      {renderMoney(balance_cents)}
    </Text>
  ) : (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
      }}
    >
      <Text
        style={{
          color: palette.muted,
          fontSize: 15,
          fontWeight: "500",
        }}
      >
        $
      </Text>
      <View
        style={{
          backgroundColor: isDark
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(0, 0, 0, 0.08)",
          width: 80,
          height: 14,
          borderRadius: 4,
        }}
      />
    </View>
  );
}
