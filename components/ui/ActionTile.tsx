import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { ComponentProps } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  View,
  ViewProps,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { cardBorderColor, radii } from "@/styles/theme";

/** Holds 1–3 `ActionTile`s side by side, or stacked when the text is large. */
export function ActionTileRow({
  children,
  style,
}: ViewProps & { style?: StyleProp<ViewStyle> }) {
  const largeText = useLargeText();
  return (
    <View
      style={[{ flexDirection: largeText ? "column" : "row", gap: 10 }, style]}
    >
      {children}
    </View>
  );
}

/** An everyday action near the top of a screen, such as freezing a card. */
export function ActionTile({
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
  const largeText = useLargeText();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: loading, busy: loading }}
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => ({
        ...(!largeText && { flex: 1 }),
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
      <View style={{ height: 28, justifyContent: "center" }}>
        {loading ? (
          <ActivityIndicator size="small" color={themeColors.text} />
        ) : (
          <Icon glyph={icon} size={28} color={themeColors.text as string} />
        )}
      </View>
      <Text style={{ fontSize: 14, fontWeight: "600", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}
