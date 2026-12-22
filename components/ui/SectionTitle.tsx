import { useTheme } from "expo-router/react-navigation";
import { ReactNode } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { palette, typography } from "@/styles/theme";

/** The heading for a group of content. Write it in sentence case. */
export default function SectionTitle({
  children,
  trailing,
  small,
  style,
}: {
  children: ReactNode;
  /** Sits at the right edge, such as a count or a link. */
  trailing?: ReactNode;
  /** Small capitals, for groups of settings, fields or months. */
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 12,
          rowGap: 4,
          marginBottom: small ? 8 : 12,
        },
        style,
      ]}
    >
      <Text
        accessibilityRole="header"
        style={[
          { flexShrink: 1 },
          small
            ? [typography.eyebrow, { color: palette.muted }]
            : [typography.heading, { color: themeColors.text }],
        ]}
      >
        {children}
      </Text>
      {trailing}
    </View>
  );
}
