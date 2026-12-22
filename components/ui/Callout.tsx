import { Ionicons } from "@expo/vector-icons";
import { ComponentProps, ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, readableTextColor, rowBorderColor } from "@/styles/theme";

const body = { fontSize: 15, lineHeight: 21 };

/** Something to know before going on: a card with a colored edge and title. */
export default function Callout({
  title,
  children,
  points,
  footer,
  color = palette.info,
  icon = "information-circle-outline",
  trailing,
  style,
}: {
  title: string;
  /** The body, as text. */
  children?: ReactNode;
  /** The body, as a list. */
  points?: ReactNode[];
  /** A quieter note under a line. */
  footer?: ReactNode;
  color?: string;
  icon?: ComponentProps<typeof Ionicons>["name"];
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const isDark = useIsDark();
  const tint = readableTextColor(color, isDark);

  return (
    <Card style={[{ borderWidth: 1, borderColor: color }, style]}>
      <View style={{ padding: 16, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name={icon} size={22} color={tint} />
          <Text
            accessibilityRole="header"
            style={{ flex: 1, color: tint, fontWeight: "700" }}
          >
            {title}
          </Text>
          {trailing}
        </View>
        {children && <Text style={body}>{children}</Text>}
        {points?.map((point, index) => (
          <View key={index} style={{ flexDirection: "row", gap: 8 }}>
            <Text style={body}>•</Text>
            <Text style={[body, { flex: 1 }]}>{point}</Text>
          </View>
        ))}
      </View>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: rowBorderColor(isDark),
          }}
        >
          <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 18 }}>
            {footer}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
