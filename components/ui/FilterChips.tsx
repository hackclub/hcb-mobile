import { useTheme } from "expo-router/react-navigation";
import { Pressable, ScrollView, StyleProp, ViewStyle } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii, screenPadding } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

/** A row of choices that narrows the list below it. Runs edge to edge. */
export default function FilterChips<T extends string>({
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

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ flexGrow: 0, marginHorizontal: -screenPadding }, style]}
      contentContainerStyle={{ gap: 8, paddingHorizontal: screenPadding }}
    >
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={{ top: 5, bottom: 5 }}
            onPress={() => {
              if (selected) return;
              Haptics.selectionAsync();
              onChange(option.key);
            }}
            style={({ pressed }) => ({
              minHeight: 36,
              justifyContent: "center",
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: radii.pill,
              borderWidth: 1,
              borderColor: selected
                ? themeColors.text
                : cardBorderColor(isDark),
              backgroundColor: selected ? themeColors.text : themeColors.card,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: "500",
                color: selected ? themeColors.background : themeColors.text,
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
