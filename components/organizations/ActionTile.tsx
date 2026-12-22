import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { Pressable } from "react-native";

import { Text } from "@/components/Text";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, radii } from "@/styles/theme";

/** One of the things people open an organization to do. Sits in a row of 2–3. */
export default function ActionTile({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>["glyph"];
  label: string;
  onPress: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 76,
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        paddingVertical: 12,
        paddingHorizontal: 8,
        backgroundColor: themeColors.card,
        borderRadius: radii.lg,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: cardBorderColor(isDark),
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon glyph={icon} size={28} color={themeColors.text as string} />
      <Text style={{ fontSize: 14, fontWeight: "600", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}
