import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { fillColor, palette, radii, readableTextColor } from "@/styles/theme";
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

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: largeText ? "column" : "row",
        padding: 3,
        borderRadius: radii.md,
        borderCurve: "continuous",
        backgroundColor: fillColor(isDark),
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
              minHeight: 38,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingHorizontal: 4,
              paddingVertical: 8,
              borderRadius: radii.md - 3,
              borderCurve: "continuous",
              ...(selected && {
                backgroundColor: isDark ? "#4a4a55" : "#ffffff",
                boxShadow: "0 1px 3px rgba(31,45,61,0.14)",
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
