import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import Button from "@/components/Button";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { openOnWebsite } from "@/utils/handoff";

interface ErrorHandoffProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title?: string;
  message?: string;
  onRetry?: () => void;
  websiteUrl?: string;
}

/** Fills a screen that couldn't load, and offers a way on. */
export default function ErrorHandoff({
  icon = "alert-circle-outline",
  title = "Something went wrong",
  message = "We couldn't load this. You can try again or continue on the website.",
  onRetry,
  websiteUrl,
}: ErrorHandoffProps) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: themeColors.background,
        justifyContent: "center",
      }}
    >
      <EmptyMessage ionicon={icon} title={title} message={message}>
        {(onRetry || websiteUrl) && (
          <>
            {onRetry && <Button onPress={onRetry}>Try again</Button>}
            {websiteUrl && (
              <Button
                variant="secondary"
                onPress={() => openOnWebsite(websiteUrl)}
              >
                Continue on the website
              </Button>
            )}
          </>
        )}
      </EmptyMessage>
    </View>
  );
}
