import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";

interface OfflineNoDataProps {
  onRetry: () => void;
  onGoBack: () => void;
}

export default function OfflineNoData({
  onRetry,
  onGoBack,
}: OfflineNoDataProps) {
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
        ionicon="cloud-offline-outline"
        title="You're offline"
        message="This organization isn't saved on your device yet. Connect to the internet to load it."
      >
        <Button onPress={onRetry}>Try again</Button>
        <Button variant="secondary" onPress={onGoBack}>
          Go back
        </Button>
      </EmptyMessage>
    </View>
  );
}
