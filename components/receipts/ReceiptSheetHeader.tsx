import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import HeaderCloseButton from "@/components/HeaderCloseButton";
import { Text } from "@/components/Text";
import { palette } from "@/styles/theme";

const CLOSE_BUTTON_WIDTH = 28;

/** Matches the navigation header that `sheetOptions` gives other sheets. */
export default function ReceiptSheetHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 14,
      }}
    >
      <View style={{ width: CLOSE_BUTTON_WIDTH }} />
      <View style={{ flex: 1, alignItems: "center", gap: 2 }}>
        <Text
          accessibilityRole="header"
          style={{
            color: themeColors.text,
            fontSize: 17,
            fontWeight: "600",
            textAlign: "center",
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            numberOfLines={1}
            style={{ color: palette.muted, fontSize: 13 }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      <HeaderCloseButton />
    </View>
  );
}
