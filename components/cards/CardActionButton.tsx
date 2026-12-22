import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { ComponentProps } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii } from "@/styles/theme";

/** An everyday action on a card. Sits in a row of 1–3 under the artwork. */
export default function CardActionButton({
  icon,
  label,
  onPress,
  loading,
  accessibilityLabel,
}: {
  icon: ComponentProps<typeof Icon>["glyph"];
  label: string;
  onPress: () => void;
  loading?: boolean;
  accessibilityLabel?: string;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: loading, busy: loading }}
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 72,
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        paddingVertical: 10,
        paddingHorizontal: 8,
        backgroundColor: themeColors.card,
        borderRadius: radii.lg,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: cardBorderColor(isDark),
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ height: 26, justifyContent: "center" }}>
        {loading ? (
          <ActivityIndicator size="small" color={themeColors.text} />
        ) : (
          <Icon glyph={icon} size={26} color={themeColors.text as string} />
        )}
      </View>
      <Text style={{ fontSize: 14, fontWeight: "600", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}
