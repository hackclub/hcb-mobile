import { useTheme } from "expo-router/react-navigation";
import { View, ViewProps } from "react-native";

import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii } from "@/styles/theme";

/** The surface every group of content sits on. */
export default function Card({ style, ...props }: ViewProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: themeColors.card,
          borderRadius: radii.lg,
          borderCurve: "continuous",
          borderWidth: 1,
          borderColor: cardBorderColor(isDark),
          overflow: "hidden",
        },
        style,
      ]}
    />
  );
}
