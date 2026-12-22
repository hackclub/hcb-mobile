import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Pressable, StyleSheet, View } from "react-native";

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

/** Two to four choices where exactly one is always on. */
export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: {
    key: T;
    label: string;
    icon?: React.ComponentProps<typeof Ionicons>["name"];
  }[];
  value: T | undefined;
  onChange: (key: T) => void;
  accessibilityLabel?: string;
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
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: largeText ? "column" : "row",
        ...edge,
        backgroundColor: bar,
      }}
    >
      {options.map((option) => {
        const selected = option.key === value;
        const color = selected
          ? themeColors.text
          : readableTextColor(palette.muted, isDark);
        return (
          <Pressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option.key);
            }}
            style={{
              ...(!largeText && { flex: 1 }),
              minHeight: 40,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingHorizontal: 4,
              paddingVertical: 8,
              // Covers the bar's own edge rather than drawing a second one.
              ...(selected && {
                ...edge,
                margin: -StyleSheet.hairlineWidth,
                backgroundColor: themeColors.card,
                boxShadow: shadow,
              }),
            }}
          >
            {option.icon && (
              <Ionicons name={option.icon} size={16} color={color} />
            )}
            <Text
              numberOfLines={largeText ? undefined : 1}
              adjustsFontSizeToFit={!largeText}
              style={{
                color,
                flexShrink: 1,
                textAlign: "center",
                fontSize: 15,
                fontWeight: selected ? "600" : "500",
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
