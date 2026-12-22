import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii, screenPadding } from "@/styles/theme";

/** Part of a card that is drawn across several list items: the ends are round. */
export default function TablePiece({
  isFirst,
  isLast,
  children,
}: {
  isFirst: boolean;
  isLast: boolean;
  children: ReactNode;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const edge = StyleSheet.hairlineWidth;

  return (
    <View
      style={{
        marginHorizontal: screenPadding,
        backgroundColor: themeColors.card,
        borderColor: cardBorderColor(isDark),
        borderLeftWidth: edge,
        borderRightWidth: edge,
        borderTopWidth: isFirst ? edge : 0,
        borderBottomWidth: isLast ? edge : 0,
        borderTopLeftRadius: isFirst ? radii.lg : 0,
        borderTopRightRadius: isFirst ? radii.lg : 0,
        borderBottomLeftRadius: isLast ? radii.lg : 0,
        borderBottomRightRadius: isLast ? radii.lg : 0,
        overflow: "hidden",
      }}
    >
      {children}
    </View>
  );
}
