import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { openOnWebsite } from "@/utils/handoff";
import { shareUrl } from "@/utils/shareUrl";

interface AccessDeniedProps {
  orgId: string;
  onGoBack: () => void;
}

export default function AccessDenied({ orgId, onGoBack }: AccessDeniedProps) {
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
        ionicon="lock-closed-outline"
        title="You can't see this organization"
        message="Ask one of its managers to invite you."
      >
        <Button onPress={onGoBack}>Go back</Button>
        <Button
          variant="secondary"
          onPress={() => openOnWebsite(shareUrl.org(orgId))}
        >
          View on the website
        </Button>
      </EmptyMessage>
    </View>
  );
}
