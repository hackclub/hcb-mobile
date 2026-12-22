import { useTheme } from "expo-router/react-navigation";
import { ScrollView } from "react-native";

import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { useHeaderInset } from "@/lib/useHeaderInset";

export const NoCardsEmptyState = ({
  onOrderCard,
}: {
  onOrderCard: () => void;
}) => {
  const { colors: themeColors } = useTheme();
  const headerInset = useHeaderInset();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        paddingTop: headerInset,
      }}
    >
      <EmptyMessage
        icon="card"
        title="No cards yet"
        message="Get a virtual card to spend online right away, or have a physical one mailed to you."
      >
        <Button variant="green" onPress={onOrderCard}>
          Order a card
        </Button>
      </EmptyMessage>
    </ScrollView>
  );
};
