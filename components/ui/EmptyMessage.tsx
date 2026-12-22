import { Ionicons } from "@expo/vector-icons";
import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, palette, readableTextColor } from "@/styles/theme";

/** What a screen shows when there is nothing to list, or nothing arrived. */
export default function EmptyMessage({
  icon,
  ionicon,
  title,
  message,
  children,
  style,
}: {
  icon?: React.ComponentProps<typeof Icon>["glyph"];
  ionicon?: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  message?: string;
  /** Buttons for the next step. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const iconColor = readableTextColor(palette.muted, isDark);

  return (
    <View
      style={[
        { alignItems: "center", paddingHorizontal: 24, paddingVertical: 40 },
        style,
      ]}
    >
      {(icon || ionicon) && (
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: fillColor(isDark),
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          {icon ? (
            <Icon glyph={icon} size={40} color={iconColor} />
          ) : (
            <Ionicons name={ionicon} size={32} color={iconColor} />
          )}
        </View>
      )}
      <Text
        accessibilityRole="header"
        style={{
          color: themeColors.text,
          fontSize: 20,
          fontWeight: "700",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      {message && (
        <Text
          style={{
            color: palette.muted,
            fontSize: 15,
            lineHeight: 21,
            textAlign: "center",
            marginTop: 6,
            maxWidth: 320,
          }}
        >
          {message}
        </Text>
      )}
      {children && (
        <View style={{ marginTop: 24, gap: 10, alignSelf: "stretch" }}>
          {children}
        </View>
      )}
    </View>
  );
}
