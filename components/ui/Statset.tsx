import { StyleSheet, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { cardBorderColor, radii } from "@/styles/theme";

/** Totals over a list, one per line. The first is the one that matters most. */
export default function Statset({
  stats,
}: {
  stats: { label: string; value: string }[];
}) {
  const isDark = useIsDark();
  const largeText = useLargeText();

  return (
    <View
      style={{
        padding: 16,
        gap: 6,
        borderRadius: radii.md,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: cardBorderColor(isDark),
        backgroundColor: isDark ? "#121217" : "#ffffff",
      }}
    >
      {stats.map(({ label, value }, index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${value}`}
          style={{
            flexDirection: largeText ? "column" : "row",
            alignItems: largeText ? "flex-start" : "center",
            justifyContent: "space-between",
            columnGap: 12,
          }}
        >
          <Text style={{ fontWeight: "700", opacity: index === 0 ? 1 : 0.75 }}>
            {label}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={{
              flexShrink: 1,
              fontSize: index === 0 ? 24 : 20,
              fontWeight: index === 0 ? "600" : "400",
              letterSpacing: -0.4,
              fontVariant: ["tabular-nums"],
              opacity: index === 0 ? 1 : 0.75,
            }}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}
