import { Ionicons } from "@expo/vector-icons";
import { PropsWithChildren } from "react";
import { View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, readableTextColor } from "@/styles/theme";

type Props = PropsWithChildren<
  {
    icon?: React.ComponentProps<typeof Ionicons>["name"];
    color?: string;
    accessibilityLabel?: string;
    accessibilityRole?: "text" | "button";
  } & { style?: ViewStyle }
>;

export default function Badge({
  children,
  icon,
  color = palette.muted,
  style,
  accessibilityLabel,
  accessibilityRole = "text",
}: Props) {
  const isDark = useIsDark();
  const textColor = readableTextColor(color, isDark);

  return (
    <View
      style={{
        backgroundColor: `${color}${isDark ? "38" : "20"}`,
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: 9999,
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 4,
        ...style,
      }}
      accessible={true}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
    >
      {icon && <Ionicons name={icon} color={textColor} size={16} />}
      <Text
        style={{
          color: textColor,
          fontSize: 12,
          fontWeight: "500",
          letterSpacing: 0.1,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
