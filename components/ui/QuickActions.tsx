import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  palette,
  radii,
  readableTextColor,
  screenPadding,
} from "@/styles/theme";

/** A row of shortcuts near the top of a screen. Runs edge to edge. */
export function QuickActions({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ flexGrow: 0, marginHorizontal: -screenPadding }, style]}
      contentContainerStyle={{ gap: 8, paddingHorizontal: screenPadding }}
    >
      {children}
    </ScrollView>
  );
}

export function QuickAction({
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
  const color = isDark ? "#bfc8d4" : readableTextColor(palette.muted, isDark);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: loading, busy: loading }}
      onPress={onPress}
      disabled={loading}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => ({
        minHeight: 36,
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingLeft: 10,
        paddingRight: 14,
        paddingVertical: 6,
        borderRadius: radii.pill,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: cardBorderColor(isDark),
        backgroundColor: themeColors.card,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Icon glyph={icon} size={22} color={color} />
      )}
      <Text style={{ color, fontSize: 15, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}
