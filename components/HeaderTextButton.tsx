import { useTheme } from "expo-router/react-navigation";
import { Pressable } from "react-native";

import { Text } from "@/components/Text";

/**
 * A text button for the navigation bar. The bar has a fixed height, so unlike
 * React Native's `Button` this one stops growing with the system text size
 * before the bar would clip it.
 */
export default function HeaderTextButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => ({ padding: 8, opacity: pressed ? 0.4 : 1 })}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={{ color: colors.text, fontSize: 18 }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
