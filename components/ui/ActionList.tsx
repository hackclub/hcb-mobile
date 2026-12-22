import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";

/** What can be done with one thing, such as a card. Holds `ActionItem`s. */
export function ActionList({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <Card style={[{ paddingVertical: 8 }, style]}>{children}</Card>;
}

/** An action with one line saying what it does. */
export function ActionItem({
  icon,
  title,
  subtitle,
  onPress,
  destructive,
  loading,
}: {
  icon: ComponentProps<typeof Icon>["glyph"];
  title: string;
  subtitle: string;
  onPress: () => void;
  destructive?: boolean;
  loading?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const color = destructive
    ? readableTextColor(palette.red, isDark)
    : (themeColors.text as string);

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ disabled: loading, busy: loading }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: pressed ? "rgba(200,200,200,0.15)" : undefined,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radii.xl,
          backgroundColor: fillColor(isDark),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <Icon glyph={icon} size={26} color={color} />
        )}
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ color, fontWeight: "700" }}>{title}</Text>
        <Text style={{ color: palette.muted, fontSize: 14, lineHeight: 19 }}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}
