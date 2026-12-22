import { ReactNode } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { palette } from "@/styles/theme";

/** The one heading style for a group of content. Write it in sentence case. */
export default function SectionTitle({
  children,
  trailing,
  style,
}: {
  children: ReactNode;
  /** Sits at the right edge, such as a count or a link. */
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 12,
          paddingHorizontal: 4,
          marginBottom: 8,
        },
        style,
      ]}
    >
      <Text
        accessibilityRole="header"
        style={{
          flexShrink: 1,
          color: palette.muted,
          fontSize: 15,
          fontWeight: "600",
        }}
      >
        {children}
      </Text>
      {trailing}
    </View>
  );
}
