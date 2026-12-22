import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Ref } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette, radii } from "@/styles/theme";

/** The big target for uploading a receipt. */
export default function AddReceiptCard({
  ref,
  title = "Add a receipt",
  hint,
  onPress,
  disabled,
}: {
  /** The view an action sheet points at on iPad. */
  ref?: Ref<View>;
  title?: string;
  hint: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <Pressable
      ref={ref}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 16,
        paddingVertical: 24,
        borderRadius: radii.lg,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: cardBorderColor(isDark),
        backgroundColor: themeColors.card,
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          marginBottom: 8,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: `${palette.primary}1a`,
        }}
      >
        <Ionicons name="add" size={36} color={palette.primary} />
      </View>
      <Text style={{ fontSize: 18, fontWeight: "700" }}>{title}</Text>
      <Text
        style={{
          color: palette.muted,
          fontSize: 14,
          lineHeight: 20,
          textAlign: "center",
        }}
      >
        {hint}
      </Text>
    </Pressable>
  );
}
