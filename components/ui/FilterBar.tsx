import { useTheme } from "expo-router/react-navigation";
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import {
  cardBorderColor,
  palette,
  radii,
  readableTextColor,
  selectedChoice,
} from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

/**
 * Joined choices where exactly one is always on, such as All, Readers and
 * Managers. Fills the width, and scrolls sideways if the choices don't fit.
 */
export default function FilterBar<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  const { bar, shadow } = selectedChoice(isDark);
  const edge = {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: cardBorderColor(isDark),
    borderRadius: radii.md,
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      alwaysBounceHorizontal={false}
      style={[{ flexGrow: 0, backgroundColor: bar }, edge, style]}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option.key);
            }}
            style={({ pressed }) => [
              {
                flexGrow: 1,
                minHeight: 36,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: largeText ? 16 : 12,
                paddingVertical: 6,
                opacity: pressed ? 0.6 : 1,
              },
              // Covers the bar's own edge rather than drawing a second one.
              selected && [
                edge,
                {
                  margin: -StyleSheet.hairlineWidth,
                  backgroundColor: themeColors.card,
                  boxShadow: shadow,
                },
              ],
            ]}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: selected ? "600" : "500",
                color: selected
                  ? themeColors.text
                  : readableTextColor(palette.muted, isDark),
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
