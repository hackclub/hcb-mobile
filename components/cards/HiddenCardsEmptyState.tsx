import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { palette } from "@/styles/theme";

/** Shown when there are cards, but the "Hide" menu options leave none visible. */
export default function HiddenCardsEmptyState({
  onShowCards,
}: {
  onShowCards: () => void;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: themeColors.background,
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <Ionicons name="eye-off-outline" size={48} color={palette.muted} />
      <Text
        style={{
          color: themeColors.text,
          fontSize: 20,
          fontWeight: "700",
          textAlign: "center",
          marginTop: 16,
        }}
      >
        All cards are hidden
      </Text>
      <Text
        style={{
          color: palette.muted,
          fontSize: 16,
          lineHeight: 22,
          textAlign: "center",
          marginTop: 8,
          marginBottom: 24,
        }}
      >
        You've chosen to hide canceled or frozen cards, and there are no others
        to show.
      </Text>
      <Button onPress={onShowCards}>Show all cards</Button>
    </View>
  );
}
