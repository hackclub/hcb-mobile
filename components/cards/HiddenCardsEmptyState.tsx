import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";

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
      }}
    >
      <EmptyMessage
        ionicon="eye-off-outline"
        title="All cards are hidden"
        message="You've chosen to hide canceled or frozen cards, and there are no others to show."
      >
        <Button onPress={onShowCards}>Show all cards</Button>
      </EmptyMessage>
    </View>
  );
}
